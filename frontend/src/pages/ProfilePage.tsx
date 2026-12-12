import { Link, useNavigate } from 'react-router-dom';
import { CalendarDays, LogOut, Mail, ShieldCheck, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function ProfilePage() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const handleLogout = () => {
    navigate('/login', { replace: true });
    logout();
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-gradient-to-r from-brand-700 to-violet-700 px-8 py-10 text-white">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 font-display text-2xl font-bold backdrop-blur-sm">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold">{user.name}</h1>
              <div className="mt-1 flex items-center gap-2 text-sm text-indigo-100">
                <Mail className="h-4 w-4" />
                <span>{user.email}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 p-8">
          <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-brand-600" />
              <span className="text-sm font-medium text-slate-700">Account Role</span>
            </div>
            <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800">
              {user.role}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Link
              to="/bookings"
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Ticket className="h-4 w-4 text-brand-600" />
              My Bookings
            </Link>
            <Link
              to="/events"
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <CalendarDays className="h-4 w-4 text-brand-600" />
              Upcoming Events
            </Link>
          </div>

          {isAdmin && (
            <Link
              to="/admin"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800 hover:bg-amber-100"
            >
              <ShieldCheck className="h-4 w-4" />
              Open Admin Dashboard
            </Link>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 py-3 text-sm font-semibold text-white shadow-sm hover:bg-rose-700"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
