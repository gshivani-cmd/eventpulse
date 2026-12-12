import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BookingService } from '../../src/services/booking.service';
import {
  BookingRecord,
  EventRecord,
  IBookingRepository,
  IEventRepository,
} from '../../src/repositories/interfaces';
import { BadRequestError, ForbiddenError, NotFoundError } from '../../src/utils/errors';

describe('BookingService (Unit)', () => {
  let bookingRepo: IBookingRepository;
  let eventRepo: IEventRepository;
  let bookingService: BookingService;

  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const sampleEvent: EventRecord = {
    id: 'evt-1',
    eventCode: 'CONC-01',
    name: 'Live Concert',
    description: null,
    venue: 'Arena',
    category: 'Concert',
    dateTime: futureDate,
    ticketPrice: 500,
    availableSeats: 10,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const sampleBooking: BookingRecord = {
    id: 'bkg-1',
    userId: 'user-1',
    eventId: 'evt-1',
    tickets: 2,
    totalPrice: 1000,
    bookingDateTime: new Date(),
    status: 'CONFIRMED',
    createdAt: new Date(),
    updatedAt: new Date(),
    event: sampleEvent,
  };

  beforeEach(() => {
    bookingRepo = {
      findByUserId: vi.fn(),
      findById: vi.fn(),
      createBookingAtomic: vi.fn(),
      cancelBookingAtomic: vi.fn(),
    };
    eventRepo = {
      findById: vi.fn(),
      findByEventCode: vi.fn(),
      findUpcoming: vi.fn(),
      search: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      addSeats: vi.fn(),
    };
    bookingService = new BookingService(bookingRepo, eventRepo);
  });

  it('rejects booking with non-positive or fractional ticket count', async () => {
    await expect(bookingService.bookTickets('user-1', 'evt-1', 0)).rejects.toThrow(BadRequestError);
    await expect(bookingService.bookTickets('user-1', 'evt-1', -2)).rejects.toThrow(
      BadRequestError,
    );
    await expect(bookingService.bookTickets('user-1', 'evt-1', 1.5)).rejects.toThrow(
      BadRequestError,
    );
  });

  it('throws NotFoundError when event does not exist', async () => {
    vi.mocked(eventRepo.findById).mockResolvedValue(null);

    await expect(bookingService.bookTickets('user-1', 'missing-evt', 2)).rejects.toThrow(
      NotFoundError,
    );
  });

  it('rejects booking a past event', async () => {
    vi.mocked(eventRepo.findById).mockResolvedValue({ ...sampleEvent, dateTime: pastDate });

    await expect(bookingService.bookTickets('user-1', 'evt-1', 2)).rejects.toThrow(BadRequestError);
  });

  it('delegates atomic booking creation when valid', async () => {
    vi.mocked(eventRepo.findById).mockResolvedValue(sampleEvent);
    vi.mocked(bookingRepo.createBookingAtomic).mockResolvedValue(sampleBooking);

    const result = await bookingService.bookTickets('user-1', 'evt-1', 2);
    expect(bookingRepo.createBookingAtomic).toHaveBeenCalledWith('user-1', 'evt-1', 2);
    expect(result.totalPrice).toBe(1000);
  });

  it('rejects cancelling another user’s booking with ForbiddenError', async () => {
    vi.mocked(bookingRepo.findById).mockResolvedValue(sampleBooking);

    await expect(bookingService.cancelBooking('bkg-1', 'other-user')).rejects.toThrow(
      ForbiddenError,
    );
  });

  it('rejects cancelling a booking after event start time', async () => {
    vi.mocked(bookingRepo.findById).mockResolvedValue({
      ...sampleBooking,
      event: { ...sampleEvent, dateTime: pastDate },
    });

    await expect(bookingService.cancelBooking('bkg-1', 'user-1')).rejects.toThrow(
      BadRequestError,
    );
  });

  it('adds seats to an existing event', async () => {
    vi.mocked(eventRepo.findById).mockResolvedValue(sampleEvent);
    vi.mocked(eventRepo.addSeats).mockResolvedValue({ ...sampleEvent, availableSeats: 60 });

    const updated = await bookingService.addSeats('evt-1', 50);
    expect(eventRepo.addSeats).toHaveBeenCalledWith('evt-1', 50);
    expect(updated.availableSeats).toBe(60);
  });
});
