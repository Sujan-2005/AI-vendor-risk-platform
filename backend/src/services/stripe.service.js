import Stripe from 'stripe';
import { env } from '../config/env.js';

let stripeInstance = null;

const getStripeClient = () => {
  if (!stripeInstance) {
    const secretKey = env.STRIPE_SECRET_KEY;
    const isMock = !secretKey || secretKey.startsWith('sk_test_mock');

    if (isMock) {
      console.log('[Stripe Service] Stripe API Key is a mock/placeholder. Enabling mock billing fallback.');
      stripeInstance = null;
    } else {
      stripeInstance = new Stripe(secretKey);
    }
  }
  return stripeInstance;
};

// Create a Stripe checkout session for subscription
export const createStripeCheckout = async (tenantId, email, planName, priceId) => {
  const stripe = getStripeClient();

  if (!stripe) {
    // Return a mock URL that directs back to frontend success page
    const mockSuccessUrl = `${env.CLIENT_URL}/billing?session_id=mock_stripe_session_${Date.now()}&plan=${planName}`;
    return {
      id: `mock_session_${Date.now()}`,
      url: mockSuccessUrl,
    };
  }

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      metadata: {
        tenantId: tenantId.toString(),
        plan: planName,
      },
      customer_email: email,
      success_url: `${env.CLIENT_URL}/billing?session_id={CHECKOUT_SESSION_ID}&plan=${planName}`,
      cancel_url: `${env.CLIENT_URL}/billing?cancel=true`,
    });

    return {
      id: session.id,
      url: session.url,
    };
  } catch (error) {
    console.error(`[Stripe Checkout Error] ${error.message}. Returning mock fallback.`);
    const mockSuccessUrl = `${env.CLIENT_URL}/billing?session_id=mock_stripe_session_${Date.now()}&plan=${planName}`;
    return {
      id: `mock_session_${Date.now()}`,
      url: mockSuccessUrl,
    };
  }
};

// Create a billing portal session for managing payment methods / canceling
export const createStripeBillingPortal = async (stripeCustomerId) => {
  const stripe = getStripeClient();

  if (!stripe || !stripeCustomerId) {
    return {
      url: `${env.CLIENT_URL}/billing?portal=mock`,
    };
  }

  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: stripeCustomerId,
      return_url: `${env.CLIENT_URL}/billing`,
    });

    return {
      url: session.url,
    };
  } catch (error) {
    console.error(`[Stripe Portal Error] ${error.message}`);
    return {
      url: `${env.CLIENT_URL}/billing?portal=mock`,
    };
  }
};

// Parse incoming webhook payload
export const constructWebhookEvent = (body, signature) => {
  const stripe = getStripeClient();
  if (!stripe) return null;

  try {
    return stripe.webhooks.constructEvent(body, signature, env.STRIPE_WEBHOOK_SECRET);
  } catch (error) {
    console.error(`[Stripe Webhook Signature Error] ${error.message}`);
    return null;
  }
};
