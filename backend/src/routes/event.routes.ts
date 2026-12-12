import { Router } from 'express';
import { prisma } from '../config/prisma';
import { EventController } from '../controllers/event.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { PrismaEventRepository } from '../repositories/event.repository';
import { EventService } from '../services/event.service';
import { asyncHandler } from '../utils/asyncHandler';
import { addSeatsSchema, bookTicketsSchema } from '../validators/booking.validator';
import {
  createEventSchema,
  eventIdParamSchema,
  listEventsQuerySchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../validators/event.validator';
import { bookingController } from './booking.routes';

const router = Router();

const eventRepository = new PrismaEventRepository(prisma);
const eventService = new EventService(eventRepository);
const eventController = new EventController(eventService);

router.use(authenticate);

router.get('/search', validate(searchEventsQuerySchema, 'query'), asyncHandler(eventController.search));
router.get('/', validate(listEventsQuerySchema, 'query'), asyncHandler(eventController.list));
router.get('/:id', validate(eventIdParamSchema, 'params'), asyncHandler(eventController.getById));

router.post(
  '/',
  authorize('ADMIN'),
  validate(createEventSchema),
  asyncHandler(eventController.create),
);
router.put(
  '/:id',
  authorize('ADMIN'),
  validate(eventIdParamSchema, 'params'),
  validate(updateEventSchema),
  asyncHandler(eventController.update),
);
router.delete(
  '/:id',
  authorize('ADMIN'),
  validate(eventIdParamSchema, 'params'),
  asyncHandler(eventController.remove),
);

router.post(
  '/:id/book',
  validate(eventIdParamSchema, 'params'),
  validate(bookTicketsSchema),
  asyncHandler(bookingController.book),
);
router.post(
  '/:id/add-seats',
  authorize('ADMIN'),
  validate(eventIdParamSchema, 'params'),
  validate(addSeatsSchema),
  asyncHandler(bookingController.addSeats),
);

export { router as eventRouter };
