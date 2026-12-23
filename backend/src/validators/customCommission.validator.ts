import { z } from 'zod';
import {
  CustomCommissionCategory,
  CustomCommissionStatus,
  CustomFulfilmentMethod,
  CustomServiceType,
} from '@prisma/client';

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

const optionalFutureOrTodayDate = (label: string) =>
  z.preprocess(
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
        message: `${label} must be a valid date`,
      })
      .refine(
        (val) => {
          const parsed = new Date(val);
          const today = new Date();
          today.setUTCHours(0, 0, 0, 0);
          return parsed >= today;
        },
        { message: `${label} cannot be in the past` }
      )
      .optional()
  );

const diyKitSpecsSchema = z.preprocess(
  (val) => {
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (!trimmed) return undefined;
      try {
        return JSON.parse(trimmed);
      } catch {
        return val;
      }
    }
    return val;
  },
  z
    .object({
      preferredDesign: optionalTrimmedString(300),
      hoopSize: optionalTrimmedString(100),
      colorPalette: optionalTrimmedString(200),
      skillLevel: optionalTrimmedString(100),
      additionalRequirements: optionalTrimmedString(1000),
    })
    .optional()
);

export const createCustomCommissionSchema = z.object({
  body: z
    .object({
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

      serviceType: z.nativeEnum(CustomServiceType),
      fulfilmentMethod: z.nativeEnum(CustomFulfilmentMethod).optional(),
      category: z.nativeEnum(CustomCommissionCategory).optional(),

      description: z
        .string()
        .trim()
        .min(10, 'Please describe your request in at least 10 characters')
        .max(3000, 'Description cannot exceed 3000 characters'),
      dimensions: optionalTrimmedString(200),
      colorPalette: optionalTrimmedString(200),
      quantity: z.coerce
        .number()
        .int('Quantity must be a whole number')
        .min(1, 'Quantity must be at least 1')
        .max(1000, 'Quantity cannot exceed 1000')
        .default(1),
      budgetRange: optionalTrimmedString(120),
      desiredCompletionDate: optionalFutureOrTodayDate('Desired completion date'),

      // Optional garment / size-or-age fields
      garmentType: optionalTrimmedString(120),
      garmentSize: optionalTrimmedString(80),
      garmentColor: optionalTrimmedString(120),
      fitPreference: optionalTrimmedString(120),
      fabricPreference: optionalTrimmedString(150),
      embroideryStyle: optionalTrimmedString(150),
      embroideryPlacement: optionalTrimmedString(200),
      embroideryDimensions: optionalTrimmedString(150),
      threadColors: optionalTrimmedString(200),

      // Optional personalisation & textile gift fields
      personalisationText: optionalTrimmedString(300),
      textileItemType: optionalTrimmedString(120),
      giftOccasion: optionalTrimmedString(120),

      // Optional DIY Kit fields (either JSON object or flat fields)
      diyKitSpecs: diyKitSpecsSchema,
      diyPreferredDesign: optionalTrimmedString(300),
      diyHoopSize: optionalTrimmedString(100),
      diyColorPalette: optionalTrimmedString(200),
      diySkillLevel: optionalTrimmedString(100),
      diyAdditionalRequirements: optionalTrimmedString(1000),

      // Optional studio visit preferences (date/time never required)
      preferredVisitDate: optionalFutureOrTodayDate('Preferred studio visit date'),
      preferredVisitTime: optionalTrimmedString(80),
      visitNotes: optionalTrimmedString(1000),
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
    serviceType: z.preprocess(
      (v) => (v === '' ? undefined : v),
      z.nativeEnum(CustomServiceType).optional()
    ),
    fulfilmentMethod: z.preprocess(
      (v) => (v === '' ? undefined : v),
      z.nativeEnum(CustomFulfilmentMethod).optional()
    ),
    garmentType: optionalTrimmedString(120),
    textileItemType: optionalTrimmedString(120),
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
      garmentSourcingStatus: z
        .string()
        .trim()
        .max(120, 'Garment sourcing status cannot exceed 120 characters')
        .nullable()
        .optional(),
      sourcingNotes: z
        .string()
        .max(5000, 'Sourcing notes cannot exceed 5000 characters')
        .nullable()
        .optional(),
      supplierDetails: z
        .string()
        .max(1000, 'Supplier details cannot exceed 1000 characters')
        .nullable()
        .optional(),
      estimatedGarmentCost: z.preprocess(
        (val) => {
          if (val === '' || val === undefined) return undefined;
          if (val === null) return null;
          return val;
        },
        z.coerce
          .number()
          .min(0, 'Estimated garment cost cannot be negative')
          .max(10000000, 'Estimated garment cost is too large')
          .nullable()
          .optional()
      ),
    })
    .refine(
      (data) =>
        data.status !== undefined ||
        data.adminNotes !== undefined ||
        data.garmentSourcingStatus !== undefined ||
        data.sourcingNotes !== undefined ||
        data.supplierDetails !== undefined ||
        data.estimatedGarmentCost !== undefined,
      {
        message: 'Provide at least one field to update',
      }
    ),
});
