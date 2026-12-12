import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchUpcomingEvents, searchEvents } from '../services/event.service';
import { EventItem } from '../types';
import { EventCard } from '../components/EventCard';
import { BookTicketsModal } from '../components/BookTicketsModal';
import { Spinner } from '../components/Spinner';

const CATEGORIES = ['All', 'Concert', 'Conference', 'Sports', 'Theatre', 'Workshop'];

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const res =
          selectedCategory === 'All'
            ? await fetchUpcomingEvents(1, 6)
            : await searchEvents({ category: selectedCategory, limit: 6 });
        if (!cancelled) {
          setEvents(res.events);
        }
      } catch {
        if (!cancelled) {
          setEvents([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, selectedCategory]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    const params = new URLSearchParams();
    if (query.trim()) params.set('name', query.trim());
    navigate(`/search?${params.toString()}`);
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
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(99,102,241,0.35),_transparent_55%),radial-gradient(circle_at_bottom_left,_rgba(139,92,246,0.25),_transparent_50%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-200">
              <Sparkles className="h-3.5 w-3.5" />
              Instant Seat Reservation · Atomic Concurrency Protection
            </span>
            <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Unforgettable live experiences,{' '}
              <span className="bg-gradient-to-r from-indigo-300 via-violet-300 to-amber-200 bg-clip-text text-transparent">
                booked in seconds.
              </span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Discover concerts, tech conferences, championship sports, and live theatre across
              India. Real-time seat availability, transparent pricing, and effortless cancellations.
            </p>

            <form
              onSubmit={handleHeroSearch}
              className="mt-8 flex max-w-xl flex-col gap-3 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search concerts, conferences, or venues..."
                  aria-label="Search events"
                  className="h-12 w-full rounded-xl border border-white/15 bg-white/10 pl-11 pr-4 text-sm text-white placeholder-slate-400 backdrop-blur-md focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/30"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 text-sm font-semibold text-white shadow-lg shadow-brand-500/25 transition hover:bg-brand-400"
              >
                Explore Events
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-10 grid grid-cols-1 gap-4 border-t border-white/10 pt-8 sm:grid-cols-3">
              <div className="flex items-center gap-3">
                <Zap className="h-5 w-5 text-amber-300" />
                <div>
                  <p className="text-sm font-semibold">Real-Time Seats</p>
                  <p className="text-xs text-slate-400">Zero overselling guaranteed</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-5 w-5 text-emerald-300" />
                <div>
                  <p className="text-sm font-semibold">Price Lock Guarantee</p>
                  <p className="text-xs text-slate-400">Booking price preserved forever</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <CalendarCheck className="h-5 w-5 text-sky-300" />
                <div>
                  <p className="text-sm font-semibold">Flexible Cancellations</p>
                  <p className="text-xs text-slate-400">Cancel anytime before start</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured & Upcoming Events */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              Upcoming &amp; Featured Events
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Filter by category or jump straight into booking your seats.
            </p>
          </div>
          {isAuthenticated && (
            <Link
              to="/events"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700"
            >
              View all upcoming events
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        {/* Category Filter Pills */}
        <div className="mt-6 flex flex-wrap gap-2">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                selectedCategory === category
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {!isAuthenticated ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
              <Ticket className="h-6 w-6" />
            </div>
            <h3 className="mt-4 font-display text-xl font-bold text-slate-900">
              Sign in to browse live upcoming events
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Create a free account or sign in to view real-time seat counts, search by venue or
              price range, and reserve tickets instantly.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/register"
                className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
              >
                Create Free Account
              </Link>
              <Link
                to="/login"
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Sign In
              </Link>
            </div>
          </div>
        ) : loading ? (
          <Spinner label="Loading featured events..." />
        ) : events.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="font-medium text-slate-700">
              No upcoming events matched the selected category.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} onBookClick={setBookingEvent} />
            ))}
          </div>
        )}
      </section>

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
