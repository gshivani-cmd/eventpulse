import { Prisma, PrismaClient } from '@prisma/client';
import {
  CreateEventInput,
  EventRecord,
  EventSearchFilters,
  IEventRepository,
  PaginatedEvents,
  UpdateEventInput,
} from './interfaces';

export function mapPrismaEvent(event: {
  id: string;
  eventCode: string;
  name: string;
  description: string | null;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: Prisma.Decimal;
  availableSeats: number;
  createdAt: Date;
  updatedAt: Date;
}): EventRecord {
  return {
    ...event,
    ticketPrice: Number(event.ticketPrice),
  };
}

export class PrismaEventRepository implements IEventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<EventRecord | null> {
    const event = await this.prisma.event.findUnique({ where: { id } });
    return event ? mapPrismaEvent(event) : null;
  }

  async findByEventCode(eventCode: string): Promise<EventRecord | null> {
    const event = await this.prisma.event.findUnique({ where: { eventCode } });
    return event ? mapPrismaEvent(event) : null;
  }

  async findUpcoming(page = 1, limit = 20): Promise<PaginatedEvents> {
    const skip = (page - 1) * limit;
    const where: Prisma.EventWhereInput = {
      dateTime: { gt: new Date() },
    };

    const [rows, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        orderBy: { dateTime: 'asc' },
        skip,
        take: limit,
      }),
      this.prisma.event.count({ where }),
    ]);

    return {
      events: rows.map(mapPrismaEvent),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async search(filters: EventSearchFilters): Promise<PaginatedEvents> {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.EventWhereInput = {};

    if (filters.name) {
      where.name = { contains: filters.name };
    }
    if (filters.venue) {
      where.venue = { contains: filters.venue };
    }
    if (filters.category) {
      where.category = { contains: filters.category };
    }

    const dateFilter: Prisma.DateTimeFilter = {};
    if (filters.startDate) {
      dateFilter.gte = filters.startDate;
    } else if (!filters.includePast) {
      dateFilter.gt = new Date();
    }
    if (filters.endDate) {
      dateFilter.lte = filters.endDate;
    }
    if (Object.keys(dateFilter).length > 0) {
      where.dateTime = dateFilter;
    }

    const priceFilter: Prisma.DecimalFilter = {};
    if (filters.minPrice !== undefined) {
      priceFilter.gte = filters.minPrice;
    }
    if (filters.maxPrice !== undefined) {
      priceFilter.lte = filters.maxPrice;
    }
    if (Object.keys(priceFilter).length > 0) {
      where.ticketPrice = priceFilter;
    }

    const [rows, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        orderBy: { dateTime: 'asc' },
        skip,
        take: limit,
      }),
      this.prisma.event.count({ where }),
    ]);

    return {
      events: rows.map(mapPrismaEvent),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async create(data: CreateEventInput): Promise<EventRecord> {
    const created = await this.prisma.event.create({
      data: {
        eventCode: data.eventCode,
        name: data.name,
        description: data.description ?? null,
        venue: data.venue,
        category: data.category,
        dateTime: data.dateTime,
        ticketPrice: data.ticketPrice,
        availableSeats: data.availableSeats,
      },
    });
    return mapPrismaEvent(created);
  }

  async update(id: string, data: UpdateEventInput): Promise<EventRecord> {
    const updated = await this.prisma.event.update({
      where: { id },
      data,
    });
    return mapPrismaEvent(updated);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.event.delete({ where: { id } });
  }

  async addSeats(id: string, seats: number): Promise<EventRecord> {
    const updated = await this.prisma.event.update({
      where: { id },
      data: {
        availableSeats: { increment: seats },
      },
    });
    return mapPrismaEvent(updated);
  }
}
