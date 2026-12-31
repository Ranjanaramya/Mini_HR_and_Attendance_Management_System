import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(statusCode: number, message: string, code = 'APP_ERROR', details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`, 'ROUTE_NOT_FOUND'));
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      code: err.code,
      message: err.message,
      ...(err.details ? { errors: err.details } : {})
    });
    return;
  }

  if (err instanceof ZodError) {
    const fieldErrors = err.errors.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message
    }));
    res.status(400).json({
      success: false,
      code: 'VALIDATION_ERROR',
      message: fieldErrors[0]?.message || 'Invalid request data',
      errors: fieldErrors
    });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({
      success: false,
      code: 'INVALID_ID',
      message: `Invalid identifier format for field "${err.path}"`
    });
    return;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const fieldErrors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message
    }));
    res.status(400).json({
      success: false,
      code: 'MODEL_VALIDATION_ERROR',
      message: fieldErrors[0]?.message || 'Database validation failed',
      errors: fieldErrors
    });
    return;
  }

  const mongoError = err as { code?: number; keyPattern?: Record<string, unknown>; message?: string };
  if (mongoError?.code === 11000) {
    const fields = Object.keys(mongoError.keyPattern || {});
    if (fields.includes('userId') && fields.includes('status')) {
      res.status(409).json({
        success: false,
        code: 'ALREADY_CHECKED_IN',
        message: 'You already have an active check-in session. Please check out first.'
      });
      return;
    }

    const fieldLabel = fields[0] || 'field';
    res.status(409).json({
      success: false,
      code: 'DUPLICATE_VALUE',
      message: `A record with this ${fieldLabel} already exists.`
    });
    return;
  }

  console.error('[Unhandled Error]', err);
  res.status(500).json({
    success: false,
    code: 'INTERNAL_SERVER_ERROR',
    message: 'An unexpected server error occurred. Please try again later.'
  });
}
