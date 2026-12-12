import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';

const app = createApp();

describe('Authentication & Authorization API (Integration)', () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user with hashed password and returns 201 + JWT', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'John Craft',
        email: 'john@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('john@example.com');
      expect(res.body.data.user.role).toBe('USER');
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect(res.body.data.token).toBeTruthy();

      const saved = await prisma.user.findUnique({ where: { email: 'john@example.com' } });
      expect(saved).not.toBeNull();
      expect(saved!.passwordHash).not.toBe('Password123!');
      expect(await bcrypt.compare('Password123!', saved!.passwordHash)).toBe(true);
    });

    it('ignores any client-supplied role and assigns USER role', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'Password123!',
        role: 'ADMIN',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.user.role).toBe('USER');
    });

    it('rejects duplicate email registration with 409 Conflict', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'John Craft',
        email: 'john@example.com',
        password: 'Password123!',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'John Second',
        email: 'JOHN@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('rejects invalid input payload with 400 Validation Error', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'J',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'Password123!',
      });
    });

    it('logs in with valid credentials and returns JWT', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'jane@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeTruthy();
      expect(res.body.data.user.email).toBe('jane@example.com');
    });

    it('rejects wrong password with 401 Unauthorized', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'jane@example.com',
        password: 'WrongPassword!',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('rejects unknown email with 401 Unauthorized', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Protected Routes & Admin Authorization', () => {
    it('rejects missing JWT token with 401 Unauthorized', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });

    it('rejects malformed or invalid JWT token with 401 Unauthorized', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(res.status).toBe(401);
    });

    it('returns current user profile with valid JWT', async () => {
      const reg = await request(app).post('/api/auth/register').send({
        name: 'Valid User',
        email: 'valid@example.com',
        password: 'Password123!',
      });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${reg.body.data.token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.user.email).toBe('valid@example.com');
    });

    it('rejects regular USER from admin-only endpoints with 403 Forbidden', async () => {
      const reg = await request(app).post('/api/auth/register').send({
        name: 'Regular User',
        email: 'user@example.com',
        password: 'Password123!',
      });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${reg.body.data.token}`)
        .send({
          eventCode: 'EVT-1',
          name: 'Test Event',
          venue: 'Main Hall',
          category: 'Concert',
          dateTime: new Date(Date.now() + 86400000).toISOString(),
          ticketPrice: 500,
          availableSeats: 100,
        });

      expect(res.status).toBe(403);
    });
  });
});
