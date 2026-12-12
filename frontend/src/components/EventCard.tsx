import { Calendar, MapPin, Ticket, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EventItem } from '../types';
import { formatCurrency, formatEventDate, isEventPast } from '../utils/format';

const CATEGORY_GRADIENTS: Record<string, string> = {
  Concert: 'from-violet-600 to-indigo-600',
  Conference: 'from-sky-600 to-brand-600',
  Sports: 'from-emerald-600 to-teal-600',
  Theatre: 'from-rose-600 to-pink-600',
  Workshop: 'from-amber-500 to-orange-600',
  Festival: 'from-fuchsia-600 to-purple-600',
};

interface EventCardProps {
  event: EventItem;
  onBookClick?: (event: EventItem) => void;
}

export function EventCard({ event, onBookClick }: EventCardProps) {
  const past = isEventPast(event.dateTime);
  const soldOut = event.availableSeats <= 0;
  const disabled = past || soldOut;
  const gradient = CATEGORY_GRADIENTS[event.category] ?? 'from-brand-600 to-slate-800';

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className={`relative bg-gradient-to-r ${gradient} p-5 text-white`}>
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
            {event.category}
          </span>
          <span className="font-mono text-xs font-medium text-white/90">{event.eventCode}</span>
        </div>
        <h3 className="mt-3 line-clamp-2 font-display text-xl font-bold leading-snug">
          {event.name}
        </h3>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div className="space-y-2.5 text-sm text-slate-600">
          <div className="flex items-start gap-2">
            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
            <span>{formatEventDate(event.dateTime)}</span>
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
            <span className="line-clamp-1">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-brand-500" />
            {soldOut ? (
              <span className="font-semibold text-rose-600">Sold out</span>
            ) : event.availableSeats <= 20 ? (
              <span className="font-semibold text-amber-600">
                Only {event.availableSeats} seats left
              </span>
            ) : (
              <span>{event.availableSeats} seats available</span>
            )}
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Price</p>
            <p className="font-display text-lg font-bold text-slate-900">
              {formatCurrency(event.ticketPrice)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to={`/events/${event.id}`}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Details
            </Link>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onBookClick?.(event)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
            >
              <Ticket className="h-3.5 w-3.5" />
              {past ? 'Ended' : soldOut ? 'Sold Out' : 'Book'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
