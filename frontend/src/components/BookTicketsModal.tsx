import { useState } from 'react';
import { Minus, Plus, Ticket, X } from 'lucide-react';
import { EventItem } from '../types';
import { bookEventTickets } from '../services/booking.service';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage, formatCurrency, formatEventDate } from '../utils/format';

interface BookTicketsModalProps {
  event: EventItem;
  onClose: () => void;
  onSuccess: (eventId: string, bookedTickets: number) => void;
}

export function BookTicketsModal({ event, onClose, onSuccess }: BookTicketsModalProps) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { showToast } = useToast();

  const maxTickets = Math.max(1, event.availableSeats);
  const total = tickets * event.ticketPrice;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await bookEventTickets(event.id, tickets);
      showToast(`Booked ${tickets} ticket(s) for ${event.name}!`, 'success');
      onSuccess(event.id, tickets);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Unable to complete booking');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <div className="animate-fade-in w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              {event.eventCode}
            </span>
            <h2 id="book-modal-title" className="mt-1 font-display text-xl font-bold text-slate-900">
              {event.name}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {formatEventDate(event.dateTime)} · {event.venue}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="modal-tickets" className="block text-sm font-medium text-slate-700">
              Number of Tickets ({event.availableSeats} available)
            </label>
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease tickets"
                onClick={() => setTickets((t) => Math.max(1, t - 1))}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                id="modal-tickets"
                type="number"
                min={1}
                max={maxTickets}
                value={tickets}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setTickets(Number.isNaN(val) ? 1 : Math.min(maxTickets, Math.max(1, val)));
                }}
                className="h-10 w-20 rounded-xl border border-slate-200 text-center text-sm font-semibold text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
              <button
                type="button"
                aria-label="Increase tickets"
                onClick={() => setTickets((t) => Math.min(maxTickets, t + 1))}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex items-center justify-between text-sm text-slate-600">
              <span>Price per ticket</span>
              <span>{formatCurrency(event.ticketPrice)}</span>
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-2 font-display text-base font-bold text-slate-900">
              <span>Total Amount</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-60"
            >
              <Ticket className="h-4 w-4" />
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
