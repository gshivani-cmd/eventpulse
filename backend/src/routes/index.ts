import { Router } from 'express';
import { sendSuccess } from '../utils/response';
import { authRouter } from './auth.routes';
import { bookingRouter } from './booking.routes';
import { eventRouter } from './event.routes';

const router = Router();

router.get('/health', (_req, res) => {
  sendSuccess(res, 200, { status: 'ok', timestamp: new Date().toISOString() });
});

router.use('/auth', authRouter);
router.use('/events', eventRouter);
router.use('/bookings', bookingRouter);

export { router as apiRouter };
