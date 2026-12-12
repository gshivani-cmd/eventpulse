import { Link } from 'react-router-dom';
import { Ticket } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 text-slate-700">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-white">
            <Ticket className="h-4 w-4" />
          </div>
          <span className="font-display font-bold">EventPulse</span>
          <span className="text-sm text-slate-400">· Live Event Ticketing Platform</span>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm text-slate-500">
          <Link to="/events" className="hover:text-brand-600">
            Browse Events
          </Link>
          <Link to="/search" className="hover:text-brand-600">
            Search & Filter
          </Link>
          <Link to="/bookings" className="hover:text-brand-600">
            My Bookings
          </Link>
        </div>

        <p className="text-xs text-slate-400">
          Built with TDD &amp; Clean Architecture · {new Date().getFullYear()}
        </p>
      </div>
    </footer>
  );
}
