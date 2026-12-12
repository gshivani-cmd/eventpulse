import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function addDays(base: Date, days: number, hour: number): Date {
  const date = new Date(base);
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
}

async function seedAdmin(): Promise<void> {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  const name = process.env.SEED_ADMIN_NAME?.trim() || 'Platform Admin';

  if (!email || !password) {
    console.log('Skipping admin seed: SEED_ADMIN_EMAIL or SEED_ADMIN_PASSWORD not set.');
    return;
  }

  if (
    process.env.NODE_ENV === 'production' &&
    password === 'ChangeMeStrongAdminPass123!'
  ) {
    throw new Error('Refusing to seed production admin with placeholder password.');
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.user.upsert({
    where: { email },
    update: { name, role: 'ADMIN' },
    create: {
      name,
      email,
      passwordHash,
      role: 'ADMIN',
    },
  });

  console.log(`Admin user ensured for ${email}`);
}

async function seedEvents(): Promise<void> {
  const now = new Date();

  const events = [
    {
      eventCode: 'CONC-2026-001',
      name: 'Symphony Under the Stars',
      description:
        'An enchanting open-air orchestral evening featuring classical masterpieces and contemporary film scores under the night sky.',
      venue: 'Royal Philharmonic Amphitheatre, Bengaluru',
      category: 'Concert',
      dateTime: addDays(now, 10, 19),
      ticketPrice: '1499.00',
      availableSeats: 180,
    },
    {
      eventCode: 'CONF-2026-002',
      name: 'Software Craftsmanship & TDD Summit',
      description:
        'A full-day engineering conference exploring eXtreme Programming, Clean Architecture, AI-augmented TDD, and resilient distributed systems.',
      venue: 'TechPark Convention Center, Pune',
      category: 'Conference',
      dateTime: addDays(now, 14, 9),
      ticketPrice: '2499.00',
      availableSeats: 250,
    },
    {
      eventCode: 'SPRT-2026-003',
      name: 'Premier Pro Badminton Finals',
      description:
        'Watch top national and international shuttlers battle for the championship trophy in an electrifying arena.',
      venue: 'Indira Gandhi Indoor Stadium, New Delhi',
      category: 'Sports',
      dateTime: addDays(now, 18, 17),
      ticketPrice: '899.00',
      availableSeats: 320,
    },
    {
      eventCode: 'THTR-2026-004',
      name: 'The Midnight Playwright',
      description:
        'A critically acclaimed contemporary stage drama blending live acoustic music, sharp wit, and minimalist stagecraft.',
      venue: 'Prithvi Cultural Stage, Mumbai',
      category: 'Theatre',
      dateTime: addDays(now, 21, 20),
      ticketPrice: '650.00',
      availableSeats: 95,
    },
    {
      eventCode: 'WKSH-2026-005',
      name: 'Full-Stack TypeScript & Cloud Workshop',
      description:
        'Hands-on intensive bootcamp covering React, Prisma, PostgreSQL transactions, and automated end-to-end testing.',
      venue: 'CraftHub Innovation Studio, Ahmedabad',
      category: 'Workshop',
      dateTime: addDays(now, 25, 10),
      ticketPrice: '1200.00',
      availableSeats: 40,
    },
    {
      eventCode: 'CONC-2026-006',
      name: 'Indie Echoes Music Festival',
      description:
        'Three stages of indie rock, electronic fusion, and acoustic storytelling with artisanal food pop-ups.',
      venue: 'Lakeside Arena, Hyderabad',
      category: 'Concert',
      dateTime: addDays(now, 32, 16),
      ticketPrice: '1750.00',
      availableSeats: 400,
    },
    {
      eventCode: 'CONF-2026-007',
      name: 'Design Systems & Product Craft Forum',
      description:
        'Interactive talks from design engineers on accessibility, typography, and scalable component libraries.',
      venue: 'Design District Auditorium, Bengaluru',
      category: 'Conference',
      dateTime: addDays(now, 38, 10),
      ticketPrice: '1850.00',
      availableSeats: 15,
    },
    {
      eventCode: 'SPRT-2026-008',
      name: 'City Twilight Half-Marathon Expo',
      description:
        'Official race pass and athlete village access for the annual twilight city run along the waterfront.',
      venue: 'Marine Promenade, Kochi',
      category: 'Sports',
      dateTime: addDays(now, 45, 6),
      ticketPrice: '499.00',
      availableSeats: 0,
    },
  ];

  for (const event of events) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }

  console.log(`Seeded ${events.length} sample events.`);
}

async function main(): Promise<void> {
  await seedAdmin();
  await seedEvents();
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
