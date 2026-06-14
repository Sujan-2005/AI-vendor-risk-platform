import express from 'express';
import {
  signup,
  login,
  mfaLoginVerify,
  refresh,
  setupMfa,
  enableMfa,
  disableMfa,
  logout,
} from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { authLimiter } from '../middleware/rateLimiter.middleware.js';

const router = express.Router();

router.post('/signup', authLimiter, signup);
router.post('/login', authLimiter, login);
router.post('/mfa/login-verify', authLimiter, mfaLoginVerify);
router.post('/refresh', refresh);

// Protected routes
router.post('/logout', requireAuth, logout);
router.post('/mfa/setup', requireAuth, setupMfa);
router.post('/mfa/enable', requireAuth, enableMfa);
router.post('/mfa/disable', requireAuth, disableMfa);

export default router;
