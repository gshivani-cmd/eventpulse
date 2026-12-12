import { z } from 'zod';

const validDateSchema = z.coerce
  .date({ invalid_type_error: 'Invalid date and time format' })
  .refine((date) => !Number.isNaN(date.getTime()), {
    message: 'Invalid date and time format',
  });

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(2, 'Event code must be at least 2 characters').max(50),
  name: z.string().trim().min(2, 'Event name must be at least 2 characters').max(150),
  description: z.string().trim().max(2000).optional().nullable(),
  venue: z.string().trim().min(2, 'Venue must be at least 2 characters').max(200),
  category: z.string().trim().min(2, 'Category is required').max(60),
  dateTime: validDateSchema,
  ticketPrice: z.coerce
    .number({ invalid_type_error: 'Ticket price must be a number' })
    .min(0, 'Ticket price cannot be negative'),
  availableSeats: z.coerce
    .number({ invalid_type_error: 'Available seats must be a number' })
    .int('Available seats must be a whole number')
    .min(0, 'Available seats cannot be negative'),
});

export const updateEventSchema = z
  .object({
    eventCode: z.string().trim().min(2).max(50).optional(),
    name: z.string().trim().min(2).max(150).optional(),
    description: z.string().trim().max(2000).optional().nullable(),
    venue: z.string().trim().min(2).max(200).optional(),
    category: z.string().trim().min(2).max(60).optional(),
    dateTime: validDateSchema.optional(),
    ticketPrice: z.coerce.number().min(0, 'Ticket price cannot be negative').optional(),
    availableSeats: z.coerce
      .number()
      .int('Available seats must be a whole number')
      .min(0, 'Available seats cannot be negative')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update',
  });

export const listEventsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  includePast: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});

export const searchEventsQuerySchema = z.object({
  name: z.string().trim().optional(),
  venue: z.string().trim().optional(),
  category: z.string().trim().optional(),
  startDate: validDateSchema.optional(),
  endDate: validDateSchema.optional(),
  dateFrom: validDateSchema.optional(),
  dateTo: validDateSchema.optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  includePast: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const eventIdParamSchema = z.object({
  id: z.string().uuid('Invalid event ID format'),
});

export type CreateEventDto = z.infer<typeof createEventSchema>;
export type UpdateEventDto = z.infer<typeof updateEventSchema>;
