import express from 'express';
import { getDashboardStats, getAuditLogs } from '../controllers/dashboard.controller.js';
import { requireAuth, restrictTo } from '../middleware/auth.middleware.js';
import { checkTenantContext } from '../middleware/tenantScope.js';

const router = express.Router();

router.use(requireAuth);
router.use(checkTenantContext);

router.get('/stats', getDashboardStats);
router.get('/logs', restrictTo('Admin'), getAuditLogs);

export default router;
