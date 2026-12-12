import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, RotateCcw, Search } from 'lucide-react';
import { searchEvents } from '../services/event.service';
import { EventItem } from '../types';
import { extractErrorMessage } from '../utils/format';
import { EventCard } from '../components/EventCard';
import { BookTicketsModal } from '../components/BookTicketsModal';
import { Spinner } from '../components/Spinner';

const CATEGORIES = ['', 'Concert', 'Conference', 'Sports', 'Theatre', 'Workshop', 'Festival'];

export function SearchPage() {
  const [searchParams] = useSearchParams();

  const [name, setName] = useState(searchParams.get('name') ?? '');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);

  const runSearch = async (overrides?: {
    name?: string;
    venue?: string;
    category?: string;
    startDate?: string;
    endDate?: string;
    minPrice?: string;
    maxPrice?: string;
  }) => {
    setLoading(true);
    setError(null);
    const params = overrides ?? {
      name,
      venue,
      category,
      startDate: startDate ? new Date(startDate).toISOString() : undefined,
      endDate: endDate ? new Date(`${endDate}T23:59:59`).toISOString() : undefined,
      minPrice,
      maxPrice,
    };

    try {
      const res = await searchEvents(params);
      setEvents(res.events);
    } catch (err) {
      setError(extractErrorMessage(err, 'Search failed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initialName = searchParams.get('name') ?? '';
    void runSearch({ name: initialName });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch();
  };

  const handleReset = () => {
    setName('');
    setVenue('');
    setCategory('');
    setStartDate('');
    setEndDate('');
    setMinPrice('');
    setMaxPrice('');
    void runSearch({});
  };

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
      <div>
        <div className="flex items-center gap-2 text-brand-600">
          <Filter className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-wider">Smart Discovery</span>
        </div>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
          Search &amp; Filter Events
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Find events by title, venue, category, date range, or ticket budget.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="search-name" className="block text-xs font-semibold text-slate-700">
              Event Name
            </label>
            <input
              id="search-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Symphony"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label htmlFor="search-venue" className="block text-xs font-semibold text-slate-700">
              Venue / City
            </label>
            <input
              id="search-venue"
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g. Mumbai or Pune"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label htmlFor="search-category" className="block text-xs font-semibold text-slate-700">
              Category
            </label>
            <select
              id="search-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat || 'all'} value={cat}>
                  {cat || 'All Categories'}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="search-min" className="block text-xs font-semibold text-slate-700">
                Min Price (₹)
              </label>
              <input
                id="search-min"
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="0"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
            <div>
              <label htmlFor="search-max" className="block text-xs font-semibold text-slate-700">
                Max Price (₹)
              </label>
              <input
                id="search-max"
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="5000"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="search-start" className="block text-xs font-semibold text-slate-700">
              From Date
            </label>
            <input
              id="search-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label htmlFor="search-end" className="block text-xs font-semibold text-slate-700">
              To Date
            </label>
            <input
              id="search-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div className="flex items-end gap-2 sm:col-span-2">
            <button
              type="submit"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
            >
              <Search className="h-4 w-4" />
              Apply Filters
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>
        </div>
      </form>

      {loading ? (
        <Spinner label="Searching events..." />
      ) : error ? (
        <div className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-800">
          {error}
        </div>
      ) : events.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="font-semibold text-slate-800">No events match your filters</p>
          <p className="mt-1 text-sm text-slate-500">
            Try broadening your price range, venue, or date criteria.
          </p>
        </div>
      ) : (
        <div className="mt-8">
          <p className="mb-4 text-sm font-medium text-slate-500">
            Showing {events.length} matching event{events.length === 1 ? '' : 's'}
          </p>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} onBookClick={setBookingEvent} />
            ))}
          </div>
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
