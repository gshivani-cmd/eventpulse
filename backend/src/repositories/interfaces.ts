import { BookingStatus, Role } from '../types';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

export interface IUserRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
  create(data: CreateUserInput): Promise<UserRecord>;
}

export interface EventRecord {
  id: string;
  eventCode: string;
  name: string;
  description: string | null;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  availableSeats: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateEventInput {
  eventCode: string;
  name: string;
  description?: string | null;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  availableSeats: number;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  description?: string | null;
  venue?: string;
  category?: string;
  dateTime?: Date;
  ticketPrice?: number;
  availableSeats?: number;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: Date;
  endDate?: Date;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
  page?: number;
  limit?: number;
}

export interface PaginatedEvents {
  events: EventRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface IEventRepository {
  findById(id: string): Promise<EventRecord | null>;
  findByEventCode(eventCode: string): Promise<EventRecord | null>;
  findUpcoming(page?: number, limit?: number): Promise<PaginatedEvents>;
  search(filters: EventSearchFilters): Promise<PaginatedEvents>;
  create(data: CreateEventInput): Promise<EventRecord>;
  update(id: string, data: UpdateEventInput): Promise<EventRecord>;
  delete(id: string): Promise<void>;
  addSeats(id: string, seats: number): Promise<EventRecord>;
}

export interface BookingRecord {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookingDateTime: Date;
  status: BookingStatus;
  createdAt: Date;
  updatedAt: Date;
  event?: EventRecord;
}

export interface IBookingRepository {
  findByUserId(userId: string): Promise<BookingRecord[]>;
  findById(id: string): Promise<BookingRecord | null>;
  createBookingAtomic(userId: string, eventId: string, tickets: number): Promise<BookingRecord>;
  cancelBookingAtomic(bookingId: string, userId: string): Promise<BookingRecord>;
}
