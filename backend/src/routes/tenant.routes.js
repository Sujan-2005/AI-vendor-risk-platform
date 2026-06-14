import express from 'express';
import { getTenantProfile, updateTenantSettings } from '../controllers/tenant.controller.js';
import { requireAuth, restrictTo } from '../middleware/auth.middleware.js';
import { checkTenantContext } from '../middleware/tenantScope.js';

const router = express.Router();

// Apply auth and tenant validation to all tenant routes
router.use(requireAuth);
router.use(checkTenantContext);

router.get('/', getTenantProfile);
router.put('/settings', restrictTo('Admin'), updateTenantSettings);

export default router;
