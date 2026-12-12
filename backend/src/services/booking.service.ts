import {
  BookingRecord,
  EventRecord,
  IBookingRepository,
  IEventRepository,
} from '../repositories/interfaces';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../utils/errors';

export class BookingService {
  constructor(
    private readonly bookingRepository: IBookingRepository,
    private readonly eventRepository: IEventRepository,
  ) {}

  async bookTickets(userId: string, eventId: string, tickets: number): Promise<BookingRecord> {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new BadRequestError('Ticket quantity must be a whole number of at least 1');
    }

    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    if (event.dateTime <= new Date()) {
      throw new BadRequestError('Past events cannot be booked');
    }

    if (tickets > event.availableSeats) {
      throw new ConflictError(
        `Not enough seats available. Requested ${tickets}, available ${event.availableSeats}`,
      );
    }

    return this.bookingRepository.createBookingAtomic(userId, eventId, tickets);
  }

  async getMyBookings(userId: string): Promise<BookingRecord[]> {
    return this.bookingRepository.findByUserId(userId);
  }

  async cancelBooking(bookingId: string, userId: string): Promise<BookingRecord> {
    const booking = await this.bookingRepository.findById(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found');
    }

    if (booking.userId !== userId) {
      throw new ForbiddenError('Only the user who created this booking can cancel it');
    }

    if (booking.status === 'CANCELLED') {
      throw new ConflictError('Booking has already been cancelled');
    }

    if (booking.event && booking.event.dateTime <= new Date()) {
      throw new BadRequestError('Cannot cancel a booking after the event has started');
    }

    return this.bookingRepository.cancelBookingAtomic(bookingId, userId);
  }

  async addSeats(eventId: string, seats: number): Promise<EventRecord> {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new BadRequestError('Seats to add must be a whole number of at least 1');
    }

    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    return this.eventRepository.addSeats(eventId, seats);
  }
}
