import express from 'express';
import {
  uploadDocument,
  getAllDocuments,
  getDocumentById,
  deleteDocument,
  queryRAG,
} from '../controllers/document.controller.js';
import { upload } from '../middleware/upload.middleware.js';
import { requireAuth, restrictTo } from '../middleware/auth.middleware.js';
import { checkTenantContext, checkDocumentOwnership } from '../middleware/tenantScope.js';

const router = express.Router();

router.use(requireAuth);
router.use(checkTenantContext);

router.post('/upload', restrictTo('Admin', 'RiskAssessor'), upload.single('file'), uploadDocument);
router.get('/', getAllDocuments);
router.post('/query', queryRAG);

// Param checks for document scope ownership
router.get('/:id', checkDocumentOwnership('Document'), getDocumentById);
router.delete('/:id', restrictTo('Admin', 'RiskAssessor'), checkDocumentOwnership('Document'), deleteDocument);

export default router;
