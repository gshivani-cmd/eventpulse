import { PrismaClient } from '@prisma/client';
import { CreateUserInput, IUserRepository, UserRecord } from './interfaces';
import { Role } from '../types';

export class PrismaUserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  private toRecord(user: {
    id: string;
    name: string;
    email: string;
    passwordHash: string;
    role: string;
    createdAt: Date;
    updatedAt: Date;
  }): UserRecord {
    return {
      ...user,
      role: user.role as Role,
    };
  }

  async findByEmail(email: string): Promise<UserRecord | null> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    return user ? this.toRecord(user) : null;
  }

  async findById(id: string): Promise<UserRecord | null> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    return user ? this.toRecord(user) : null;
  }

  async create(data: CreateUserInput): Promise<UserRecord> {
    const user = await this.prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash: data.passwordHash,
        role: data.role,
      },
    });
    return this.toRecord(user);
  }
}
