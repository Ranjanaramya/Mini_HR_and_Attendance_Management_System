import { z } from 'zod';

const passwordPolicy = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(128, 'Password must be at most 128 characters long')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
    password: z.string().min(1, 'Password is required')
  })
});

export const changePasswordSchema = z.object({
  body: z
    .object({
      currentPassword: z.string().min(1, 'Current password is required'),
      newPassword: passwordPolicy,
      confirmPassword: z.string().optional()
    })
    .refine((data) => data.newPassword !== data.currentPassword, {
      message: 'New password must be different from your current password',
      path: ['newPassword']
    })
    .refine(
      (data) => data.confirmPassword === undefined || data.confirmPassword === data.newPassword,
      {
        message: 'Confirm password does not match new password',
        path: ['confirmPassword']
      }
    )
});
