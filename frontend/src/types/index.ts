export type Role = 'USER' | 'ADMIN';
export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
  updatedAt: string;
}

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  description: string | null;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  availableSeats: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedEventsResponse {
  events: EventItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface BookingItem {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookingDateTime: string;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
  event?: EventItem;
}

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
  page?: number;
  limit?: number;
}

export interface CreateEventPayload {
  eventCode: string;
  name: string;
  description?: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  availableSeats: number;
}
