import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { signToken } from '../../src/utils/jwt';

const app = createApp();

describe('Events API (Integration)', () => {
  let adminToken: string;
  let userToken: string;

  const futureDate = (daysAhead: number) =>
    new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
  const pastDate = (daysAgo: number) =>
    new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const passwordHash = await bcrypt.hash('TestPass123!', 10);
    const admin = await prisma.user.create({
      data: { name: 'Admin User', email: 'admin@test.com', passwordHash, role: 'ADMIN' },
    });
    const regularUser = await prisma.user.create({
      data: { name: 'Normal User', email: 'user@test.com', passwordHash, role: 'USER' },
    });

    adminToken = signToken({ sub: admin.id, email: admin.email, role: 'ADMIN' });
    userToken = signToken({ sub: regularUser.id, email: regularUser.email, role: 'USER' });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/events', () => {
    it('allows ADMIN to create an event', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CONF-2026-01',
          name: 'Craftsmanship Conf',
          description: 'Software craftsmanship gathering',
          venue: 'Convention Center, Pune',
          category: 'Conference',
          dateTime: futureDate(10),
          ticketPrice: 1500,
          availableSeats: 200,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.event.eventCode).toBe('CONF-2026-01');
      expect(res.body.data.event.availableSeats).toBe(200);
    });

    it('rejects duplicate eventCode with 409 Conflict', async () => {
      const payload = {
        eventCode: 'DUP-01',
        name: 'First Event',
        venue: 'Hall A',
        category: 'Concert',
        dateTime: futureDate(5),
        ticketPrice: 500,
        availableSeats: 50,
      };

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, name: 'Second Event' });

      expect(res.status).toBe(409);
    });

    it('rejects validation errors with 400 Bad Request', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: '',
          name: 'Bad Event',
          venue: 'Hall A',
          category: 'Concert',
          dateTime: 'not-a-date',
          ticketPrice: -10,
          availableSeats: -5,
        });

      expect(res.status).toBe(400);
    });

    it('rejects non-admin USER with 403 Forbidden', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'EVT-USER',
          name: 'Blocked Event',
          venue: 'Hall A',
          category: 'Concert',
          dateTime: futureDate(5),
          ticketPrice: 500,
          availableSeats: 50,
        });

      expect(res.status).toBe(403);
    });
  });

  describe('GET /api/events & GET /api/events/search', () => {
    beforeEach(async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'EVT-UP-1',
            name: 'Rock Symphony Concert',
            venue: 'National Stadium, Mumbai',
            category: 'Concert',
            dateTime: new Date(futureDate(5)),
            ticketPrice: 1200,
            availableSeats: 100,
          },
          {
            eventCode: 'EVT-UP-2',
            name: 'AI & TDD Conference',
            venue: 'Tech Hub, Bengaluru',
            category: 'Conference',
            dateTime: new Date(futureDate(15)),
            ticketPrice: 2500,
            availableSeats: 60,
          },
          {
            eventCode: 'EVT-UP-3',
            name: 'City Theatre Showcase',
            venue: 'Grand Opera House, Mumbai',
            category: 'Theatre',
            dateTime: new Date(futureDate(25)),
            ticketPrice: 450,
            availableSeats: 80,
          },
          {
            eventCode: 'EVT-PAST-1',
            name: 'Past Gala Event',
            venue: 'Old Auditorium, Delhi',
            category: 'Concert',
            dateTime: new Date(pastDate(3)),
            ticketPrice: 900,
            availableSeats: 40,
          },
        ],
      });
    });

    it('requires authentication on GET /api/events', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('lists only upcoming events for authenticated users', async () => {
      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.events).toHaveLength(3);
      const codes = res.body.data.events.map((e: { eventCode: string }) => e.eventCode);
      expect(codes).not.toContain('EVT-PAST-1');
    });

    it('searches events by name', async () => {
      const res = await request(app)
        .get('/api/events/search?name=symphony')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.events).toHaveLength(1);
      expect(res.body.data.events[0].eventCode).toBe('EVT-UP-1');
    });

    it('searches events by venue', async () => {
      const res = await request(app)
        .get('/api/events/search?venue=Mumbai')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.events).toHaveLength(2);
    });

    it('searches events by category', async () => {
      const res = await request(app)
        .get('/api/events/search?category=Conference')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.events).toHaveLength(1);
      expect(res.body.data.events[0].eventCode).toBe('EVT-UP-2');
    });

    it('searches events by date range', async () => {
      const res = await request(app)
        .get(`/api/events/search?startDate=${futureDate(10)}&endDate=${futureDate(20)}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.events).toHaveLength(1);
      expect(res.body.data.events[0].eventCode).toBe('EVT-UP-2');
    });

    it('searches events by price range', async () => {
      const res = await request(app)
        .get('/api/events/search?minPrice=400&maxPrice=1300')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.events).toHaveLength(2);
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    it('allows ADMIN to update an event and rejects duplicate code on update', async () => {
      const evt1 = await prisma.event.create({
        data: {
          eventCode: 'UPD-1',
          name: 'Original Name',
          venue: 'Venue 1',
          category: 'Sports',
          dateTime: new Date(futureDate(8)),
          ticketPrice: 700,
          availableSeats: 50,
        },
      });
      await prisma.event.create({
        data: {
          eventCode: 'UPD-2',
          name: 'Second Event',
          venue: 'Venue 2',
          category: 'Sports',
          dateTime: new Date(futureDate(9)),
          ticketPrice: 800,
          availableSeats: 50,
        },
      });

      const updateRes = await request(app)
        .put(`/api/events/${evt1.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Name', ticketPrice: 950 });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.event.name).toBe('Updated Name');
      expect(updateRes.body.data.event.ticketPrice).toBe(950);

      const dupRes = await request(app)
        .put(`/api/events/${evt1.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'UPD-2' });

      expect(dupRes.status).toBe(409);
    });

    it('allows ADMIN to delete an event and blocks regular USER', async () => {
      const evt = await prisma.event.create({
        data: {
          eventCode: 'DEL-1',
          name: 'Delete Me',
          venue: 'Venue X',
          category: 'Theatre',
          dateTime: new Date(futureDate(12)),
          ticketPrice: 500,
          availableSeats: 30,
        },
      });

      const userDel = await request(app)
        .delete(`/api/events/${evt.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(userDel.status).toBe(403);

      const adminDel = await request(app)
        .delete(`/api/events/${evt.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminDel.status).toBe(200);

      const check = await prisma.event.findUnique({ where: { id: evt.id } });
      expect(check).toBeNull();
    });
  });
});
