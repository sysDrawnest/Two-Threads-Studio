import { z } from 'zod';
import { CustomCommissionCategory, CustomCommissionStatus } from '@prisma/client';

const optionalTrimmedString = (maxLen: number) =>
  z.preprocess(
    (val) => {
      if (typeof val === 'string') {
        const trimmed = val.trim();
        return trimmed === '' ? undefined : trimmed;
      }
      return val;
    },
    z.string().max(maxLen).optional()
  );

export const createCustomCommissionSchema = z.object({
  body: z.object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(120, 'Full name cannot exceed 120 characters'),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address')
      .max(180, 'Email address is too long'),
    phone: z
      .string()
      .trim()
      .min(7, 'Please provide a valid phone number')
      .max(20, 'Phone number cannot exceed 20 characters')
      .regex(/^[+\d\s()-]{7,20}$/, 'Phone number contains invalid characters'),
    category: z.nativeEnum(CustomCommissionCategory, {
      message: 'Please select a valid commission category',
    }),
    description: z
      .string()
      .trim()
      .min(20, 'Please describe your piece in at least 20 characters')
      .max(3000, 'Description cannot exceed 3000 characters'),
    dimensions: z
      .string()
      .trim()
      .min(1, 'Preferred dimensions or size is required')
      .max(200, 'Dimensions cannot exceed 200 characters'),
    colorPalette: z
      .string()
      .trim()
      .min(1, 'Preferred colour palette is required')
      .max(200, 'Colour palette cannot exceed 200 characters'),
    quantity: z.coerce
      .number()
      .int('Quantity must be a whole number')
      .min(1, 'Quantity must be at least 1')
      .max(1000, 'Quantity cannot exceed 1000'),
    budgetRange: optionalTrimmedString(120),
    desiredCompletionDate: z.preprocess(
      (val) => {
        if (typeof val === 'string') {
          const trimmed = val.trim();
          return trimmed === '' ? undefined : trimmed;
        }
        return val;
      },
      z
        .string()
        .refine((val) => !Number.isNaN(Date.parse(val)), {
          message: 'Desired completion date must be a valid date',
        })
        .refine(
          (val) => {
            const parsed = new Date(val);
            const today = new Date();
            today.setUTCHours(0, 0, 0, 0);
            return parsed >= today;
          },
          { message: 'Desired completion date cannot be in the past' }
        )
        .optional()
    ),
  }),
});

export const adminListCustomCommissionsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    status: z.preprocess(
      (v) => (v === '' ? undefined : v),
      z.nativeEnum(CustomCommissionStatus).optional()
    ),
    category: z.preprocess(
      (v) => (v === '' ? undefined : v),
      z.nativeEnum(CustomCommissionCategory).optional()
    ),
    search: z.preprocess(
      (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
      z.string().trim().max(120).optional()
    ),
  }),
});

export const adminUpdateCustomCommissionSchema = z.object({
  body: z
    .object({
      status: z.nativeEnum(CustomCommissionStatus).optional(),
      adminNotes: z
        .string()
        .max(5000, 'Internal notes cannot exceed 5000 characters')
        .nullable()
        .optional(),
    })
    .refine((data) => data.status !== undefined || data.adminNotes !== undefined, {
      message: 'Provide either a status or internal notes to update',
    }),
});
