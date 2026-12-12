import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import { cancelBooking, fetchMyBookings } from '../services/booking.service';
import { useToast } from '../context/ToastContext';
import { BookingItem } from '../types';
import {
  extractErrorMessage,
  formatCurrency,
  formatEventDate,
  isEventPast,
} from '../utils/format';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Spinner } from '../components/Spinner';

export function MyBookingsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BookingItem | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchMyBookings();
      setBookings(list);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load your bookings'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBookings();
  }, []);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const updated = await cancelBooking(cancelTarget.id);
      setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      showToast('Booking cancelled and seats restored.', 'success');
      setCancelTarget(null);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Unable to cancel booking'), 'error');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-brand-600">
            <Ticket className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-wider">Reservations</span>
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-600">
            View your ticket history, total paid, and manage upcoming cancellations.
          </p>
        </div>
        <Link
          to="/events"
          className="inline-flex items-center justify-center rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
        >
          Browse More Events
        </Link>
      </div>

      {loading ? (
        <Spinner label="Loading your bookings..." />
      ) : error ? (
        <div className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-800">
          {error}
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Ticket className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-base font-semibold text-slate-800">No bookings yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Explore upcoming events and reserve your first seat.
          </p>
          <Link
            to="/events"
            className="mt-5 inline-block rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Explore Events
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {bookings.map((booking) => {
            const evt = booking.event;
            const past = evt ? isEventPast(evt.dateTime) : true;
            const canCancel = booking.status === 'CONFIRMED' && !past;

            return (
              <div
                key={booking.id}
                className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        booking.status === 'CONFIRMED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {booking.status}
                    </span>
                    {evt && (
                      <span className="font-mono text-xs font-medium text-slate-400">
                        {evt.eventCode}
                      </span>
                    )}
                    <span className="text-xs text-slate-400">
                      Booked {formatEventDate(booking.bookingDateTime)}
                    </span>
                  </div>

                  <h2 className="font-display text-xl font-bold text-slate-900">
                    {evt ? (
                      <Link to={`/events/${evt.id}`} className="hover:text-brand-600">
                        {evt.name}
                      </Link>
                    ) : (
                      'Event'
                    )}
                  </h2>

                  {evt && (
                    <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-brand-500" />
                        {formatEventDate(evt.dateTime)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-brand-500" />
                        {evt.venue}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-row items-center justify-between gap-6 border-t border-slate-100 pt-4 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-slate-500">
                      {booking.tickets} ticket{booking.tickets === 1 ? '' : 's'}
                    </p>
                    <p className="font-display text-xl font-bold text-slate-900">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(booking)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                    >
                      <XCircle className="h-4 w-4" />
                      Cancel Booking
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {cancelTarget && (
        <ConfirmDialog
          title="Cancel this booking?"
          description={`Are you sure you want to cancel your ${cancelTarget.tickets} ticket(s) for ${cancelTarget.event?.name ?? 'this event'}? Your seats will be released immediately.`}
          confirmLabel="Confirm Cancellation"
          loading={cancelling}
          onConfirm={handleConfirmCancel}
          onCancel={() => setCancelTarget(null)}
        />
      )}
    </div>
  );
}
