import { NextFunction, Request, Response } from 'express';
import { IUser, User, UserRole } from '../models/User';
import { verifyAccessToken } from '../utils/jwt';
import { AppError } from './error.middleware';

declare global {
  namespace Express {
    interface Request {
      user?: IUser;
    }
  }
}

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'Authentication required. Please log in.', 'UNAUTHORIZED');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError(401, 'Authentication token is missing.', 'UNAUTHORIZED');
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      throw new AppError(401, 'Invalid or expired authentication token.', 'INVALID_TOKEN');
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      throw new AppError(401, 'User account no longer exists.', 'UNAUTHORIZED');
    }

    if (!user.isActive) {
      throw new AppError(
        403,
        'Your account has been deactivated. Please contact an administrator.',
        'ACCOUNT_DEACTIVATED'
      );
    }

    if (user.tokenVersion !== payload.tokenVersion) {
      throw new AppError(
        401,
        'Your session has expired or been revoked. Please log in again.',
        'TOKEN_REVOKED'
      );
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

export function requirePasswordChanged(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(new AppError(401, 'Authentication required.', 'UNAUTHORIZED'));
    return;
  }

  if (req.user.mustChangePassword) {
    next(
      new AppError(
        403,
        'You must change your temporary password before accessing this resource.',
        'PASSWORD_CHANGE_REQUIRED'
      )
    );
    return;
  }

  next();
}

export function authorize(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'Authentication required.', 'UNAUTHORIZED'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          403,
          'You do not have permission to perform this action.',
          'FORBIDDEN'
        )
      );
      return;
    }

    next();
  };
}
