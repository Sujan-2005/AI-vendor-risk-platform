import express from 'express';
import { calculateVendorRisk, getGlobalRiskMetrics } from '../controllers/risk.controller.js';
import { requireAuth, restrictTo } from '../middleware/auth.middleware.js';
import { checkTenantContext, checkDocumentOwnership } from '../middleware/tenantScope.js';

const router = express.Router();

router.use(requireAuth);
router.use(checkTenantContext);

router.post('/calculate/:vendorId', restrictTo('Admin', 'RiskAssessor'), checkDocumentOwnership('Vendor'), calculateVendorRisk);
router.get('/metrics', getGlobalRiskMetrics);

export default router;
