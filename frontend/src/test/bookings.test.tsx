import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { EventDetailsPage } from '../pages/EventDetailsPage';
import { MyBookingsPage } from '../pages/MyBookingsPage';
import * as eventService from '../services/event.service';
import * as bookingService from '../services/booking.service';
import { BookingItem, EventItem } from '../types';

vi.mock('../services/event.service');
vi.mock('../services/booking.service');

const sampleEvent: EventItem = {
  id: 'e1',
  eventCode: 'CONF-99',
  name: 'Craftsmanship Day',
  description: 'Engineering excellence conference',
  venue: 'Tech Hub',
  category: 'Conference',
  dateTime: new Date(Date.now() + 86400000 * 10).toISOString(),
  ticketPrice: 1500,
  availableSeats: 12,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const sampleBooking: BookingItem = {
  id: 'b1',
  userId: 'u1',
  eventId: 'e1',
  tickets: 2,
  totalPrice: 3000,
  bookingDateTime: new Date().toISOString(),
  status: 'CONFIRMED',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  event: sampleEvent,
};

describe('Booking Flow & My Bookings Page', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('updates dynamic total price and books tickets on EventDetailsPage', async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.fetchEventById).mockResolvedValue(sampleEvent);
    vi.mocked(bookingService.bookEventTickets).mockResolvedValue(sampleBooking);

    render(
      <MemoryRouter initialEntries={['/events/e1']}>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route path="/events/:id" element={<EventDetailsPage />} />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Craftsmanship Day')).toBeInTheDocument();

    const increaseBtn = screen.getByRole('button', { name: /increase tickets/i });
    await user.click(increaseBtn);

    expect(screen.getAllByText(/3,000/).length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(bookingService.bookEventTickets).toHaveBeenCalledWith('e1', 2);
    });
  });

  it('displays booking history and cancels a booking after confirmation', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingService.fetchMyBookings).mockResolvedValue([sampleBooking]);
    vi.mocked(bookingService.cancelBooking).mockResolvedValue({
      ...sampleBooking,
      status: 'CANCELLED',
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <MyBookingsPage />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Craftsmanship Day')).toBeInTheDocument();
    expect(screen.getByText('CONFIRMED')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /cancel booking/i }));
    expect(screen.getByText(/are you sure/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm cancellation/i }));

    await waitFor(() => {
      expect(bookingService.cancelBooking).toHaveBeenCalledWith('b1');
    });
    expect(await screen.findByText('CANCELLED')).toBeInTheDocument();
  });
});
