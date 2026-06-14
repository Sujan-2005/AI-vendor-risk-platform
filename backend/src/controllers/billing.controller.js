import { Tenant } from '../models/Tenant.js';
import { ApiError } from '../middleware/error.middleware.js';
import { createStripeCheckout, createStripeBillingPortal, constructWebhookEvent } from '../services/stripe.service.js';
import { env } from '../config/env.js';
import { logActivity } from '../models/AuditLog.js';

// @desc    Initiate plan checkout subscription session
// @route   POST /api/v1/billing/checkout
// @access  Private (Admin Only)
export const subscribeToPlan = async (req, res, next) => {
  try {
    const { plan } = req.body; // basic, professional, enterprise

    if (!plan || !['basic', 'professional', 'enterprise'].includes(plan.toLowerCase())) {
      return next(new ApiError(400, 'Invalid or missing plan level request.'));
    }

    const tenant = await Tenant.findById(req.tenantId);
    if (!tenant) {
      return next(new ApiError(404, 'Tenant not found.'));
    }

    const priceId = env.STRIPE_PRICES[plan.toLowerCase()];
    
    // Create Stripe Checkout session
    const session = await createStripeCheckout(
      tenant._id,
      req.user.email,
      plan.toLowerCase(),
      priceId
    );

    res.status(200).json({
      success: true,
      data: {
        sessionId: session.id,
        checkoutUrl: session.url,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Redirect to Stripe Billing portal for management
// @route   POST /api/v1/billing/portal
// @access  Private (Admin Only)
export const openBillingPortal = async (req, res, next) => {
  try {
    const tenant = await Tenant.findById(req.tenantId);
    if (!tenant) {
      return next(new ApiError(404, 'Tenant not found.'));
    }

    if (!tenant.subscription.stripeCustomerId && env.STRIPE_SECRET_KEY !== 'sk_test_mock_key') {
      return next(new ApiError(400, 'No billing account has been initialized yet. Choose a plan first.'));
    }

    const portalSession = await createStripeBillingPortal(tenant.subscription.stripeCustomerId);

    res.status(200).json({
      success: true,
      data: {
        url: portalSession.url,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Direct mock activation for developer sandbox/demo flows
// @route   POST /api/v1/billing/mock-confirm
// @access  Private (Admin Only)
export const mockConfirmSubscription = async (req, res, next) => {
  try {
    const { plan } = req.body;
    
    if (!plan) {
      return next(new ApiError(400, 'Plan is required for mock confirmation.'));
    }

    const tenant = await Tenant.findById(req.tenantId);
    if (!tenant) {
      return next(new ApiError(404, 'Tenant not found.'));
    }

    tenant.subscription = {
      plan: plan.toLowerCase(),
      stripeCustomerId: `mock_cus_${Date.now()}`,
      stripeSubscriptionId: `mock_sub_${Date.now()}`,
      status: 'active',
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // Active for 30 days
    };

    await tenant.save();

    await logActivity({
      tenantId: req.tenantId,
      userId: req.user._id,
      action: 'SUBSCRIPTION_UPGRADED',
      resource: 'Tenant',
      resourceId: tenant._id,
      details: { plan: plan.toLowerCase() },
      req
    });

    res.status(200).json({
      success: true,
      message: `Mock subscription for plan '${plan}' activated successfully.`,
      data: tenant,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Stripe Webhook handler
// @route   POST /api/v1/billing/webhook
// @access  Public (Called by Stripe servers)
export const handleStripeWebhook = async (req, res, next) => {
  let event = null;

  try {
    const signature = req.headers['stripe-signature'];
    
    // Construct event using direct request buffer (handled by express.raw parser in server setup if real)
    event = constructWebhookEvent(req.body, signature);
    
    if (!event) {
      // If mock key, return 200 to keep it quiet
      return res.status(200).json({ received: true, message: 'Skipped signature validation' });
    }

    const session = event.data.object;

    switch (event.type) {
      case 'checkout.session.completed': {
        const { tenantId, plan } = session.metadata;
        const tenant = await Tenant.findById(tenantId);
        
        if (tenant) {
          tenant.subscription = {
            plan: plan || 'basic',
            stripeCustomerId: session.customer,
            stripeSubscriptionId: session.subscription,
            status: 'active',
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
          };
          await tenant.save();
          console.log(`[Stripe Webhook] Subscription activated for tenant: ${tenantId}`);
        }
        break;
      }
      case 'customer.subscription.deleted': {
        const subscriptionId = session.id;
        const tenant = await Tenant.findOne({ 'subscription.stripeSubscriptionId': subscriptionId });
        
        if (tenant) {
          tenant.subscription.status = 'canceled';
          tenant.subscription.plan = 'free';
          await tenant.save();
          console.log(`[Stripe Webhook] Subscription canceled for tenant: ${tenant._id}`);
        }
        break;
      }
      default:
        console.log(`[Stripe Webhook] Unhandled event type: ${event.type}`);
    }

    res.status(200).json({ received: true });
  } catch (error) {
    next(error);
  }
};
