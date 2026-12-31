import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const phoneRegex = /^[+]?[0-9\s\-()]{7,25}$/;
const employeeIdRegex = /^[A-Za-z0-9\-_]{3,20}$/;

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
    phoneNumber: z
      .string()
      .trim()
      .regex(phoneRegex, 'Please provide a valid phone number (7-25 characters)'),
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
      phoneNumber: z
        .string()
        .trim()
        .regex(phoneRegex, 'Please provide a valid phone number (7-25 characters)')
        .optional(),
      department: z.string().trim().min(2, 'Department must be at least 2 characters').max(80).optional(),
      designation: z.string().trim().min(2, 'Designation must be at least 2 characters').max(80).optional()
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update'
    })
});
