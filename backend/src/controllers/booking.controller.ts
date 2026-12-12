import { Request, Response } from 'express';
import { BookingService } from '../services/booking.service';
import { UnauthorizedError } from '../utils/errors';
import { sendSuccess } from '../utils/response';

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    const booking = await this.bookingService.bookTickets(
      req.user.sub,
      req.params.id,
      req.body.tickets,
    );
    sendSuccess(res, 201, { booking }, 'Tickets booked successfully');
  };

  addSeats = async (req: Request, res: Response): Promise<void> => {
    const event = await this.bookingService.addSeats(req.params.id, req.body.seats);
    sendSuccess(res, 200, { event }, 'Seats added successfully');
  };

  myBookings = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    const bookings = await this.bookingService.getMyBookings(req.user.sub);
    sendSuccess(res, 200, { bookings });
  };

  cancel = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    const booking = await this.bookingService.cancelBooking(req.params.id, req.user.sub);
    sendSuccess(res, 200, { booking }, 'Booking cancelled and seats restored');
  };
}
