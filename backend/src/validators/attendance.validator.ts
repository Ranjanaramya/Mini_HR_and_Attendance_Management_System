import { z } from 'zod';

const monthRegex = /^\d{4}-(0[1-9]|1[0-2])$/;

export const attendanceHistoryQuerySchema = z.object({
  query: z.object({
    month: z
      .string()
      .trim()
      .regex(monthRegex, 'Month must be in YYYY-MM format (e.g. 2026-12)')
      .optional()
  })
});
