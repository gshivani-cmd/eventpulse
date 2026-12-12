import { useEffect, useState } from 'react';
import { CalendarDays, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { fetchUpcomingEvents } from '../services/event.service';
import { EventItem } from '../types';
import { extractErrorMessage } from '../utils/format';
import { EventCard } from '../components/EventCard';
import { BookTicketsModal } from '../components/BookTicketsModal';
import { Spinner } from '../components/Spinner';

export function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);

  const loadEvents = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchUpcomingEvents(1, 50);
      setEvents(data.events);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load upcoming events'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadEvents();
  }, []);

  const categories = ['All', ...Array.from(new Set(events.map((e) => e.category)))];
  const filteredEvents =
    selectedCategory === 'All' ? events : events.filter((e) => e.category === selectedCategory);

  const handleBookingSuccess = (eventId: string, bookedTickets: number) => {
    setEvents((prev) =>
      prev.map((evt) =>
        evt.id === eventId
          ? { ...evt, availableSeats: Math.max(0, evt.availableSeats - bookedTickets) }
          : evt,
      ),
    );
    setBookingEvent(null);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-brand-600">
            <CalendarDays className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-wider">Live Calendar</span>
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">Upcoming Events</h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse all scheduled events and book your seats before they sell out.
          </p>
        </div>
        <Link
          to="/search"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <Search className="h-4 w-4 text-brand-600" />
          Advanced Search
        </Link>
      </div>

      {!loading && !error && events.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                selectedCategory === cat
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <Spinner label="Loading upcoming events..." />
      ) : error ? (
        <div className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
          <p className="font-medium text-rose-800">{error}</p>
          <button
            type="button"
            onClick={loadEvents}
            className="mt-3 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Try Again
          </button>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-800">No upcoming events found</p>
          <p className="mt-1 text-sm text-slate-500">
            Check back soon or ask an administrator to publish new events.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredEvents.map((event) => (
            <EventCard key={event.id} event={event} onBookClick={setBookingEvent} />
          ))}
        </div>
      )}

      {bookingEvent && (
        <BookTicketsModal
          event={bookingEvent}
          onClose={() => setBookingEvent(null)}
          onSuccess={handleBookingSuccess}
        />
      )}
    </div>
  );
}
