import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EventService } from '../../src/services/event.service';
import { EventRecord, IEventRepository } from '../../src/repositories/interfaces';
import { ConflictError, NotFoundError } from '../../src/utils/errors';

describe('EventService (Unit)', () => {
  let eventRepo: IEventRepository;
  let eventService: EventService;

  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const sampleEvent: EventRecord = {
    id: 'evt-1',
    eventCode: 'CONC-101',
    name: 'Jazz Night',
    description: 'Smooth jazz evening',
    venue: 'Blue Note Hall',
    category: 'Concert',
    dateTime: futureDate,
    ticketPrice: 1200,
    availableSeats: 50,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    eventRepo = {
      findById: vi.fn(),
      findByEventCode: vi.fn(),
      findUpcoming: vi.fn(),
      search: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      addSeats: vi.fn(),
    };
    eventService = new EventService(eventRepo);
  });

  it('creates an event when eventCode is unique', async () => {
    vi.mocked(eventRepo.findByEventCode).mockResolvedValue(null);
    vi.mocked(eventRepo.create).mockResolvedValue(sampleEvent);

    const created = await eventService.createEvent({
      eventCode: 'conc-101',
      name: 'Jazz Night',
      description: 'Smooth jazz evening',
      venue: 'Blue Note Hall',
      category: 'Concert',
      dateTime: futureDate,
      ticketPrice: 1200,
      availableSeats: 50,
    });

    expect(eventRepo.findByEventCode).toHaveBeenCalledWith('CONC-101');
    expect(eventRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ eventCode: 'CONC-101' }),
    );
    expect(created.id).toBe('evt-1');
  });

  it('rejects creating an event with a duplicate eventCode', async () => {
    vi.mocked(eventRepo.findByEventCode).mockResolvedValue(sampleEvent);

    await expect(
      eventService.createEvent({
        eventCode: 'CONC-101',
        name: 'Duplicate Jazz',
        venue: 'Blue Note Hall',
        category: 'Concert',
        dateTime: futureDate,
        ticketPrice: 1200,
        availableSeats: 50,
      }),
    ).rejects.toThrow(ConflictError);
  });

  it('rejects updating an event with another event’s eventCode', async () => {
    vi.mocked(eventRepo.findById).mockResolvedValue(sampleEvent);
    vi.mocked(eventRepo.findByEventCode).mockResolvedValue({
      ...sampleEvent,
      id: 'evt-2',
      eventCode: 'OTHER-202',
    });

    await expect(
      eventService.updateEvent('evt-1', { eventCode: 'OTHER-202' }),
    ).rejects.toThrow(ConflictError);
  });

  it('allows updating an event while keeping its own eventCode', async () => {
    vi.mocked(eventRepo.findById).mockResolvedValue(sampleEvent);
    vi.mocked(eventRepo.findByEventCode).mockResolvedValue(sampleEvent);
    vi.mocked(eventRepo.update).mockResolvedValue({
      ...sampleEvent,
      name: 'Jazz Night Updated',
    });

    const updated = await eventService.updateEvent('evt-1', {
      eventCode: 'CONC-101',
      name: 'Jazz Night Updated',
    });

    expect(updated.name).toBe('Jazz Night Updated');
  });

  it('throws NotFoundError when deleting a missing event', async () => {
    vi.mocked(eventRepo.findById).mockResolvedValue(null);

    await expect(eventService.deleteEvent('missing-id')).rejects.toThrow(NotFoundError);
  });
});
