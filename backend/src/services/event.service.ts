import {
  CreateEventInput,
  EventRecord,
  EventSearchFilters,
  IEventRepository,
  PaginatedEvents,
  UpdateEventInput,
} from '../repositories/interfaces';
import { ConflictError, NotFoundError } from '../utils/errors';

export class EventService {
  constructor(private readonly eventRepository: IEventRepository) {}

  async createEvent(input: CreateEventInput): Promise<EventRecord> {
    const normalizedCode = input.eventCode.trim().toUpperCase();
    const existing = await this.eventRepository.findByEventCode(normalizedCode);

    if (existing) {
      throw new ConflictError(`Event code "${normalizedCode}" is already in use`);
    }

    return this.eventRepository.create({
      ...input,
      eventCode: normalizedCode,
    });
  }

  async listUpcomingEvents(page = 1, limit = 20): Promise<PaginatedEvents> {
    return this.eventRepository.findUpcoming(page, limit);
  }

  async listAllEventsForAdmin(page = 1, limit = 50): Promise<PaginatedEvents> {
    return this.eventRepository.search({ includePast: true, page, limit });
  }

  async searchEvents(filters: EventSearchFilters): Promise<PaginatedEvents> {
    return this.eventRepository.search(filters);
  }

  async getEventById(id: string): Promise<EventRecord> {
    const event = await this.eventRepository.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return event;
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<EventRecord> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    const updatePayload: UpdateEventInput = { ...input };

    if (input.eventCode !== undefined) {
      const normalizedCode = input.eventCode.trim().toUpperCase();
      const conflict = await this.eventRepository.findByEventCode(normalizedCode);
      if (conflict && conflict.id !== id) {
        throw new ConflictError(`Event code "${normalizedCode}" is already in use`);
      }
      updatePayload.eventCode = normalizedCode;
    }

    return this.eventRepository.update(id, updatePayload);
  }

  async deleteEvent(id: string): Promise<void> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }
    await this.eventRepository.delete(id);
  }
}
