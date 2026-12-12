import { apiClient } from './api';
import {
  CreateEventPayload,
  EventItem,
  EventSearchParams,
  PaginatedEventsResponse,
} from '../types';

export async function fetchUpcomingEvents(page = 1, limit = 20): Promise<PaginatedEventsResponse> {
  const res = await apiClient.get<{ success: boolean; data: PaginatedEventsResponse }>('/events', {
    params: { page, limit },
  });
  return res.data.data;
}

export async function fetchAdminEvents(page = 1, limit = 50): Promise<PaginatedEventsResponse> {
  const res = await apiClient.get<{ success: boolean; data: PaginatedEventsResponse }>('/events', {
    params: { page, limit, includePast: 'true' },
  });
  return res.data.data;
}

export async function searchEvents(params: EventSearchParams): Promise<PaginatedEventsResponse> {
  const cleanParams: Record<string, string | number> = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      cleanParams[key] = value;
    }
  });

  const res = await apiClient.get<{ success: boolean; data: PaginatedEventsResponse }>(
    '/events/search',
    { params: cleanParams },
  );
  return res.data.data;
}

export async function fetchEventById(id: string): Promise<EventItem> {
  const res = await apiClient.get<{ success: boolean; data: { event: EventItem } }>(
    `/events/${id}`,
  );
  return res.data.data.event;
}

export async function createEvent(payload: CreateEventPayload): Promise<EventItem> {
  const res = await apiClient.post<{ success: boolean; data: { event: EventItem } }>(
    '/events',
    payload,
  );
  return res.data.data.event;
}

export async function updateEvent(
  id: string,
  payload: Partial<CreateEventPayload>,
): Promise<EventItem> {
  const res = await apiClient.put<{ success: boolean; data: { event: EventItem } }>(
    `/events/${id}`,
    payload,
  );
  return res.data.data.event;
}

export async function deleteEvent(id: string): Promise<void> {
  await apiClient.delete(`/events/${id}`);
}
