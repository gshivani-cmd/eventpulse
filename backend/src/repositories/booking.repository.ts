import { Prisma, PrismaClient } from '@prisma/client';
import { BookingStatus } from '../types';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../utils/errors';
import { mapPrismaEvent } from './event.repository';
import { BookingRecord, IBookingRepository } from './interfaces';

function mapPrismaBooking(booking: {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: Prisma.Decimal;
  bookingDateTime: Date;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  event?: Parameters<typeof mapPrismaEvent>[0];
}): BookingRecord {
  return {
    id: booking.id,
    userId: booking.userId,
    eventId: booking.eventId,
    tickets: booking.tickets,
    totalPrice: Number(booking.totalPrice),
    bookingDateTime: booking.bookingDateTime,
    status: booking.status as BookingStatus,
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
    ...(booking.event ? { event: mapPrismaEvent(booking.event) } : {}),
  };
}

function isRetryableTransactionError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
    return true;
  }
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  return message.includes('database is locked') || message.includes('sqlite_busy');
}

async function withTransactionRetry<T>(operation: () => Promise<T>, maxAttempts = 6): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await operation();
    } catch (error) {
      attempt += 1;
      if (attempt >= maxAttempts || !isRetryableTransactionError(error)) {
        throw error;
      }
      const delayMs = 20 * attempt + Math.floor(Math.random() * 25);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

export class PrismaBookingRepository implements IBookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByUserId(userId: string): Promise<BookingRecord[]> {
    const rows = await this.prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookingDateTime: 'desc' },
    });
    return rows.map(mapPrismaBooking);
  }

  async findById(id: string): Promise<BookingRecord | null> {
    const row = await this.prisma.booking.findUnique({
      where: { id },
      include: { event: true },
    });
    return row ? mapPrismaBooking(row) : null;
  }

  async createBookingAtomic(
    userId: string,
    eventId: string,
    tickets: number,
  ): Promise<BookingRecord> {
    return withTransactionRetry(() =>
      this.prisma.$transaction(async (tx) => {
        const now = new Date();

        // Atomic conditional update prevents race-condition overselling across concurrent requests.
        const updated = await tx.event.updateMany({
          where: {
            id: eventId,
            availableSeats: { gte: tickets },
            dateTime: { gt: now },
          },
          data: {
            availableSeats: { decrement: tickets },
          },
        });

        if (updated.count === 0) {
          const event = await tx.event.findUnique({ where: { id: eventId } });
          if (!event) {
            throw new NotFoundError('Event not found');
          }
          if (event.dateTime <= now) {
            throw new BadRequestError('Past events cannot be booked');
          }
          throw new ConflictError(
            `Not enough seats available. Requested ${tickets}, available ${event.availableSeats}`,
          );
        }

        const event = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
        const totalPrice = event.ticketPrice.mul(tickets);

        const created = await tx.booking.create({
          data: {
            userId,
            eventId,
            tickets,
            totalPrice,
            status: 'CONFIRMED',
            bookingDateTime: now,
          },
          include: { event: true },
        });

        return mapPrismaBooking(created);
      }),
    );
  }

  async cancelBookingAtomic(bookingId: string, userId: string): Promise<BookingRecord> {
    return withTransactionRetry(() =>
      this.prisma.$transaction(async (tx) => {
        const booking = await tx.booking.findUnique({
          where: { id: bookingId },
          include: { event: true },
        });

        if (!booking) {
          throw new NotFoundError('Booking not found');
        }

        if (booking.userId !== userId) {
          throw new ForbiddenError('Only the user who created this booking can cancel it');
        }

        if (booking.event.dateTime <= new Date()) {
          throw new BadRequestError('Cannot cancel a booking after the event has started');
        }

        const updated = await tx.booking.updateMany({
          where: {
            id: bookingId,
            userId,
            status: 'CONFIRMED',
          },
          data: {
            status: 'CANCELLED',
          },
        });

        if (updated.count === 0) {
          throw new ConflictError('Booking has already been cancelled');
        }

        await tx.event.update({
          where: { id: booking.eventId },
          data: {
            availableSeats: { increment: booking.tickets },
          },
        });

        const refreshed = await tx.booking.findUniqueOrThrow({
          where: { id: bookingId },
          include: { event: true },
        });

        return mapPrismaBooking(refreshed);
      }),
    );
  }
}
