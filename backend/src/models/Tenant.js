import mongoose from 'mongoose';

const tenantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    domain: {
      type: String,
      lowercase: true,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['active', 'suspended', 'trial'],
      default: 'trial',
    },
    subscription: {
      plan: {
        type: String,
        enum: ['free', 'basic', 'professional', 'enterprise'],
        default: 'free',
      },
      stripeCustomerId: {
        type: String,
        default: '',
      },
      stripeSubscriptionId: {
        type: String,
        default: '',
      },
      status: {
        type: String,
        default: 'inactive', // inactive, active, trialing, past_due, canceled
      },
      expiresAt: {
        type: Date,
        default: null,
      },
    },
    settings: {
      mfaRequired: {
        type: Boolean,
        default: false,
      },
      allowedDomains: [{
        type: String,
      }],
    },
  },
  {
    timestamps: true,
  }
);

export const Tenant = mongoose.model('Tenant', tenantSchema);
