import { useEffect, useState } from 'react';
import { Pencil, Plus, PlusCircle, ShieldCheck, Trash2, X } from 'lucide-react';
import {
  createEvent,
  deleteEvent,
  fetchAdminEvents,
  updateEvent,
} from '../services/event.service';
import { addEventSeats } from '../services/booking.service';
import { useToast } from '../context/ToastContext';
import { CreateEventPayload, EventItem } from '../types';
import { extractErrorMessage, formatCurrency, formatEventDate } from '../utils/format';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Spinner } from '../components/Spinner';

const CATEGORY_OPTIONS = ['Concert', 'Conference', 'Sports', 'Theatre', 'Workshop', 'Festival'];

function toDatetimeLocalValue(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function AdminPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [savingForm, setSavingForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [eventCode, setEventCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('Conference');
  const [dateTime, setDateTime] = useState('');
  const [ticketPrice, setTicketPrice] = useState('999');
  const [availableSeats, setAvailableSeats] = useState('100');

  const [seatsTarget, setSeatsTarget] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState('25');
  const [addingSeats, setAddingSeats] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadEvents = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminEvents(1, 100);
      setEvents(data.events);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load events'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadEvents();
  }, []);

  const openCreateModal = () => {
    setEditingEvent(null);
    setEventCode('');
    setName('');
    setDescription('');
    setVenue('');
    setCategory('Conference');
    const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString();
    setDateTime(toDatetimeLocalValue(nextWeek));
    setTicketPrice('999');
    setAvailableSeats('100');
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (evt: EventItem) => {
    setEditingEvent(evt);
    setEventCode(evt.eventCode);
    setName(evt.name);
    setDescription(evt.description ?? '');
    setVenue(evt.venue);
    setCategory(evt.category);
    setDateTime(toDatetimeLocalValue(evt.dateTime));
    setTicketPrice(String(evt.ticketPrice));
    setAvailableSeats(String(evt.availableSeats));
    setFormError(null);
    setFormOpen(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSavingForm(true);

    const payload: CreateEventPayload = {
      eventCode: eventCode.trim(),
      name: name.trim(),
      description: description.trim() || undefined,
      venue: venue.trim(),
      category,
      dateTime: new Date(dateTime).toISOString(),
      ticketPrice: Number(ticketPrice),
      availableSeats: Number(availableSeats),
    };

    try {
      if (editingEvent) {
        const updated = await updateEvent(editingEvent.id, payload);
        setEvents((prev) => prev.map((ev) => (ev.id === updated.id ? updated : ev)));
        showToast(`Updated event "${updated.name}".`, 'success');
      } else {
        const created = await createEvent(payload);
        setEvents((prev) => [created, ...prev]);
        showToast(`Created event "${created.name}".`, 'success');
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Could not save event'));
    } finally {
      setSavingForm(false);
    }
  };

  const handleSaveSeats = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seatsTarget) return;
    setAddingSeats(true);
    try {
      const updated = await addEventSeats(seatsTarget.id, Number(seatsToAdd));
      setEvents((prev) => prev.map((ev) => (ev.id === updated.id ? updated : ev)));
      showToast(`Added ${seatsToAdd} seats to "${updated.name}".`, 'success');
      setSeatsTarget(null);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to add seats'), 'error');
    } finally {
      setAddingSeats(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteEvent(deleteTarget.id);
      setEvents((prev) => prev.filter((ev) => ev.id !== deleteTarget.id));
      showToast(`Deleted event "${deleteTarget.name}".`, 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete event'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const totalSeats = events.reduce((acc, ev) => acc + ev.availableSeats, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-brand-600">
            <ShieldCheck className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-wider">Administration</span>
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create events, update pricing or schedules, add seat inventory, and remove events.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Create Event
        </button>
      </div>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Total Events
          </p>
          <p className="mt-1 font-display text-3xl font-bold text-slate-900">{events.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Upcoming Events
          </p>
          <p className="mt-1 font-display text-3xl font-bold text-brand-600">
            {events.filter((e) => new Date(e.dateTime).getTime() > Date.now()).length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Available Seats Pool
          </p>
          <p className="mt-1 font-display text-3xl font-bold text-emerald-600">{totalSeats}</p>
        </div>
      </div>

      {loading ? (
        <Spinner label="Loading event catalog..." />
      ) : error ? (
        <div className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-800">
          {error}
        </div>
      ) : (
        <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Event</th>
                  <th className="px-5 py-3.5">Venue &amp; Date</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5">Seats</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((evt) => (
                  <tr key={evt.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-4">
                      <span className="font-mono text-xs font-semibold text-brand-600">
                        {evt.eventCode}
                      </span>
                      <p className="font-semibold text-slate-900">{evt.name}</p>
                      <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                        {evt.category}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      <p className="font-medium text-slate-800">{evt.venue}</p>
                      <p className="text-xs text-slate-500">{formatEventDate(evt.dateTime)}</p>
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-900">
                      {formatCurrency(evt.ticketPrice)}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          evt.availableSeats > 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {evt.availableSeats} seats
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSeatsTarget(evt);
                            setSeatsToAdd('25');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          Add Seats
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(evt)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(evt)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="animate-fade-in max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-slate-900">
                {editingEvent ? 'Edit Event' : 'Create New Event'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="evt-code" className="block text-xs font-semibold text-slate-700">
                    Event Code
                  </label>
                  <input
                    id="evt-code"
                    type="text"
                    required
                    value={eventCode}
                    onChange={(e) => setEventCode(e.target.value)}
                    placeholder="CONF-2026-99"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="evt-cat" className="block text-xs font-semibold text-slate-700">
                    Category
                  </label>
                  <select
                    id="evt-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="evt-name" className="block text-xs font-semibold text-slate-700">
                  Event Name
                </label>
                <input
                  id="evt-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="evt-venue" className="block text-xs font-semibold text-slate-700">
                  Venue
                </label>
                <input
                  id="evt-venue"
                  type="text"
                  required
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="evt-desc" className="block text-xs font-semibold text-slate-700">
                  Description
                </label>
                <textarea
                  id="evt-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="evt-date" className="block text-xs font-semibold text-slate-700">
                    Date &amp; Time
                  </label>
                  <input
                    id="evt-date"
                    type="datetime-local"
                    required
                    value={dateTime}
                    onChange={(e) => setDateTime(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="evt-price" className="block text-xs font-semibold text-slate-700">
                    Price (₹)
                  </label>
                  <input
                    id="evt-price"
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={ticketPrice}
                    onChange={(e) => setTicketPrice(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="evt-seats" className="block text-xs font-semibold text-slate-700">
                    Seats
                  </label>
                  <input
                    id="evt-seats"
                    type="number"
                    min={0}
                    required
                    value={availableSeats}
                    onChange={(e) => setAvailableSeats(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingForm}
                  className="rounded-xl bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {savingForm ? 'Saving...' : editingEvent ? 'Update Event' : 'Save Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Seats Modal */}
      {seatsTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="animate-fade-in w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Add Seats · {seatsTarget.name}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Current available seats: {seatsTarget.availableSeats}
            </p>
            <form onSubmit={handleSaveSeats} className="mt-4 space-y-4">
              <div>
                <label htmlFor="add-seats-input" className="block text-sm font-medium text-slate-700">
                  Additional Seats
                </label>
                <input
                  id="add-seats-input"
                  type="number"
                  min={1}
                  required
                  value={seatsToAdd}
                  onChange={(e) => setSeatsToAdd(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSeatsTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingSeats}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  {addingSeats ? 'Saving...' : 'Save Seats'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete this event?"
          description={`Are you sure you want to delete "${deleteTarget.name}" (${deleteTarget.eventCode})? This action cannot be undone.`}
          confirmLabel="Delete Event"
          loading={deleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
