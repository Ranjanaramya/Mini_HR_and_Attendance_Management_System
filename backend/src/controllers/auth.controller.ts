import { NextFunction, Request, Response } from 'express';
import { changeUserPassword, loginUser, logoutUser } from '../services/auth.service';
import { toUserDTO } from '../utils/dto';

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = req.body;
    const result = await loginUser(email, password);
    res.status(200).json({
      success: true,
      message: result.user.mustChangePassword
        ? 'Login successful. Please change your temporary password to continue.'
        : 'Login successful.',
      data: result
    });
  } catch (error) {
    next(error);
  }
}

export async function me(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.status(200).json({
      success: true,
      message: 'Authenticated user retrieved.',
      data: {
        user: toUserDTO(req.user!)
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { currentPassword, newPassword } = req.body;
    const result = await changeUserPassword(req.user!._id.toString(), currentPassword, newPassword);
    res.status(200).json({
      success: true,
      message: 'Password updated successfully.',
      data: result
    });
  } catch (error) {
    next(error);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await logoutUser(req.user!._id.toString());
    res.status(200).json({
      success: true,
      message: 'Logged out successfully.'
    });
  } catch (error) {
    next(error);
  }
}
