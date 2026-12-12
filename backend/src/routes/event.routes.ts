import { Router } from 'express';
import { prisma } from '../config/prisma';
import { EventController } from '../controllers/event.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { PrismaEventRepository } from '../repositories/event.repository';
import { EventService } from '../services/event.service';
import { asyncHandler } from '../utils/asyncHandler';
import {
  createEventSchema,
  eventIdParamSchema,
  listEventsQuerySchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../validators/event.validator';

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

export { router as eventRouter };
