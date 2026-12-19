import { z } from 'zod';
import { CatalogDepartment } from '@prisma/client';

const optionalTrimmedString = (maxLen: number) =>
  z.preprocess(
    (val) => {
      if (typeof val === 'string') {
        const trimmed = val.trim();
        return trimmed === '' ? null : trimmed;
      }
      return val;
    },
    z.string().max(maxLen).nullable().optional()
  );

const optionalUrlOrPath = z.preprocess(
  (val) => {
    if (typeof val === 'string') {
      const trimmed = val.trim();
      return trimmed === '' ? null : trimmed;
    }
    return val;
  },
  z
    .string()
    .refine(
      (val) => val.startsWith('/') || /^https?:\/\/.+/i.test(val),
      { message: 'Image must be a valid URL or path' }
    )
    .nullable()
    .optional()
);

const attributeFieldSchema = z.object({
  key: z.string().min(1).max(64).trim(),
  label: z.string().min(1).max(100).trim(),
  type: z.enum(['text', 'number', 'select', 'multiselect', 'boolean']).default('text'),
  options: z.array(z.string().min(1).max(100)).optional(),
  placeholder: z.string().max(150).optional(),
  unit: z.string().max(30).optional(),
  required: z.boolean().optional().default(false),
});

const normalizeCategoryDepartment = (val: unknown) => {
  if (typeof val !== 'string') return val;
  const upper = val.trim().toUpperCase();
  if (!upper) return undefined;
  if (upper === 'HOME_LIVING') return CatalogDepartment.HOME_DECOR;
  if (upper === 'CRAFT_DIY') return CatalogDepartment.CRAFT_SUPPLIES;
  return upper;
};

// ─── Base ─────────────────────────────────────────────────────────────────────
const categoryBaseSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100).trim(),
  description: optionalTrimmedString(500),
  image: optionalUrlOrPath,
  department: z.preprocess(
    normalizeCategoryDepartment,
    z.nativeEnum(CatalogDepartment).default(CatalogDepartment.OTHER)
  ),
  parentId: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? null : val),
    z.string().min(1).nullable().optional()
  ),
  productTypeHint: optionalTrimmedString(100),
  attributeSchema: z.array(attributeFieldSchema).nullable().optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().nonnegative().default(0),
});

// ─── Create ───────────────────────────────────────────────────────────────────
export const createCategorySchema = z.object({
  body: categoryBaseSchema,
});

export type CreateCategoryDto = z.infer<typeof createCategorySchema>['body'];

// ─── Update ───────────────────────────────────────────────────────────────────
export const updateCategorySchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Category ID is required'),
  }),
  body: categoryBaseSchema.partial(),
});

export type UpdateCategoryDto = z.infer<typeof updateCategorySchema>['body'];

// ─── ID Param ─────────────────────────────────────────────────────────────────
export const categoryIdParamsSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Category ID is required'),
  }),
});
