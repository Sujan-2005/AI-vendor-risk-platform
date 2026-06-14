import speakeasy from 'speakeasy';
import qrcode from 'qrcode';
import { User } from '../models/User.js';
import { Tenant } from '../models/Tenant.js';
import { ApiError } from '../middleware/error.middleware.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/token.js';
import { env } from '../config/env.js';

// @desc    Register a new tenant & admin user
// @route   POST /api/v1/auth/signup
// @access  Public
export const signup = async (req, res, next) => {
  try {
    const { companyName, firstName, lastName, email, password } = req.body;

    if (!companyName || !firstName || !lastName || !email || !password) {
      return next(new ApiError(400, 'Please fill in all registration fields.'));
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(new ApiError(400, 'Email address is already registered.'));
    }

    // 1. Create Tenant
    const tenant = await Tenant.create({
      name: companyName,
      status: 'trial',
      subscription: {
        plan: 'free',
        status: 'trialing',
        expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14-day trial
      },
    });

    // 2. Create Admin User linked to Tenant
    const user = await User.create({
      tenantId: tenant._id,
      firstName,
      lastName,
      email,
      passwordHash: password, // Pre-save hook hashes this
      role: 'Admin',
      status: 'active',
    });

    // 3. Generate tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Save refresh token to user
    user.refreshToken = refreshToken;
    await user.save();

    res.status(201).json({
      success: true,
      message: 'Tenant and Admin user registered successfully',
      data: {
        accessToken,
        refreshToken,
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role,
          mfaEnabled: user.mfaEnabled,
        },
        tenant: {
          id: tenant._id,
          name: tenant.name,
          plan: tenant.subscription.plan,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate User
// @route   POST /api/v1/auth/login
// @access  Public
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return next(new ApiError(400, 'Please enter email and password.'));
    }

    const user = await User.findOne({ email });
    if (!user) {
      return next(new ApiError(401, 'Invalid credentials.'));
    }

    // Check if account is active
    if (user.status === 'inactive') {
      return next(new ApiError(403, 'Your account has been deactivated.'));
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return next(new ApiError(401, 'Invalid credentials.'));
    }

    // Check if MFA is enabled
    if (user.mfaEnabled) {
      return res.status(200).json({
        success: true,
        message: 'MFA verification required.',
        data: {
          mfaRequired: true,
          tempUserId: user._id,
        },
      });
    }

    // Generate tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Update refresh token
    user.refreshToken = refreshToken;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        accessToken,
        refreshToken,
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role,
          mfaEnabled: false,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify MFA token at Login
// @route   POST /api/v1/auth/mfa/login-verify
// @access  Public
export const mfaLoginVerify = async (req, res, next) => {
  try {
    const { tempUserId, token } = req.body;

    if (!tempUserId || !token) {
      return next(new ApiError(400, 'Missing user ID or OTP token.'));
    }

    const user = await User.findById(tempUserId);
    if (!user) {
      return next(new ApiError(404, 'User not found.'));
    }

    // Verify TOTP token
    const verified = speakeasy.totp.verify({
      secret: user.mfaSecret,
      encoding: 'base32',
      token,
      window: 1, // 1 step tolerance
    });

    if (!verified) {
      return next(new ApiError(400, 'Invalid authentication token code.'));
    }

    // Generate tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Update refresh token
    user.refreshToken = refreshToken;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'MFA Login successful',
      data: {
        accessToken,
        refreshToken,
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role,
          mfaEnabled: true,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Refresh expired Access Token
// @route   POST /api/v1/auth/refresh
// @access  Public
export const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return next(new ApiError(400, 'Refresh token is required.'));
    }

    const decoded = verifyRefreshToken(refreshToken);
    if (!decoded) {
      return next(new ApiError(401, 'Invalid or expired refresh token. Please log in again.'));
    }

    const user = await User.findById(decoded.id);
    if (!user || user.refreshToken !== refreshToken) {
      return next(new ApiError(401, 'Invalid refresh token mapping.'));
    }

    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);

    user.refreshToken = newRefreshToken;
    await user.save();

    res.status(200).json({
      success: true,
      data: {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate MFA QR Code for setup
// @route   POST /api/v1/auth/mfa/setup
// @access  Private
export const setupMfa = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return next(new ApiError(404, 'User not found.'));
    }

    // Generate speakeasy secret
    const secret = speakeasy.generateSecret({
      name: `${env.MFA_APP_NAME}:${user.email}`,
    });

    // Save temporary secret
    user.mfaTempSecret = secret.base32;
    await user.save();

    // Generate QR Code data URL
    const qrCodeUrl = await qrcode.toDataURL(secret.otpauth_url);

    res.status(200).json({
      success: true,
      data: {
        qrCodeUrl,
        secret: secret.base32,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify and Enable MFA
// @route   POST /api/v1/auth/mfa/enable
// @access  Private
export const enableMfa = async (req, res, next) => {
  try {
    const { token } = req.body;

    if (!token) {
      return next(new ApiError(400, 'Please enter verification token.'));
    }

    const user = await User.findById(req.user.id);
    if (!user || !user.mfaTempSecret) {
      return next(new ApiError(400, 'MFA setup has not been initiated.'));
    }

    // Verify TOTP token
    const verified = speakeasy.totp.verify({
      secret: user.mfaTempSecret,
      encoding: 'base32',
      token,
      window: 1,
    });

    if (!verified) {
      return next(new ApiError(400, 'Invalid verification code. Setup failed.'));
    }

    // Transfer temp secret to active secret
    user.mfaSecret = user.mfaTempSecret;
    user.mfaTempSecret = '';
    user.mfaEnabled = true;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Multi-factor authentication (MFA) enabled successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Disable MFA
// @route   POST /api/v1/auth/mfa/disable
// @access  Private
export const disableMfa = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return next(new ApiError(404, 'User not found.'));
    }

    user.mfaSecret = '';
    user.mfaEnabled = false;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Multi-factor authentication (MFA) disabled successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Logout user (revoke refresh token)
// @route   POST /api/v1/auth/logout
// @access  Private
export const logout = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (user) {
      user.refreshToken = '';
      await user.save();
    }

    res.status(200).json({
      success: true,
      message: 'Log out successful.',
    });
  } catch (error) {
    next(error);
  }
};
