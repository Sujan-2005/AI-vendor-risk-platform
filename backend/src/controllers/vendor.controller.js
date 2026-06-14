import { Vendor, QuestionnaireTemplates } from '../models/Vendor.js';
import { ApiError } from '../middleware/error.middleware.js';
import { logActivity } from '../models/AuditLog.js';
import { notifyTenant } from '../services/socket.service.js';

// @desc    Create a new vendor
// @route   POST /api/v1/vendor
// @access  Private (Admin, RiskAssessor)
export const createVendor = async (req, res, next) => {
  try {
    const { name, industry, contactEmail, contacts } = req.body;

    if (!name || !industry || !contactEmail) {
      return next(new ApiError(400, 'Vendor name, industry, and main contact email are required.'));
    }

    const vendor = await Vendor.create({
      tenantId: req.tenantId,
      name,
      industry,
      contactEmail,
      contacts: contacts || [],
    });

    await logActivity({
      tenantId: req.tenantId,
      userId: req.user._id,
      action: 'VENDOR_CREATE',
      resource: 'Vendor',
      resourceId: vendor._id,
      details: { name, industry },
      req
    });

    notifyTenant(req.tenantId, 'vendor_activity', {
      action: 'create',
      vendorName: vendor.name,
      message: `Vendor ${vendor.name} has been added by ${req.user.firstName} ${req.user.lastName}.`,
    });

    res.status(201).json({
      success: true,
      message: 'Vendor created successfully.',
      data: vendor,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all vendors for the scoped tenant
// @route   GET /api/v1/vendor
// @access  Private (Admin, RiskAssessor, Viewer)
export const getAllVendors = async (req, res, next) => {
  try {
    // Explicit tenant filtering ensures security
    const vendors = await Vendor.find({ tenantId: req.tenantId }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: vendors.length,
      data: vendors,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single vendor
// @route   GET /api/v1/vendor/:id
// @access  Private (Admin, RiskAssessor, Viewer)
export const getVendorById = async (req, res, next) => {
  try {
    // Note: checkDocumentOwnership middleware already resolved this, but we query explicitly for clarity
    const vendor = await Vendor.findOne({ _id: req.params.id, tenantId: req.tenantId });
    if (!vendor) {
      return next(new ApiError(404, 'Vendor not found or access denied.'));
    }

    res.status(200).json({
      success: true,
      data: vendor,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update vendor
// @route   PUT /api/v1/vendor/:id
// @access  Private (Admin, RiskAssessor)
export const updateVendor = async (req, res, next) => {
  try {
    const { name, industry, status, contacts, riskScore, riskTier } = req.body;

    const vendor = await Vendor.findOne({ _id: req.params.id, tenantId: req.tenantId });
    if (!vendor) {
      return next(new ApiError(404, 'Vendor not found or access denied.'));
    }

    if (name) vendor.name = name;
    if (industry) vendor.industry = industry;
    if (status) vendor.status = status;
    if (contacts) vendor.contacts = contacts;
    if (riskScore !== undefined) vendor.riskScore = riskScore;
    if (riskTier) vendor.riskTier = riskTier;

    await vendor.save();

    await logActivity({
      tenantId: req.tenantId,
      userId: req.user._id,
      action: 'VENDOR_UPDATE',
      resource: 'Vendor',
      resourceId: vendor._id,
      details: { name, industry, status, riskScore, riskTier },
      req
    });

    res.status(200).json({
      success: true,
      message: 'Vendor updated successfully.',
      data: vendor,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete vendor
// @route   DELETE /api/v1/vendor/:id
// @access  Private (Admin Only)
export const deleteVendor = async (req, res, next) => {
  try {
    const vendor = await Vendor.findOneAndDelete({ _id: req.params.id, tenantId: req.tenantId });
    if (!vendor) {
      return next(new ApiError(404, 'Vendor not found or access denied.'));
    }

    await logActivity({
      tenantId: req.tenantId,
      userId: req.user._id,
      action: 'VENDOR_DELETE',
      resource: 'Vendor',
      resourceId: vendor._id,
      details: { name: vendor.name },
      req
    });

    res.status(200).json({
      success: true,
      message: 'Vendor deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Send / Initiate assessment questionnaire
// @route   POST /api/v1/vendor/:id/questionnaire
// @access  Private (Admin, RiskAssessor)
export const sendQuestionnaire = async (req, res, next) => {
  try {
    const { templateIndex } = req.body;
    const vendor = await Vendor.findOne({ _id: req.params.id, tenantId: req.tenantId });
    if (!vendor) {
      return next(new ApiError(404, 'Vendor not found.'));
    }

    const template = QuestionnaireTemplates[templateIndex || 0] || QuestionnaireTemplates[0];

    // Build the questionnaire questions structure
    const questions = template.questions.map((q) => ({
      question: q.question,
      answer: '',
      complianceStatus: 'Pending Review',
      comments: '',
    }));

    const newQuestionnaire = {
      title: template.title,
      status: 'sent',
      questions,
      score: 0,
    };

    vendor.questionnaires.push(newQuestionnaire);
    vendor.status = 'under_review';
    await vendor.save();

    await logActivity({
      tenantId: req.tenantId,
      userId: req.user._id,
      action: 'QUESTIONNAIRE_SENT',
      resource: 'Vendor',
      resourceId: vendor._id,
      details: { questionnaireTitle: template.title },
      req
    });

    notifyTenant(req.tenantId, 'vendor_activity', {
      action: 'questionnaire_sent',
      vendorName: vendor.name,
      message: `Security Questionnaire launched for ${vendor.name}.`,
    });

    res.status(200).json({
      success: true,
      message: 'Questionnaire initiated successfully.',
      data: vendor.questionnaires[vendor.questionnaires.length - 1],
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit answers for a questionnaire
// @route   POST /api/v1/vendor/:id/questionnaire/:qid/submit
// @access  Private (Admin, RiskAssessor, VendorContact)
export const submitQuestionnaire = async (req, res, next) => {
  try {
    const { answers } = req.body; // Key-value map of { questionId: answerText } or Array of { id, answer }
    
    if (!answers) {
      return next(new ApiError(400, 'Answers are required for submission.'));
    }

    const vendor = await Vendor.findOne({ _id: req.params.id, tenantId: req.tenantId });
    if (!vendor) {
      return next(new ApiError(404, 'Vendor not found.'));
    }

    const questionnaire = vendor.questionnaires.id(req.params.qid);
    if (!questionnaire) {
      return next(new ApiError(404, 'Questionnaire not found.'));
    }

    // Map answers back to questions
    questionnaire.questions.forEach((q) => {
      if (answers[q._id]) {
        q.answer = answers[q._id];
      }
    });

    questionnaire.status = 'submitted';
    questionnaire.submittedAt = new Date();
    
    // Evaluate initial score based on completed questions (e.g. mock score generation for now)
    const completedCount = questionnaire.questions.filter((q) => q.answer.trim().length > 0).length;
    questionnaire.score = Math.round((completedCount / questionnaire.questions.length) * 100);

    await vendor.save();

    await logActivity({
      tenantId: req.tenantId,
      userId: req.user._id,
      action: 'QUESTIONNAIRE_SUBMITTED',
      resource: 'Vendor',
      resourceId: vendor._id,
      details: { questionnaireTitle: questionnaire.title, score: questionnaire.score },
      req
    });

    notifyTenant(req.tenantId, 'vendor_activity', {
      action: 'questionnaire_submitted',
      vendorName: vendor.name,
      message: `Vendor ${vendor.name} submitted their assessment answers. Score: ${questionnaire.score}%`,
    });

    res.status(200).json({
      success: true,
      message: 'Questionnaire submitted successfully.',
      data: questionnaire,
    });
  } catch (error) {
    next(error);
  }
};
