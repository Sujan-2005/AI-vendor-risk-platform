import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true,
    },
    fileName: {
      type: String,
      required: true,
    },
    filePath: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number,
    },
    mimeType: {
      type: String,
    },
    category: {
      type: String,
      enum: ['MSA', 'SLA', 'NDA', 'SOC2', 'ISO27001', 'Insurance', 'Other'],
      default: 'Other',
    },
    status: {
      type: String,
      enum: ['uploaded', 'processing', 'analyzed', 'error'],
      default: 'uploaded',
    },
    ocrText: {
      type: String,
      default: '',
    },
    aiAnalysis: {
      complianceDetected: [{
        type: String, // E.g., 'Missing data recovery clause', 'Indemnification cap missing'
      }],
      keyClauses: {
        type: Map,
        of: String, // E.g., 'liability': '$1M cap', 'termination': '30 days written notice'
      },
      riskRating: {
        type: String,
        enum: ['Low', 'Medium', 'High'],
        default: 'Low',
      },
      summary: {
        type: String,
        default: '',
      },
      rawAiOutput: {
        type: String,
        default: '',
      },
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Document = mongoose.model('Document', documentSchema);

// Schema for document chunks to enable vector search / RAG
const documentChunkSchema = new mongoose.Schema({
  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant',
    required: true,
  },
  documentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document',
    required: true,
    index: true,
  },
  vendorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    required: true,
  },
  text: {
    type: String,
    required: true,
  },
  chunkIndex: {
    type: Number,
    required: true,
  },
  embedding: {
    type: [Number], // 1536 float values
    index: false,   // Indexed via Atlas Vector Search config
  },
});

export const DocumentChunk = mongoose.model('DocumentChunk', documentChunkSchema);
