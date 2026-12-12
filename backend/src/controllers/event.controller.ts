import { Request, Response } from 'express';
import { EventService } from '../services/event.service';
import { sendSuccess } from '../utils/response';

export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const event = await this.eventService.createEvent(req.body);
    sendSuccess(res, 201, { event }, 'Event created successfully');
  };

  list = async (req: Request, res: Response): Promise<void> => {
    const { page, limit, includePast } = req.query as unknown as {
      page?: number;
      limit?: number;
      includePast?: boolean;
    };

    const result =
      includePast && req.user?.role === 'ADMIN'
        ? await this.eventService.listAllEventsForAdmin(page, limit)
        : await this.eventService.listUpcomingEvents(page, limit);

    sendSuccess(res, 200, result);
  };

  search = async (req: Request, res: Response): Promise<void> => {
    const query = req.query as unknown as {
      name?: string;
      venue?: string;
      category?: string;
      startDate?: Date;
      endDate?: Date;
      dateFrom?: Date;
      dateTo?: Date;
      minPrice?: number;
      maxPrice?: number;
      includePast?: boolean;
      page?: number;
      limit?: number;
    };

    const result = await this.eventService.searchEvents({
      name: query.name,
      venue: query.venue,
      category: query.category,
      startDate: query.startDate ?? query.dateFrom,
      endDate: query.endDate ?? query.dateTo,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
      includePast: query.includePast && req.user?.role === 'ADMIN',
      page: query.page,
      limit: query.limit,
    });

    sendSuccess(res, 200, result);
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const event = await this.eventService.getEventById(req.params.id);
    sendSuccess(res, 200, { event });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const event = await this.eventService.updateEvent(req.params.id, req.body);
    sendSuccess(res, 200, { event }, 'Event updated successfully');
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.eventService.deleteEvent(req.params.id);
    sendSuccess(res, 200, { deleted: true }, 'Event deleted successfully');
  };
}
