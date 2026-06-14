import { Document, DocumentChunk } from '../models/Document.js';
import { Vendor } from '../models/Vendor.js';
import { ApiError } from '../middleware/error.middleware.js';
import { extractTextFromFile } from '../services/ocr.service.js';
import { splitText } from '../utils/textSplitter.js';
import { generateEmbeddings, analyzeContractText, queryRAGContext } from '../services/ai.service.js';
import { cosineSimilarity } from '../utils/vectorSimilarity.js';
import { logActivity } from '../models/AuditLog.js';
import { notifyTenant } from '../services/socket.service.js';
import fs from 'fs';

// @desc    Upload document, process OCR, chunk, generate embeddings, and run AI analysis
// @route   POST /api/v1/document/upload
// @access  Private (Admin, RiskAssessor)
export const uploadDocument = async (req, res, next) => {
  try {
    const { vendorId, category } = req.body;
    const file = req.file;

    if (!vendorId) {
      if (file) fs.unlinkSync(file.path); // Cleanup upload
      return next(new ApiError(400, 'Vendor ID is required.'));
    }
    if (!file) {
      return next(new ApiError(400, 'No file was uploaded.'));
    }

    const vendor = await Vendor.findOne({ _id: vendorId, tenantId: req.tenantId });
    if (!vendor) {
      fs.unlinkSync(file.path);
      return next(new ApiError(404, 'Vendor not found.'));
    }

    // 1. Create base document record (status: processing)
    const doc = await Document.create({
      tenantId: req.tenantId,
      vendorId,
      fileName: file.originalname,
      filePath: file.path,
      fileSize: file.size,
      mimeType: file.mimetype,
      category: category || 'Other',
      status: 'processing',
      uploadedBy: req.user._id,
    });

    // Run heavy processing asynchronously or block for simplicity.
    // For a smoother demo flow, we will run the pipeline, then return.
    try {
      // 2. OCR / Text Extraction
      const extractedText = await extractTextFromFile(file.path, file.mimetype);
      doc.ocrText = extractedText;

      // 3. Text Chunking
      const textChunks = splitText(extractedText);
      
      // 4. Generate Embeddings & Save Chunks
      const chunkPromises = textChunks.map(async (text, index) => {
        const embedding = await generateEmbeddings(text);
        return DocumentChunk.create({
          tenantId: req.tenantId,
          documentId: doc._id,
          vendorId,
          text,
          chunkIndex: index,
          embedding,
        });
      });
      await Promise.all(chunkPromises);

      // 5. AI Clause Analysis & Compliance Check
      const analysis = await analyzeContractText(file.originalname, extractedText);
      doc.aiAnalysis = {
        complianceDetected: analysis.complianceDetected,
        keyClauses: analysis.keyClauses,
        riskRating: analysis.riskRating,
        summary: analysis.summary,
        rawAiOutput: analysis.rawAiOutput,
      };

      doc.status = 'analyzed';
      await doc.save();

      // Optionally update Vendor risk parameters based on analysis
      if (analysis.riskRating === 'High') {
        vendor.riskScore = Math.min(100, Math.max(vendor.riskScore, 75));
        vendor.riskTier = 'High';
      } else if (analysis.riskRating === 'Medium') {
        vendor.riskScore = Math.max(vendor.riskScore, 40);
        vendor.riskTier = 'Medium';
      }
      vendor.status = 'under_review';
      await vendor.save();

      await logActivity({
        tenantId: req.tenantId,
        userId: req.user._id,
        action: 'DOCUMENT_ANALYZED',
        resource: 'Document',
        resourceId: doc._id,
        details: { fileName: file.originalname, riskRating: analysis.riskRating },
        req
      });

      notifyTenant(req.tenantId, 'document_activity', {
        action: 'analyzed',
        fileName: file.originalname,
        riskRating: analysis.riskRating,
        message: `Contract "${file.originalname}" has been analyzed. AI Risk Assessment: ${analysis.riskRating}.`,
      });

      res.status(201).json({
        success: true,
        message: 'Document uploaded and analyzed successfully.',
        data: doc,
      });

    } catch (pipelineError) {
      doc.status = 'error';
      await doc.save();
      throw pipelineError;
    }

  } catch (error) {
    next(error);
  }
};

// @desc    Get all documents for a tenant
// @route   GET /api/v1/document
// @access  Private (Admin, RiskAssessor, Viewer)
export const getAllDocuments = async (req, res, next) => {
  try {
    const { vendorId } = req.query;
    const filter = { tenantId: req.tenantId };
    if (vendorId) filter.vendorId = vendorId;

    const docs = await Document.find(filter).populate('uploadedBy', 'firstName lastName').sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: docs.length,
      data: docs,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get document details
// @route   GET /api/v1/document/:id
// @access  Private (Admin, RiskAssessor, Viewer)
export const getDocumentById = async (req, res, next) => {
  try {
    const doc = await Document.findOne({ _id: req.params.id, tenantId: req.tenantId }).populate('uploadedBy', 'firstName lastName');
    if (!doc) {
      return next(new ApiError(404, 'Document not found.'));
    }

    res.status(200).json({
      success: true,
      data: doc,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete document and associated vector chunks
// @route   DELETE /api/v1/document/:id
// @access  Private (Admin, RiskAssessor)
export const deleteDocument = async (req, res, next) => {
  try {
    const doc = await Document.findOne({ _id: req.params.id, tenantId: req.tenantId });
    if (!doc) {
      return next(new ApiError(404, 'Document not found.'));
    }

    // Delete file from local disk
    if (fs.existsSync(doc.filePath)) {
      fs.unlinkSync(doc.filePath);
    }

    // Remove database records
    await Document.deleteOne({ _id: doc._id });
    await DocumentChunk.deleteMany({ documentId: doc._id });

    await logActivity({
      tenantId: req.tenantId,
      userId: req.user._id,
      action: 'DOCUMENT_DELETE',
      resource: 'Document',
      resourceId: doc._id,
      details: { fileName: doc.fileName },
      req
    });

    res.status(200).json({
      success: true,
      message: 'Document and its vector segments deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Semantic search and RAG answering (Chat with Contracts)
// @route   POST /api/v1/document/query
// @access  Private (Admin, RiskAssessor, Viewer)
export const queryRAG = async (req, res, next) => {
  try {
    const { queryText, vendorId } = req.body;

    if (!queryText || !vendorId) {
      return next(new ApiError(400, 'Query text and Vendor ID are required.'));
    }

    // 1. Generate query embedding
    const queryVector = await generateEmbeddings(queryText);

    // 2. Fetch all chunks belonging to this vendor
    const chunks = await DocumentChunk.find({ tenantId: req.tenantId, vendorId });
    
    if (chunks.length === 0) {
      return res.status(200).json({
        success: true,
        answer: 'No contract documents have been uploaded for this vendor yet. Please upload a contract first.',
        sources: [],
      });
    }

    // 3. Compute cosine similarity in JS (fallback semantic search)
    const rankedChunks = chunks
      .map((chunk) => ({
        text: chunk.text,
        documentId: chunk.documentId,
        similarity: cosineSimilarity(queryVector, chunk.embedding),
      }))
      .sort((a, b) => b.similarity - a.similarity);

    // Get top 4 matches
    const topChunks = rankedChunks.slice(0, 4);

    // 4. Query RAG context
    const aiAnswer = await queryRAGContext(queryText, topChunks);

    // 5. Gather source document metadata
    const sourceDocIds = [...new Set(topChunks.map(c => c.documentId))];
    const sourceDocs = await Document.find({ _id: { $in: sourceDocIds } }).select('fileName category');

    res.status(200).json({
      success: true,
      answer: aiAnswer,
      sources: topChunks.map((chunk) => {
        const doc = sourceDocs.find(d => d._id.toString() === chunk.documentId.toString());
        return {
          fileName: doc ? doc.fileName : 'Unknown File',
          category: doc ? doc.category : 'N/A',
          textSnippet: chunk.text.slice(0, 200) + '...',
          similarityScore: Math.round(chunk.similarity * 100) / 100,
        };
      }),
    });

  } catch (error) {
    next(error);
  }
};
