import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  Tag,
  Ticket,
  Users,
} from 'lucide-react';
import { fetchEventById } from '../services/event.service';
import { bookEventTickets } from '../services/booking.service';
import { useToast } from '../context/ToastContext';
import { EventItem } from '../types';
import {
  extractErrorMessage,
  formatCurrency,
  formatEventDate,
  isEventPast,
} from '../utils/format';
import { Spinner } from '../components/Spinner';

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [bookedDone, setBookedDone] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchEventById(id);
        if (!cancelled) {
          setEvent(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(extractErrorMessage(err, 'Unable to load event details'));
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
  }, [id]);

  if (loading) return <Spinner label="Loading event details..." />;

  if (error || !event) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8">
          <p className="font-semibold text-rose-800">{error ?? 'Event not found'}</p>
          <Link
            to="/events"
            className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-600"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Events
          </Link>
        </div>
      </div>
    );
  }

  const past = isEventPast(event.dateTime);
  const soldOut = event.availableSeats <= 0;
  const bookingDisabled = past || soldOut;
  const maxTickets = Math.max(1, event.availableSeats);
  const totalPrice = tickets * event.ticketPrice;

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bookingDisabled) return;

    setSubmitting(true);
    try {
      await bookEventTickets(event.id, tickets);
      setEvent((prev) =>
        prev ? { ...prev, availableSeats: Math.max(0, prev.availableSeats - tickets) } : prev,
      );
      setBookedDone(true);
      showToast(`Confirmed ${tickets} ticket(s) for ${event.name}!`, 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Booking failed'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="bg-gradient-to-r from-brand-700 via-indigo-700 to-violet-700 p-8 text-white">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
                  {event.category}
                </span>
                <span className="rounded-full bg-black/20 px-3 py-1 font-mono text-xs">
                  {event.eventCode}
                </span>
              </div>
              <h1 className="mt-4 font-display text-3xl font-extrabold">{event.name}</h1>
            </div>

            <div className="space-y-6 p-8">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
                  <Calendar className="mt-0.5 h-5 w-5 text-brand-600" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Date &amp; Time
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900">
                      {formatEventDate(event.dateTime)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
                  <MapPin className="mt-0.5 h-5 w-5 text-brand-600" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Venue
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900">{event.venue}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
                  <Tag className="mt-0.5 h-5 w-5 text-brand-600" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Ticket Price
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900">
                      {formatCurrency(event.ticketPrice)} per seat
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
                  <Users className="mt-0.5 h-5 w-5 text-brand-600" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Availability
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900">
                      {soldOut ? 'Sold Out' : `${event.availableSeats} seats remaining`}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">About This Event</h2>
                <p className="mt-2 leading-relaxed text-slate-600">
                  {event.description ||
                    'Join us for an extraordinary live event experience. Reserve your seats early to lock in current pricing.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div>
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-display text-xl font-bold text-slate-900">Reserve Tickets</h2>
            <p className="mt-1 text-xs text-slate-500">Instant confirmation · Price locked</p>

            {bookedDone && (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Booking Confirmed!
                </div>
                <Link
                  to="/bookings"
                  className="mt-2 inline-block text-xs font-semibold text-emerald-700 underline"
                >
                  View in My Bookings →
                </Link>
              </div>
            )}

            <form onSubmit={handleBook} className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="details-tickets"
                  className="block text-sm font-medium text-slate-700"
                >
                  Ticket Quantity
                </label>
                <div className="mt-2 flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Decrease tickets"
                    disabled={bookingDisabled}
                    onClick={() => setTickets((t) => Math.max(1, t - 1))}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    id="details-tickets"
                    type="number"
                    min={1}
                    max={maxTickets}
                    disabled={bookingDisabled}
                    value={tickets}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setTickets(Number.isNaN(val) ? 1 : Math.min(maxTickets, Math.max(1, val)));
                    }}
                    className="h-10 flex-1 rounded-xl border border-slate-200 text-center text-sm font-bold text-slate-900"
                  />
                  <button
                    type="button"
                    aria-label="Increase tickets"
                    disabled={bookingDisabled}
                    onClick={() => setTickets((t) => Math.min(maxTickets, t + 1))}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <div className="flex justify-between text-sm text-slate-600">
                  <span>
                    {tickets} × {formatCurrency(event.ticketPrice)}
                  </span>
                  <span>{formatCurrency(totalPrice)}</span>
                </div>
                <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 font-display text-lg font-bold text-slate-900">
                  <span>Total</span>
                  <span>{formatCurrency(totalPrice)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={bookingDisabled || submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
              >
                <Ticket className="h-4 w-4" />
                {past
                  ? 'Event Has Ended'
                  : soldOut
                    ? 'Sold Out'
                    : submitting
                      ? 'Confirming...'
                      : 'Confirm Booking'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
