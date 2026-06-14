import express from 'express';
import {
  submitForApproval,
  approveWorkflow,
  rejectWorkflow,
  getWorkflows,
} from '../controllers/approval.controller.js';
import { requireAuth, restrictTo } from '../middleware/auth.middleware.js';
import { checkTenantContext, checkDocumentOwnership } from '../middleware/tenantScope.js';

const router = express.Router();

router.use(requireAuth);
router.use(checkTenantContext);

// Get all requests
router.get('/', getWorkflows);

// Submit requests (requires ownership of Vendor)
router.post('/submit', restrictTo('Admin', 'RiskAssessor'), submitForApproval);

// Approve/Reject requests (Admin only)
router.post('/:id/approve', restrictTo('Admin'), approveWorkflow);
router.post('/:id/reject', restrictTo('Admin'), rejectWorkflow);

export default router;
