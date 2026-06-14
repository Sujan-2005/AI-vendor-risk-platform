import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoSanitize from 'express-mongo-sanitize';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler } from './middleware/error.middleware.js';
import { apiLimiter } from './middleware/rateLimiter.middleware.js';

import authRoutes from './routes/auth.routes.js';
import tenantRoutes from './routes/tenant.routes.js';
import vendorRoutes from './routes/vendor.routes.js';
import documentRoutes from './routes/document.routes.js';
import riskRoutes from './routes/risk.routes.js';
import approvalRoutes from './routes/approval.routes.js';
import billingRoutes from './routes/billing.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';

const app = express();

// Set security HTTP headers
app.use(helmet());

// Enable CORS
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);

// Logging middleware
app.use(morgan('dev'));

// Body parser, reading data from body into req.body, bypassing Stripe webhook for signature verification
app.use((req, res, next) => {
  if (req.originalUrl === '/api/v1/billing/webhook') {
    next();
  } else {
    express.json({ limit: '15mb' })(req, res, next);
  }
});
app.use((req, res, next) => {
  if (req.originalUrl === '/api/v1/billing/webhook') {
    next();
  } else {
    express.urlencoded({ extended: true, limit: '15mb' })(req, res, next);
  }
});

// Sanitize data against NoSQL query injection
app.use(mongoSanitize());

// Apply rate limiting to API routes
app.use('/api', apiLimiter);

// Mount routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/tenant', tenantRoutes);
app.use('/api/v1/vendor', vendorRoutes);
app.use('/api/v1/document', documentRoutes);
app.use('/api/v1/risk', riskRoutes);
app.use('/api/v1/approval', approvalRoutes);
app.use('/api/v1/billing', billingRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);

// Base Route
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'System is healthy',
    timestamp: new Date().toISOString(),
  });
});

// Placeholders for routes (to be filled in later phases)
app.get('/api/v1', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'AI-Powered Vendor Risk & Compliance Platform API v1',
  });
});

// Unhandled route handler
app.all('*', (req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Can't find ${req.originalUrl} on this server!`,
  });
});

// Global error handling middleware
app.use(errorHandler);

export default app;
