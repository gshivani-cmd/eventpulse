import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../../src/app';
import { initializeDatabase, prisma } from '../../src/config/prisma';
import { signToken } from '../../src/utils/jwt';

const app = createApp();

describe('Bookings & Seat Management API (Integration)', () => {
  let adminToken: string;
  let user1Token: string;
  let user2Token: string;
  let user1Id: string;
  let futureEventId: string;
  let pastEventId: string;

  const futureDate = (daysAhead: number) =>
    new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  const pastDate = (daysAgo: number) =>
    new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

  beforeEach(async () => {
    await initializeDatabase();
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const passwordHash = await bcrypt.hash('TestPass123!', 10);
    const admin = await prisma.user.create({
      data: { name: 'Admin', email: 'admin@book.com', passwordHash, role: 'ADMIN' },
    });
    const user1 = await prisma.user.create({
      data: { name: 'User One', email: 'user1@book.com', passwordHash, role: 'USER' },
    });
    const user2 = await prisma.user.create({
      data: { name: 'User Two', email: 'user2@book.com', passwordHash, role: 'USER' },
    });

    user1Id = user1.id;
    adminToken = signToken({ sub: admin.id, email: admin.email, role: 'ADMIN' });
    user1Token = signToken({ sub: user1.id, email: user1.email, role: 'USER' });
    user2Token = signToken({ sub: user2.id, email: user2.email, role: 'USER' });

    const futureEvt = await prisma.event.create({
      data: {
        eventCode: 'BOOK-FUT-1',
        name: 'Future Tech Summit',
        venue: 'Expo Center',
        category: 'Conference',
        dateTime: futureDate(10),
        ticketPrice: 1000,
        availableSeats: 10,
      },
    });
    futureEventId = futureEvt.id;

    const pastEvt = await prisma.event.create({
      data: {
        eventCode: 'BOOK-PAST-1',
        name: 'Past Music Fest',
        venue: 'Old Park',
        category: 'Concert',
        dateTime: pastDate(2),
        ticketPrice: 750,
        availableSeats: 20,
      },
    });
    pastEventId = pastEvt.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, calculates totalPrice, deducts seats, and records booking', async () => {
      const res = await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.booking.userId).toBe(user1Id);
      expect(res.body.data.booking.eventId).toBe(futureEventId);
      expect(res.body.data.booking.tickets).toBe(3);
      expect(res.body.data.booking.totalPrice).toBe(3000);
      expect(res.body.data.booking.status).toBe('CONFIRMED');
      expect(res.body.data.booking.bookingDateTime).toBeTruthy();

      const updatedEvent = await prisma.event.findUnique({ where: { id: futureEventId } });
      expect(updatedEvent!.availableSeats).toBe(7);
    });

    it('preserves historical booking totalPrice when event ticketPrice is updated later', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 2 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.data.booking.totalPrice).toBe(2000);

      await request(app)
        .put(`/api/events/${futureEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 1800 });

      const historyRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user1Token}`);

      expect(historyRes.status).toBe(200);
      expect(historyRes.body.data.bookings[0].totalPrice).toBe(2000);
    });

    it('rejects invalid ticket counts (0, negative, float) without changing seats', async () => {
      for (const badQty of [0, -1, 1.5]) {
        const res = await request(app)
          .post(`/api/events/${futureEventId}/book`)
          .set('Authorization', `Bearer ${user1Token}`)
          .send({ tickets: badQty });

        expect(res.status).toBe(400);
      }

      const evt = await prisma.event.findUnique({ where: { id: futureEventId } });
      expect(evt!.availableSeats).toBe(10);
    });

    it('rejects booking when requested tickets exceed available seats without modifying seats', async () => {
      const res = await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 15 });

      expect(res.status).toBe(409);
      const evt = await prisma.event.findUnique({ where: { id: futureEventId } });
      expect(evt!.availableSeats).toBe(10);
    });

    it('rejects booking a past event without modifying seats', async () => {
      const res = await request(app)
        .post(`/api/events/${pastEventId}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      const evt = await prisma.event.findUnique({ where: { id: pastEventId } });
      expect(evt!.availableSeats).toBe(20);
    });

    it('prevents overselling under concurrent booking requests', async () => {
      const limitedEvent = await prisma.event.create({
        data: {
          eventCode: 'CONC-RACE-1',
          name: 'Limited VIP Session',
          venue: 'Studio',
          category: 'Workshop',
          dateTime: futureDate(5),
          ticketPrice: 500,
          availableSeats: 3,
        },
      });

      const requests = Array.from({ length: 10 }, () =>
        request(app)
          .post(`/api/events/${limitedEvent.id}/book`)
          .set('Authorization', `Bearer ${user1Token}`)
          .send({ tickets: 1 }),
      );

      const responses = await Promise.all(requests);
      const successes = responses.filter((r) => r.status === 201);
      const failures = responses.filter((r) => r.status === 409);

      expect(successes).toHaveLength(3);
      expect(failures).toHaveLength(7);

      const refreshed = await prisma.event.findUnique({ where: { id: limitedEvent.id } });
      expect(refreshed!.availableSeats).toBe(0);

      const bookingsCount = await prisma.booking.count({
        where: { eventId: limitedEvent.id, status: 'CONFIRMED' },
      });
      expect(bookingsCount).toBe(3);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows ADMIN to add seats and blocks regular USER', async () => {
      const forbidden = await request(app)
        .post(`/api/events/${futureEventId}/add-seats`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ seats: 25 });
      expect(forbidden.status).toBe(403);

      const ok = await request(app)
        .post(`/api/events/${futureEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 25 });
      expect(ok.status).toBe(200);
      expect(ok.body.data.event.availableSeats).toBe(35);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('returns only the logged-in user’s bookings', async () => {
      await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Authorization', `Bearer ${user2Token}`)
        .send({ tickets: 1 });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.bookings).toHaveLength(1);
      expect(res.body.data.bookings[0].tickets).toBe(2);
      expect(res.body.data.bookings[0].event.eventCode).toBe('BOOK-FUT-1');
    });

    it('cancels booking, restores seats, and rejects double cancellation', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 4 });

      const bookingId = bookRes.body.data.booking.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.booking.status).toBe('CANCELLED');

      const evtAfterCancel = await prisma.event.findUnique({ where: { id: futureEventId } });
      expect(evtAfterCancel!.availableSeats).toBe(10);

      const doubleCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);
      expect(doubleCancel.status).toBe(409);

      const evtAfterDouble = await prisma.event.findUnique({ where: { id: futureEventId } });
      expect(evtAfterDouble!.availableSeats).toBe(10);
    });

    it('blocks another user from cancelling someone else’s booking', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 2 });

      const bookingId = bookRes.body.data.booking.id;

      const res = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user2Token}`);

      expect(res.status).toBe(403);
    });

    it('blocks cancellation after the event has started', async () => {
      const booking = await prisma.booking.create({
        data: {
          userId: user1Id,
          eventId: pastEventId,
          tickets: 2,
          totalPrice: 1500,
          status: 'CONFIRMED',
        },
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(400);
    });
  });
});
