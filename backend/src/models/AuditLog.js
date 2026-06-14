import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      required: true, // e.g., 'LOGIN', 'VENDOR_CREATE', 'CONTRACT_ANALYZED'
    },
    resource: {
      type: String,
      required: true, // e.g., 'Auth', 'Vendor', 'Contract'
    },
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
    },
    ipAddress: {
      type: String,
      default: '',
    },
    userAgent: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: { createdAt: 'timestamp', updatedAt: false },
  }
);

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);

export const logActivity = async ({ tenantId, userId, action, resource, resourceId, details, req }) => {
  try {
    let ip = '';
    let ua = '';
    if (req) {
      ip = req.ip || req.headers['x-forwarded-for'] || '';
      ua = req.headers['user-agent'] || '';
    }
    await AuditLog.create({
      tenantId,
      userId,
      action,
      resource,
      resourceId,
      details,
      ipAddress: ip,
      userAgent: ua,
    });
  } catch (error) {
    console.error(`[Audit Log Error] Failed to log activity: ${error.message}`);
  }
};
