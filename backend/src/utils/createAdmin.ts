import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function createAdminFromEnv(): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? process.env.SEED_ADMIN_PASSWORD;
  const name = (process.env.ADMIN_NAME ?? process.env.SEED_ADMIN_NAME ?? 'Platform Admin').trim();

  if (!email || !password) {
    console.error('Error: Set ADMIN_EMAIL and ADMIN_PASSWORD (or SEED_ADMIN_*) environment variables.');
    process.exit(1);
  }

  if (password.length < 8) {
    console.error('Error: Admin password must be at least 8 characters long.');
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const admin = await prisma.user.upsert({
    where: { email },
    update: { name, passwordHash, role: 'ADMIN' },
    create: { name, email, passwordHash, role: 'ADMIN' },
    select: { id: true, name: true, email: true, role: true },
  });

  console.log(`Admin provisioned: ${admin.email} (${admin.role})`);
}

createAdminFromEnv()
  .catch((err) => {
    console.error('Failed to create admin:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
