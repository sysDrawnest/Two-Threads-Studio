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
      email: z.preprocess(
        (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
        z
          .string()
          .trim()
          .toLowerCase()
          .email('Please provide a valid email address')
          .max(180, 'Email address is too long')
          .optional()
      ),
      phone: z
        .string()
        .trim()
        .min(7, 'Please provide a valid WhatsApp / phone number')
        .max(20, 'Phone number cannot exceed 20 characters')
        .regex(/^[+\d\s()-]{7,20}$/, 'Phone number contains invalid characters'),

      interest: optionalTrimmedString(100),
      serviceType: z.preprocess(
        (v) => (v === '' ? undefined : v),
        z.nativeEnum(CustomServiceType).optional()
      ),
      fulfilmentMethod: z.preprocess(
        (v) => (v === '' ? undefined : v),
        z.nativeEnum(CustomFulfilmentMethod).optional()
      ),
      category: z.preprocess(
        (v) => (v === '' ? undefined : v),
        z.nativeEnum(CustomCommissionCategory).optional()
      ),

      description: z
        .string()
        .trim()
        .max(3000, 'Description cannot exceed 3000 characters')
        .optional()
        .default(''),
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

      // Garment-specific fields
      garmentType: optionalTrimmedString(120),
      garmentSize: optionalTrimmedString(80),
      garmentColor: optionalTrimmedString(120),
      fitPreference: optionalTrimmedString(120),
      fabricPreference: optionalTrimmedString(150),
      embroideryStyle: optionalTrimmedString(150),
      embroideryPlacement: optionalTrimmedString(200),
      embroideryDimensions: optionalTrimmedString(150),
      threadColors: optionalTrimmedString(200),

      // Personalisation & Textile Gift fields
      personalisationText: optionalTrimmedString(300),
      textileItemType: optionalTrimmedString(120),
      giftOccasion: optionalTrimmedString(120),

      // DIY Kit fields (either JSON object or flat fields)
      diyKitSpecs: diyKitSpecsSchema,
      diyPreferredDesign: optionalTrimmedString(300),
      diyHoopSize: optionalTrimmedString(100),
      diyColorPalette: optionalTrimmedString(200),
      diySkillLevel: optionalTrimmedString(100),
      diyAdditionalRequirements: optionalTrimmedString(1000),

      // Studio visit preferences
      preferredVisitDate: optionalFutureOrTodayDate('Preferred studio visit date'),
      preferredVisitTime: optionalTrimmedString(80),
      visitNotes: optionalTrimmedString(1000),
    })
    .superRefine((data, ctx) => {
      // New simple enquiries (chip-based or no explicit serviceType) only require
      // name, valid phone, and either a description or at least one photo (checked in controller).
      if (data.interest || !data.serviceType) {
        return;
      }

      const effectiveFulfilment =
        data.fulfilmentMethod ??
        (data.serviceType === CustomServiceType.DIY_KIT
          ? CustomFulfilmentMethod.DIY_KIT
          : CustomFulfilmentMethod.STUDIO_SOURCED_ONLINE);

      if (data.serviceType === CustomServiceType.DIY_KIT) {
        if (effectiveFulfilment !== CustomFulfilmentMethod.DIY_KIT) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['fulfilmentMethod'],
            message: 'DIY Embroidery Kits must use DIY_KIT fulfilment.',
          });
        }
        const preferredDesign = data.diyKitSpecs?.preferredDesign || data.diyPreferredDesign;
        const hoopSize = data.diyKitSpecs?.hoopSize || data.diyHoopSize || data.dimensions;
        const palette = data.diyKitSpecs?.colorPalette || data.diyColorPalette || data.colorPalette;

        if (!preferredDesign) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['diyPreferredDesign'],
            message: 'Please specify a preferred design or pattern for your DIY kit.',
          });
        }
        if (!hoopSize) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['diyHoopSize'],
            message: 'Please select or enter a preferred hoop size.',
          });
        }
        if (!palette) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['diyColorPalette'],
            message: 'Please specify your preferred colour palette.',
          });
        }
        return;
      }

      // Garment or Textile Gift cannot use DIY_KIT fulfilment
      if (effectiveFulfilment === CustomFulfilmentMethod.DIY_KIT) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['fulfilmentMethod'],
          message: 'Please choose either Studio Visit or Studio-Sourced Online for garments and textile gifts.',
        });
      }

      if (data.serviceType === CustomServiceType.PERSONALISED_GARMENT) {
        if (!data.garmentType) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['garmentType'],
            message: 'Please select a garment type.',
          });
        }
        if (!data.embroideryStyle) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['embroideryStyle'],
            message: 'Please select an embroidery style.',
          });
        }

        // For online sourcing, garment size, colour, placement, size & thread colours are required
        if (effectiveFulfilment === CustomFulfilmentMethod.STUDIO_SOURCED_ONLINE) {
          if (!data.garmentSize) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['garmentSize'],
              message: 'Please specify your garment size for online sourcing.',
            });
          }
          if (!data.garmentColor) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['garmentColor'],
              message: 'Please specify your preferred garment colour.',
            });
          }
          if (!data.embroideryPlacement) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['embroideryPlacement'],
              message: 'Please select or describe the embroidery placement.',
            });
          }
          if (!data.embroideryDimensions && !data.dimensions) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['embroideryDimensions'],
              message: 'Please specify approximate embroidery dimensions.',
            });
          }
          if (!data.threadColors && !data.colorPalette) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['threadColors'],
              message: 'Please specify preferred thread colours.',
            });
          }
        }
      }

      if (data.serviceType === CustomServiceType.TEXTILE_GIFT_ACCESSORY) {
        if (!data.textileItemType && !data.category) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['textileItemType'],
            message: 'Please select a textile gift or accessory item type.',
          });
        }
        if (effectiveFulfilment === CustomFulfilmentMethod.STUDIO_SOURCED_ONLINE && !data.colorPalette && !data.threadColors) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['colorPalette'],
            message: 'Please specify your preferred colours.',
          });
        }
      }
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
