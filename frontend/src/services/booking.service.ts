import { apiClient } from './api';
import { BookingItem, EventItem } from '../types';

export async function bookEventTickets(eventId: string, tickets: number): Promise<BookingItem> {
  const res = await apiClient.post<{ success: boolean; data: { booking: BookingItem } }>(
    `/events/${eventId}/book`,
    { tickets },
  );
  return res.data.data.booking;
}

export async function addEventSeats(eventId: string, seats: number): Promise<EventItem> {
  const res = await apiClient.post<{ success: boolean; data: { event: EventItem } }>(
    `/events/${eventId}/add-seats`,
    { seats },
  );
  return res.data.data.event;
}

export async function fetchMyBookings(): Promise<BookingItem[]> {
  const res = await apiClient.get<{ success: boolean; data: { bookings: BookingItem[] } }>(
    '/bookings/me',
  );
  return res.data.data.bookings;
}

export async function cancelBooking(bookingId: string): Promise<BookingItem> {
  const res = await apiClient.post<{ success: boolean; data: { booking: BookingItem } }>(
    `/bookings/${bookingId}/cancel`,
  );
  return res.data.data.booking;
}
