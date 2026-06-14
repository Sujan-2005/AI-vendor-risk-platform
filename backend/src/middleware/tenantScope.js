import { ApiError } from './error.middleware.js';

// Verifies that the tenant context exists and matches
export const checkTenantContext = (req, res, next) => {
  if (!req.user || !req.user.tenantId) {
    return next(new ApiError(401, 'No tenant context found. Access denied.'));
  }
  
  // Attach tenantId to request object for easy reference
  req.tenantId = req.user.tenantId;
  next();
};

// Validate that a query's target document belongs to the tenant
export const checkDocumentOwnership = (modelName) => {
  return async (req, res, next) => {
    try {
      const resourceId = req.params.id;
      if (!resourceId) return next();

      const mongoose = await import('mongoose');
      const Model = mongoose.default.model(modelName);
      
      const doc = await Model.findById(resourceId);
      if (!doc) {
        return next(new ApiError(404, `${modelName} not found`));
      }

      // If document has a tenantId field, compare it with user's tenantId
      if (doc.tenantId && doc.tenantId.toString() !== req.tenantId.toString()) {
        return next(new ApiError(403, `Access Denied: Resource belongs to another organization.`));
      }

      req.scopedDocument = doc;
      next();
    } catch (error) {
      next(error);
    }
  };
};
