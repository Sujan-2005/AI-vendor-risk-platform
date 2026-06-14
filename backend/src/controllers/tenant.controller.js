import { Tenant } from '../models/Tenant.js';
import { ApiError } from '../middleware/error.middleware.js';

// @desc    Get tenant profile
// @route   GET /api/v1/tenant
// @access  Private (Admin/RiskAssessor/Viewer)
export const getTenantProfile = async (req, res, next) => {
  try {
    const tenant = await Tenant.findById(req.tenantId);
    if (!tenant) {
      return next(new ApiError(404, 'Tenant not found.'));
    }

    res.status(200).json({
      success: true,
      data: tenant,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update tenant settings
// @route   PUT /api/v1/tenant/settings
// @access  Private (Admin Only)
export const updateTenantSettings = async (req, res, next) => {
  try {
    const { mfaRequired, allowedDomains } = req.body;
    const tenant = await Tenant.findById(req.tenantId);
    if (!tenant) {
      return next(new ApiError(404, 'Tenant not found.'));
    }

    if (mfaRequired !== undefined) {
      tenant.settings.mfaRequired = mfaRequired;
    }
    if (allowedDomains !== undefined) {
      tenant.settings.allowedDomains = allowedDomains;
    }

    await tenant.save();

    res.status(200).json({
      success: true,
      message: 'Tenant settings updated successfully.',
      data: tenant,
    });
  } catch (error) {
    next(error);
  }
};
