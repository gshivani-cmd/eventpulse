import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { EventsPage } from '../pages/EventsPage';
import { SearchPage } from '../pages/SearchPage';
import * as eventService from '../services/event.service';
import { EventItem } from '../types';

vi.mock('../services/event.service');

const upcomingEvents: EventItem[] = [
  {
    id: 'e1',
    eventCode: 'CONC-1',
    name: 'Indie Rock Live',
    description: 'Live concert',
    venue: 'City Arena',
    category: 'Concert',
    dateTime: new Date(Date.now() + 86400000 * 5).toISOString(),
    ticketPrice: 1200,
    availableSeats: 25,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'e2',
    eventCode: 'SPRT-2',
    name: 'Sold Out Finals',
    description: 'Championship',
    venue: 'National Stadium',
    category: 'Sports',
    dateTime: new Date(Date.now() + 86400000 * 8).toISOString(),
    ticketPrice: 800,
    availableSeats: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

function renderWithProviders(ui: React.ReactElement) {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <AuthProvider>{ui}</AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('Events & Search Pages', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('shows loading state then renders upcoming events and disables sold-out book button', async () => {
    vi.mocked(eventService.fetchUpcomingEvents).mockResolvedValue({
      events: upcomingEvents,
      total: 2,
      page: 1,
      limit: 20,
      totalPages: 1,
    });

    renderWithProviders(<EventsPage />);

    expect(screen.getByText(/loading upcoming events/i)).toBeInTheDocument();

    expect(await screen.findByText('Indie Rock Live')).toBeInTheDocument();
    expect(screen.getByText('Sold Out Finals')).toBeInTheDocument();

    const bookButtons = screen.getAllByRole('button', { name: /book|sold out/i });
    const soldOutButton = bookButtons.find((btn) => /sold out/i.test(btn.textContent || ''));
    expect(soldOutButton).toBeDisabled();
  });

  it('shows error banner if fetching events fails', async () => {
    vi.mocked(eventService.fetchUpcomingEvents).mockRejectedValue(new Error('Network down'));

    renderWithProviders(<EventsPage />);

    expect(await screen.findByText(/network down/i)).toBeInTheDocument();
  });

  it('filters events on the Search page', async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.searchEvents).mockResolvedValue({
      events: [upcomingEvents[0]],
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
    });

    renderWithProviders(<SearchPage />);

    await user.type(screen.getByLabelText(/event name/i), 'Indie');
    await user.selectOptions(screen.getByLabelText(/category/i), 'Concert');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    await waitFor(() => {
      expect(eventService.searchEvents).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Indie',
          category: 'Concert',
        }),
      );
    });
    expect(await screen.findByText('Indie Rock Live')).toBeInTheDocument();
  });
});
