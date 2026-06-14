import { Workflow } from '../models/Workflow.js';
import { Vendor } from '../models/Vendor.js';
import { ApiError } from '../middleware/error.middleware.js';
import { logActivity } from '../models/AuditLog.js';
import { notifyTenant } from '../services/socket.service.js';

// @desc    Submit vendor risk assessment for approval
// @route   POST /api/v1/approval/submit
// @access  Private (RiskAssessor, Admin)
export const submitForApproval = async (req, res, next) => {
  try {
    const { vendorId, comments } = req.body;

    if (!vendorId) {
      return next(new ApiError(400, 'Vendor ID is required.'));
    }

    const vendor = await Vendor.findOne({ _id: vendorId, tenantId: req.tenantId });
    if (!vendor) {
      return next(new ApiError(404, 'Vendor not found.'));
    }

    // Check if there's already an active pending workflow
    const existingPending = await Workflow.findOne({ vendorId, status: 'pending', tenantId: req.tenantId });
    if (existingPending) {
      return next(new ApiError(400, 'A pending approval request already exists for this vendor.'));
    }

    // Create workflow request
    const workflow = await Workflow.create({
      tenantId: req.tenantId,
      vendorId,
      status: 'pending',
      submittedBy: req.user._id,
      comments: comments || '',
      history: [
        {
          action: 'submit',
          userId: req.user._id,
          comments: comments || 'Submitted for risk profile evaluation.',
        },
      ],
    });

    vendor.status = 'under_review';
    await vendor.save();

    await logActivity({
      tenantId: req.tenantId,
      userId: req.user._id,
      action: 'APPROVAL_SUBMITTED',
      resource: 'Vendor',
      resourceId: vendor._id,
      details: { workflowId: workflow._id },
      req
    });

    notifyTenant(req.tenantId, 'workflow_activity', {
      action: 'submitted',
      workflowId: workflow._id,
      vendorId: vendor._id,
      vendorName: vendor.name,
      message: `Vendor "${vendor.name}" has been submitted for risk review by ${req.user.firstName} ${req.user.lastName}.`,
    });

    res.status(201).json({
      success: true,
      message: 'Vendor submitted for review successfully.',
      data: workflow,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve workflow request
// @route   POST /api/v1/approval/:id/approve
// @access  Private (Admin Only)
export const approveWorkflow = async (req, res, next) => {
  try {
    const { comments } = req.body;
    const workflow = await Workflow.findOne({ _id: req.params.id, tenantId: req.tenantId });

    if (!workflow) {
      return next(new ApiError(404, 'Approval request not found.'));
    }

    if (workflow.status !== 'pending') {
      return next(new ApiError(400, `Cannot approve a workflow that is already ${workflow.status}.`));
    }

    workflow.status = 'approved';
    workflow.reviewedBy = req.user._id;
    workflow.history.push({
      action: 'approve',
      userId: req.user._id,
      comments: comments || 'Approved vendor risk assessment.',
    });

    await workflow.save();

    // Set vendor as active
    const vendor = await Vendor.findById(workflow.vendorId);
    if (vendor) {
      vendor.status = 'active';
      await vendor.save();
    }

    await logActivity({
      tenantId: req.tenantId,
      userId: req.user._id,
      action: 'APPROVAL_APPROVED',
      resource: 'Vendor',
      resourceId: workflow.vendorId,
      details: { workflowId: workflow._id },
      req
    });

    notifyTenant(req.tenantId, 'workflow_activity', {
      action: 'approved',
      workflowId: workflow._id,
      vendorId: workflow.vendorId,
      message: `Risk review for Vendor ID ${workflow.vendorId} was approved. Status is now ACTIVE.`,
    });

    res.status(200).json({
      success: true,
      message: 'Review approved. Vendor status set to Active.',
      data: workflow,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reject workflow request
// @route   POST /api/v1/approval/:id/reject
// @access  Private (Admin Only)
export const rejectWorkflow = async (req, res, next) => {
  try {
    const { comments } = req.body;

    if (!comments) {
      return next(new ApiError(400, 'Rejection comments are required.'));
    }

    const workflow = await Workflow.findOne({ _id: req.params.id, tenantId: req.tenantId });
    if (!workflow) {
      return next(new ApiError(404, 'Approval request not found.'));
    }

    if (workflow.status !== 'pending') {
      return next(new ApiError(400, `Cannot reject a workflow that is already ${workflow.status}.`));
    }

    workflow.status = 'rejected';
    workflow.reviewedBy = req.user._id;
    workflow.history.push({
      action: 'reject',
      userId: req.user._id,
      comments: comments,
    });

    await workflow.save();

    // Set vendor back to onboarding or review
    const vendor = await Vendor.findById(workflow.vendorId);
    if (vendor) {
      vendor.status = 'under_review';
      await vendor.save();
    }

    await logActivity({
      tenantId: req.tenantId,
      userId: req.user._id,
      action: 'APPROVAL_REJECTED',
      resource: 'Vendor',
      resourceId: workflow.vendorId,
      details: { workflowId: workflow._id, reason: comments },
      req
    });

    notifyTenant(req.tenantId, 'workflow_activity', {
      action: 'rejected',
      workflowId: workflow._id,
      vendorId: workflow.vendorId,
      message: `Risk review for Vendor ID ${workflow.vendorId} was rejected. Reason: ${comments}`,
    });

    res.status(200).json({
      success: true,
      message: 'Review rejected. Vendor status set back to review.',
      data: workflow,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all workflows for the tenant
// @route   GET /api/v1/approval
// @access  Private (Admin, RiskAssessor, Viewer)
export const getWorkflows = async (req, res, next) => {
  try {
    const workflows = await Workflow.find({ tenantId: req.tenantId })
      .populate('vendorId', 'name riskScore riskTier status')
      .populate('submittedBy', 'firstName lastName email')
      .populate('reviewedBy', 'firstName lastName email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: workflows.length,
      data: workflows,
    });
  } catch (error) {
    next(error);
  }
};
