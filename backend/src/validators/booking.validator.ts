import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ invalid_type_error: 'Ticket quantity must be a whole number' })
    .int('Ticket quantity must be a whole number')
    .min(1, 'Ticket quantity must be at least 1'),
});

export const addSeatsSchema = z.object({
  seats: z
    .number({ invalid_type_error: 'Seats must be a whole number' })
    .int('Seats must be a whole number')
    .min(1, 'Seats to add must be at least 1'),
});

export const bookingIdParamSchema = z.object({
  id: z.string().uuid('Invalid booking ID format'),
});
