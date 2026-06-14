import express from 'express';
import {
  createVendor,
  getAllVendors,
  getVendorById,
  updateVendor,
  deleteVendor,
  sendQuestionnaire,
  submitQuestionnaire,
} from '../controllers/vendor.controller.js';
import { requireAuth, restrictTo } from '../middleware/auth.middleware.js';
import { checkTenantContext, checkDocumentOwnership } from '../middleware/tenantScope.js';

const router = express.Router();

// Apply auth and tenant verification to all routes
router.use(requireAuth);
router.use(checkTenantContext);

// Core CRUD
router.post('/', restrictTo('Admin', 'RiskAssessor'), createVendor);
router.get('/', getAllVendors);
router.get('/:id', checkDocumentOwnership('Vendor'), getVendorById);
router.put('/:id', restrictTo('Admin', 'RiskAssessor'), checkDocumentOwnership('Vendor'), updateVendor);
router.delete('/:id', restrictTo('Admin'), checkDocumentOwnership('Vendor'), deleteVendor);

// Questionnaire assessment
router.post('/:id/questionnaire', restrictTo('Admin', 'RiskAssessor'), checkDocumentOwnership('Vendor'), sendQuestionnaire);
router.post('/:id/questionnaire/:qid/submit', checkDocumentOwnership('Vendor'), submitQuestionnaire);

export default router;
