import express from 'express';
import {
  subscribeToPlan,
  openBillingPortal,
  mockConfirmSubscription,
  handleStripeWebhook,
} from '../controllers/billing.controller.js';
import { requireAuth, restrictTo } from '../middleware/auth.middleware.js';
import { checkTenantContext } from '../middleware/tenantScope.js';

const router = express.Router();

// Webhook must be public and bypass JSON parsing
router.post('/webhook', express.raw({ type: 'application/json' }), handleStripeWebhook);

// Protected tenant/admin endpoints
router.post('/checkout', requireAuth, checkTenantContext, restrictTo('Admin'), subscribeToPlan);
router.post('/portal', requireAuth, checkTenantContext, restrictTo('Admin'), openBillingPortal);
router.post('/mock-confirm', requireAuth, checkTenantContext, restrictTo('Admin'), mockConfirmSubscription);

export default router;
