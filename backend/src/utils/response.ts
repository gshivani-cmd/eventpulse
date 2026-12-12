import { Response } from 'express';

export function sendSuccess<T>(
  res: Response,
  statusCode: number,
  data: T,
  message?: string,
): Response {
  return res.status(statusCode).json({
    success: true,
    ...(message ? { message } : {}),
    data,
  });
}

export function sendError(
  res: Response,
  statusCode: number,
  message: string,
  code = 'ERROR',
  details?: unknown,
): Response {
  return res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
    },
  });
}
