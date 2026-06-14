import { verifyAccessToken } from '../utils/token.js';
import { User } from '../models/User.js';
import { ApiError } from './error.middleware.js';

export const requireAuth = async (req, res, next) => {
  try {
    let token;
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return next(new ApiError(401, 'Authentication failed. Please log in.'));
    }

    // Verify token
    const decoded = verifyAccessToken(token);
    if (!decoded) {
      return next(new ApiError(401, 'Invalid or expired access token. Please refresh.'));
    }

    // Check if user still exists
    const user = await User.findById(decoded.id).select('-passwordHash');
    if (!user) {
      return next(new ApiError(401, 'User belonging to this token no longer exists.'));
    }

    if (user.status === 'inactive') {
      return next(new ApiError(403, 'Your account has been deactivated.'));
    }

    // Attach user and tenant context to request
    req.user = user;
    req.tenantId = user.tenantId;

    next();
  } catch (error) {
    next(error);
  }
};

// RBAC Authorization Middleware
export const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          `Forbidden: You do not have permission to perform this action. Required: [${roles.join(', ')}]`
        )
      );
    }

    next();
  };
};
