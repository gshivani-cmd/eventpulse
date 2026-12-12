import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { sendError, sendSuccess } from '../utils/response';
import { authRouter } from './auth.routes';

const router = Router();

router.get('/health', (_req, res) => {
  sendSuccess(res, 200, { status: 'ok', timestamp: new Date().toISOString() });
});

router.use('/auth', authRouter);

// Event endpoint RBAC guard verified in auth integration tests prior to event implementation.
router.post('/events', authenticate, authorize('ADMIN'), (_req, res) => {
  sendError(res, 501, 'Events endpoint not yet implemented', 'NOT_IMPLEMENTED');
});

export { router as apiRouter };
