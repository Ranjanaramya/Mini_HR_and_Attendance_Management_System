import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const monthRegex = /^\d{4}-(0[1-9]|1[0-2])$/;

export const monthlyReportQuerySchema = z.object({
  query: z.object({
    employeeId: z.string().regex(objectIdRegex, 'Please select a valid employee'),
    month: z.string().trim().regex(monthRegex, 'Month must be in YYYY-MM format (e.g. 2026-12)')
  })
});
