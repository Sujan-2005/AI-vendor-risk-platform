import dotenv from 'dotenv';
import path from 'path';

// Load .env file
dotenv.config();

const requiredEnv = ['MONGODB_URI', 'JWT_SECRET', 'JWT_REFRESH_SECRET'];

// Validate required environment variables
requiredEnv.forEach((key) => {
  if (!process.env[key]) {
    console.warn(`[WARNING] Missing environment variable: ${key}. Some features may not work correctly.`);
  }
});

export const env = {
  PORT: parseInt(process.env.PORT || '5000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/vendor_risk_db',
  REDIS_URL: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
  JWT_SECRET: process.env.JWT_SECRET || 'fallback_secret_for_development_jwt_access_token',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'fallback_secret_for_development_jwt_refresh_token',
  JWT_ACCESS_EXPIRY: process.env.JWT_ACCESS_EXPIRY || '15m',
  JWT_REFRESH_EXPIRY: process.env.JWT_REFRESH_EXPIRY || '7d',
  MFA_APP_NAME: process.env.MFA_APP_NAME || 'AI-VendorRiskPlatform',
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY || 'sk_test_mock_key',
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET || 'whsec_mock_key',
  STRIPE_PRICES: {
    basic: process.env.STRIPE_PRICE_BASIC || 'price_mock_basic',
    professional: process.env.STRIPE_PRICE_PROFESSIONAL || 'price_mock_pro',
    enterprise: process.env.STRIPE_PRICE_ENTERPRISE || 'price_mock_enterprise',
  },
  GROQ_API_KEY: process.env.GROQ_API_KEY || 'gsk-mock-groq-key-for-testing-purposes',
  GROQ_MODEL: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
  UPLOAD_DIR: process.env.UPLOAD_DIR || './uploads',
  MAX_FILE_SIZE: parseInt(process.env.MAX_FILE_SIZE || '10485760', 10), // Default 10MB
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
};
