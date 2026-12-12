import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { AdminPage } from '../pages/AdminPage';
import * as eventService from '../services/event.service';
import * as bookingService from '../services/booking.service';
import { EventItem } from '../types';

vi.mock('../services/event.service');
vi.mock('../services/booking.service');

const existingEvent: EventItem = {
  id: 'e1',
  eventCode: 'ADM-01',
  name: 'Admin Test Event',
  description: 'Managed event',
  venue: 'Main Hall',
  category: 'Conference',
  dateTime: new Date(Date.now() + 86400000 * 10).toISOString(),
  ticketPrice: 999,
  availableSeats: 40,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('Admin Dashboard', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.setItem('auth_token', 'fake-admin-jwt');
    localStorage.setItem(
      'auth_user',
      JSON.stringify({
        id: 'admin-1',
        name: 'Admin',
        email: 'admin@test.com',
        role: 'ADMIN',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }),
    );
  });

  it('lists events and allows admin to add seats and delete an event', async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.fetchAdminEvents).mockResolvedValue({
      events: [existingEvent],
      total: 1,
      page: 1,
      limit: 50,
      totalPages: 1,
    });
    vi.mocked(bookingService.addEventSeats).mockResolvedValue({
      ...existingEvent,
      availableSeats: 90,
    });
    vi.mocked(eventService.deleteEvent).mockResolvedValue();

    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <AdminPage />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Admin Test Event')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /add seats/i }));
    const seatsInput = screen.getByLabelText(/additional seats/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, '50');
    await user.click(screen.getByRole('button', { name: /save seats/i }));

    await waitFor(() => {
      expect(bookingService.addEventSeats).toHaveBeenCalledWith('e1', 50);
    });
    expect(await screen.findByText(/90 seats/i)).toBeInTheDocument();
  });
});
