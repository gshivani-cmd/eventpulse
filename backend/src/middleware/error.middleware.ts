import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { AppError } from '../utils/errors';
import { sendError } from '../utils/response';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.message, err.code, err.details);
    return;
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
    sendError(res, 400, details[0]?.message ?? 'Validation failed', 'VALIDATION_ERROR', details);
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      sendError(res, 409, 'A record with the provided unique value already exists', 'CONFLICT');
      return;
    }
    if (err.code === 'P2025') {
      sendError(res, 404, 'Requested record was not found', 'NOT_FOUND');
      return;
    }
  }

  if (env.NODE_ENV !== 'test') {
    console.error('Unhandled error:', err);
  }

  const message =
    env.NODE_ENV === 'production'
      ? 'An unexpected internal server error occurred'
      : err instanceof Error
        ? err.message
        : 'Internal server error';

  sendError(res, 500, message, 'INTERNAL_SERVER_ERROR');
}
