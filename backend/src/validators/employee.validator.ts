import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const employeeIdRegex = /^[A-Za-z0-9\-_]{3,20}$/;

// Allows optional leading "+", digits, spaces, hyphens, and balanced parentheses
const allowedPhoneCharsRegex = /^\+?[\d\s\-()]+$/;

export function isValidStandardPhoneNumber(rawValue: string): boolean {
  const value = rawValue.trim();
  if (!value || !allowedPhoneCharsRegex.test(value)) {
    return false;
  }

  // Reject unbalanced or nested parentheses
  let openParens = 0;
  for (const ch of value) {
    if (ch === '(') openParens += 1;
    if (ch === ')') openParens -= 1;
    if (openParens < 0 || openParens > 1) return false;
  }
  if (openParens !== 0) return false;

  const digits = value.replace(/\D/g, '');

  // Reject repeated single-digit placeholders like 0000000000 or 1111111111
  if (/^(\d)\1+$/.test(digits)) {
    return false;
  }

  if (value.startsWith('+')) {
    // E.164 international standard: country code starts with 1-9, 8 to 15 total digits
    if (!/^[1-9]\d{7,14}$/.test(digits)) {
      return false;
    }
    // Sri Lanka (+94) numbers are 94 + 9 subscriber digits (11 digits total)
    if (digits.startsWith('94') && digits.length !== 11) {
      return false;
    }
    return true;
  }

  // Standard local format: 9 to 15 digits (e.g. 0771234567, 011-234-5678)
  return digits.length >= 9 && digits.length <= 15;
}

const phoneNumberSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/\s+/g, ' '))
  .refine(isValidStandardPhoneNumber, {
    message:
      'Please enter a valid phone number (e.g. +94 77 123 4567 or 0771234567, 9-15 digits)'
  });

export const employeeIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid employee ID format')
  })
});

export const listEmployeesQuerySchema = z.object({
  query: z.object({
    search: z.string().trim().max(100).optional(),
    status: z.enum(['all', 'active', 'inactive']).optional().default('all'),
    department: z.string().trim().max(80).optional(),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(50)
  })
});

export const createEmployeeSchema = z.object({
  body: z.object({
    employeeId: z
      .string()
      .trim()
      .regex(employeeIdRegex, 'Employee ID must be 3-20 alphanumeric characters or hyphens')
      .transform((v) => v.toUpperCase())
      .optional()
      .or(z.literal('').transform(() => undefined)),
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
    email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
    phoneNumber: phoneNumberSchema,
    department: z.string().trim().min(2, 'Department is required').max(80),
    designation: z.string().trim().min(2, 'Designation is required').max(80)
  })
});

export const updateEmployeeSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid employee ID format')
  }),
  body: z
    .object({
      employeeId: z
        .string()
        .trim()
        .regex(employeeIdRegex, 'Employee ID must be 3-20 alphanumeric characters or hyphens')
        .transform((v) => v.toUpperCase())
        .optional(),
      fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120).optional(),
      email: z.string().trim().email('Please provide a valid email address').toLowerCase().optional(),
      phoneNumber: phoneNumberSchema.optional(),
      department: z.string().trim().min(2, 'Department must be at least 2 characters').max(80).optional(),
      designation: z.string().trim().min(2, 'Designation must be at least 2 characters').max(80).optional()
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update'
    })
});
