import bcrypt from 'bcryptjs';
import { IUserRepository, UserRecord } from '../repositories/interfaces';
import { PublicUser } from '../types';
import { ConflictError, NotFoundError, UnauthorizedError } from '../utils/errors';
import { signToken } from '../utils/jwt';
import { LoginDto, RegisterDto } from '../validators/auth.validator';

const BCRYPT_SALT_ROUNDS = 12;

export interface AuthResponse {
  user: PublicUser;
  token: string;
}

export class AuthService {
  constructor(private readonly userRepository: IUserRepository) {}

  private sanitizeUser(user: UserRecord): PublicUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  async register(input: RegisterDto): Promise<AuthResponse> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.userRepository.findByEmail(normalizedEmail);

    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);

    const created = await this.userRepository.create({
      name: input.name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'USER',
    });

    const token = signToken({
      sub: created.id,
      email: created.email,
      role: created.role,
    });

    return {
      user: this.sanitizeUser(created),
      token,
    };
  }

  async login(input: LoginDto): Promise<AuthResponse> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const user = await this.userRepository.findByEmail(normalizedEmail);

    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const token = signToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      user: this.sanitizeUser(user),
      token,
    };
  }

  async getProfile(userId: string): Promise<PublicUser> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }
    return this.sanitizeUser(user);
  }
}
