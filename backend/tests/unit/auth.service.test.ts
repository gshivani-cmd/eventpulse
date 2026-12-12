import { describe, it, expect, vi, beforeEach } from 'vitest';
import bcrypt from 'bcryptjs';
import { AuthService } from '../../src/services/auth.service';
import { IUserRepository, UserRecord } from '../../src/repositories/interfaces';
import { ConflictError, UnauthorizedError } from '../../src/utils/errors';

describe('AuthService (Unit)', () => {
  let userRepo: IUserRepository;
  let authService: AuthService;

  const mockUser: UserRecord = {
    id: 'user-1',
    name: 'Alice Dev',
    email: 'alice@example.com',
    passwordHash: '',
    role: 'USER',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    mockUser.passwordHash = await bcrypt.hash('StrongPass123!', 10);
    userRepo = {
      findByEmail: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
    };
    authService = new AuthService(userRepo);
  });

  describe('register', () => {
    it('hashes the password and creates a USER role account', async () => {
      vi.mocked(userRepo.findByEmail).mockResolvedValue(null);
      vi.mocked(userRepo.create).mockImplementation(async (data) => ({
        ...mockUser,
        name: data.name,
        email: data.email,
        passwordHash: data.passwordHash,
        role: data.role,
      }));

      const result = await authService.register({
        name: 'Alice Dev',
        email: 'Alice@Example.com',
        password: 'StrongPass123!',
      });

      expect(userRepo.findByEmail).toHaveBeenCalledWith('alice@example.com');
      expect(userRepo.create).toHaveBeenCalledTimes(1);
      const createdPayload = vi.mocked(userRepo.create).mock.calls[0][0];
      expect(createdPayload.passwordHash).not.toBe('StrongPass123!');
      expect(await bcrypt.compare('StrongPass123!', createdPayload.passwordHash)).toBe(true);
      expect(createdPayload.role).toBe('USER');
      expect(result.user.email).toBe('alice@example.com');
      expect('passwordHash' in result.user).toBe(false);
      expect(result.token).toBeTruthy();
    });

    it('rejects duplicate email registration with ConflictError', async () => {
      vi.mocked(userRepo.findByEmail).mockResolvedValue(mockUser);

      await expect(
        authService.register({
          name: 'Alice Duplicate',
          email: 'alice@example.com',
          password: 'StrongPass123!',
        }),
      ).rejects.toThrow(ConflictError);
    });
  });

  describe('login', () => {
    it('returns user and JWT token for valid credentials', async () => {
      vi.mocked(userRepo.findByEmail).mockResolvedValue(mockUser);

      const result = await authService.login({
        email: 'ALICE@example.com',
        password: 'StrongPass123!',
      });

      expect(result.user.id).toBe('user-1');
      expect(result.user.role).toBe('USER');
      expect('passwordHash' in result.user).toBe(false);
      expect(typeof result.token).toBe('string');
      expect(result.token.split('.').length).toBe(3);
    });

    it('throws UnauthorizedError when user does not exist', async () => {
      vi.mocked(userRepo.findByEmail).mockResolvedValue(null);

      await expect(
        authService.login({
          email: 'missing@example.com',
          password: 'StrongPass123!',
        }),
      ).rejects.toThrow(UnauthorizedError);
    });

    it('throws UnauthorizedError when password is incorrect', async () => {
      vi.mocked(userRepo.findByEmail).mockResolvedValue(mockUser);

      await expect(
        authService.login({
          email: 'alice@example.com',
          password: 'WrongPassword!',
        }),
      ).rejects.toThrow(UnauthorizedError);
    });
  });
});
