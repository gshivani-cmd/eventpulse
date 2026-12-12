import { Router } from 'express';
import { prisma } from '../config/prisma';
import { BookingController } from '../controllers/booking.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { PrismaBookingRepository } from '../repositories/booking.repository';
import { PrismaEventRepository } from '../repositories/event.repository';
import { BookingService } from '../services/booking.service';
import { asyncHandler } from '../utils/asyncHandler';
import { bookingIdParamSchema } from '../validators/booking.validator';

const router = Router();

const bookingRepository = new PrismaBookingRepository(prisma);
const eventRepository = new PrismaEventRepository(prisma);
const bookingService = new BookingService(bookingRepository, eventRepository);
const bookingController = new BookingController(bookingService);

router.use(authenticate);

router.get('/me', asyncHandler(bookingController.myBookings));
router.post(
  '/:id/cancel',
  validate(bookingIdParamSchema, 'params'),
  asyncHandler(bookingController.cancel),
);

export { router as bookingRouter, bookingController };
