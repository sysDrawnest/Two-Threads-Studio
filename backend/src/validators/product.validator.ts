import { z } from 'zod';
import {
  ProductStatus,
  StudioProductType,
  HomepageSection,
  MediaType,
  CatalogDepartment,
} from '@prisma/client';

const emptyToUndefined = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess(
    (val) => {
      if (val === '' || val === null) return undefined;
      if (typeof val === 'string' && val.trim() === '') return undefined;
      return val;
    },
    schema.optional()
  );

// ─── Customization Config Schema ───────────────────────────────────────────────
const customizationChoiceSchema = z.object({
  label: z.string().min(1).max(100).trim(),
  value: z.string().min(1).max(100).trim(),
  price: z.coerce.number().nonnegative().default(0),
});

const customizationOptionSchema = z.object({
  id: z.string().min(1).max(64).trim(),
  label: z.string().min(1).max(120).trim(),
  description: z.string().max(400).optional(),
  type: z.enum(['text', 'textarea', 'select', 'checkbox', 'number', 'radio']).default('text'),
  required: z.boolean().optional().default(false),
  price: z.coerce.number().nonnegative().default(0),
  maxLength: z.coerce.number().int().positive().max(1000).optional(),
  placeholder: z.string().max(200).optional(),
  choices: z.array(customizationChoiceSchema).optional(),
  sortOrder: z.coerce.number().int().nonnegative().optional(),
  isActive: z.boolean().optional().default(true),
});

const specialRequestConfigSchema = z.object({
  enabled: z.boolean().default(false),
  heading: z.string().max(120).optional(),
  description: z.string().max(400).optional(),
  placeholder: z.string().max(200).optional(),
  required: z.boolean().optional().default(false),
  maxLength: z.coerce.number().int().positive().max(1000).optional().default(500),
});

export const customizationConfigSchema = z.object({
  enabled: z.boolean().default(false),
  allowGiftWrap: z.boolean().optional(),
  options: z.array(customizationOptionSchema).default([]),
  specialRequest: specialRequestConfigSchema.optional(),
});

// ─── Product Variant Inline Sync Schema ────────────────────────────────────────
const inlineVariantSchema = z.object({
  id: z.string().min(1).optional(),
  name: z.string().min(1).max(100).trim(),
  value: z.string().min(1).max(100).trim(),
  options: z.record(z.string(), z.string()).nullable().optional(),
  sku: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? null : val),
    z.string().max(100).nullable().optional()
  ),
  priceAdjustment: z.coerce.number().default(0),
  stockQuantity: z.coerce.number().int().nonnegative().default(0),
  isActive: z.boolean().default(true),
});

const normalizeDepartmentInput = (val: unknown) => {
  if (typeof val !== 'string') return val;
  const upper = val.trim().toUpperCase();
  if (!upper) return undefined;
  // Zero-downtime alias mapping: canonical UI departments -> existing DB enum values
  if (upper === 'HOME_LIVING') return CatalogDepartment.HOME_DECOR;
  if (upper === 'CRAFT_DIY') return CatalogDepartment.CRAFT_SUPPLIES;
  return upper;
};

// ─── Query: List Products (Public) ─────────────────────────────────────────────
export const listProductsQuerySchema = z.object({
  query: z.object({
    page: z.string().optional().default('1').transform(Number).pipe(z.number().int().positive()),
    limit: z.string().optional().default('12').transform(Number).pipe(z.number().int().min(1).max(100)),
    category: z.string().optional(),
    department: z.preprocess(
      normalizeDepartmentInput,
      z.nativeEnum(CatalogDepartment).optional()
    ),
    productType: z.string().max(100).optional(),
    technique: z.string().max(100).optional(),
    collection: z.string().optional(),
    tag: z.string().optional(),
    isFeatured: z.enum(['true', 'false']).optional().transform(v => v === 'true'),
    available: z.enum(['true', 'false']).optional().transform(v => v === 'true'),
    studioType: z.nativeEnum(StudioProductType).optional(),
    minPrice: z.string().optional().transform(Number).pipe(z.number().nonnegative()).optional(),
    maxPrice: z.string().optional().transform(Number).pipe(z.number().positive()).optional(),
    search: z.string().max(200).optional(),
    sort: z.enum(['newest', 'oldest', 'price_asc', 'price_desc', 'rating', 'popular']).optional().default('newest'),
  }),
});

export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>['query'];

// ─── Query: Admin List Products ───────────────────────────────────────────────
export const adminListProductsQuerySchema = z.object({
  query: z.object({
    page: z.string().optional().default('1').transform(Number).pipe(z.number().int().positive()),
    limit: z.string().optional().default('30').transform(Number).pipe(z.number().int().min(1).max(100)),
    status: z.nativeEnum(ProductStatus).optional(),
    category: z.string().optional(),
    department: z.preprocess(
      normalizeDepartmentInput,
      z.nativeEnum(CatalogDepartment).optional()
    ),
    productType: z.string().max(100).optional(),
    collection: z.string().optional(),
    studioType: z.nativeEnum(StudioProductType).optional(),
    search: z.string().max(200).optional(),
    sort: z
      .enum(['newest', 'oldest', 'price_asc', 'price_desc', 'stock_asc', 'stock_desc', 'name_asc', 'name_desc'])
      .optional()
      .default('newest'),
    homepageSection: z.nativeEnum(HomepageSection).optional(),
  }),
});

export type AdminListProductsQuery = z.infer<typeof adminListProductsQuerySchema>['query'];

// ─── Params ───────────────────────────────────────────────────────────────────
export const productSlugParamsSchema = z.object({
  params: z.object({ slug: z.string().min(1).max(255) }),
});

export const productIdParamsSchema = z.object({
  params: z.object({ id: z.string().min(1, 'Product ID is required') }),
});

export const mediaIdParamsSchema = z.object({
  params: z.object({ mediaId: z.string().min(1, 'Media ID is required') }),
});

export const variantIdParamsSchema = z.object({
  params: z.object({ variantId: z.string().min(1, 'Variant ID is required') }),
});

// ─── Body: Create/Update Product Base ─────────────────────────────────────────
const productBaseSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255).trim(),
  shortDescription: emptyToUndefined(z.string().max(500).trim()),
  description: z.string().min(1, 'Description is required').trim(),
  sku: emptyToUndefined(z.string().max(100).trim()),
  categoryId: z.string().min(1, 'Category is required'),
  collectionId: z.string().min(1).nullable().optional().or(z.literal('')),

  // Pricing
  price: z.coerce.number().positive('Price must be positive'),
  comparePrice: emptyToUndefined(z.coerce.number().positive()),
  costPrice: emptyToUndefined(z.coerce.number().nonnegative()),

  // Inventory
  stockQuantity: z.coerce.number().int().nonnegative().default(0),
  lowStockThreshold: z.coerce.number().int().nonnegative().default(5),
  trackInventory: z.boolean().default(true),

  status: z.nativeEnum(ProductStatus).default(ProductStatus.DRAFT),

  // Flexible Taxonomy & Category-Aware Attributes
  department: z.preprocess(
    normalizeDepartmentInput,
    z.nativeEnum(CatalogDepartment).nullable().optional()
  ),
  productType: emptyToUndefined(z.string().max(100).trim()),
  attributes: z.record(z.string(), z.any()).nullable().optional(),
  customizationConfig: customizationConfigSchema.nullable().optional(),

  // Legacy Studio Product Type (optional for backward compatibility, never required)
  studioType: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() ? val.trim().toUpperCase() : undefined),
    z.nativeEnum(StudioProductType).optional()
  ),
  homepageSections: z.array(z.nativeEnum(HomepageSection)).default([]),

  // Boolean Labels
  isFeatured: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isLimitedEdition: z.boolean().default(false),
  isExclusive: z.boolean().default(false),
  isEcoFriendly: z.boolean().default(false),
  isDigitalDownload: z.boolean().default(false),

  // Publishing
  publishedAt: z.coerce.date().optional(),
  isVisible: z.boolean().default(true),
  sortOrder: z.coerce.number().int().default(0),

  // Extended content
  subtitle: emptyToUndefined(z.string().max(255)),
  productStory: emptyToUndefined(z.string()),
  artisanNotes: emptyToUndefined(z.string()),
  whatsIncluded: emptyToUndefined(z.string()),
  barcode: emptyToUndefined(z.string().max(100)),
  searchKeywords: z.array(z.string()).default([]),

  isHandmade: z.boolean().default(true),
  isSustainable: z.boolean().default(false),
  isCustomizable: z.boolean().default(false),
  isPersonalizable: z.boolean().default(false),
  allowGiftWrap: z.boolean().default(true),
  madeToOrder: z.boolean().default(false),
  estimatedProductionDays: emptyToUndefined(z.coerce.number().int().positive()),
  estimatedShippingDays: emptyToUndefined(z.coerce.number().int().positive()),
  estimatedTime: emptyToUndefined(z.string().max(100)),

  materials: z.array(z.string()).default([]),
  materialsIncluded: z.array(z.string()).default([]),
  technique: emptyToUndefined(z.string().max(100)),
  careInstructions: emptyToUndefined(z.string()),
  origin: emptyToUndefined(z.string().max(200)),

  weight: emptyToUndefined(z.coerce.number().nonnegative()),
  dimensions: z
    .object({
      length: z.coerce.number().nonnegative(),
      width: z.coerce.number().nonnegative(),
      height: z.coerce.number().nonnegative(),
      unit: z.enum(['cm', 'in']).default('cm'),
    })
    .nullable()
    .optional(),

  // SEO
  seoTitle: emptyToUndefined(z.string().max(70)),
  seoDescription: emptyToUndefined(z.string().max(160)),
  seoKeywords: emptyToUndefined(z.string().max(255)),
  ogImageUrl: emptyToUndefined(z.string()),
  canonicalUrl: emptyToUndefined(z.string().url()),
  robotsMeta: z.string().max(100).default('index,follow'),

  // Inventory extended
  allowBackorders: z.boolean().default(false),
  reservedQuantity: z.coerce.number().int().nonnegative().default(0),
  incomingQuantity: z.coerce.number().int().nonnegative().default(0),

  // Pricing extended
  taxClass: emptyToUndefined(z.string().max(100)),
  hsnCode: emptyToUndefined(z.string().max(100)),
  gstPercent: emptyToUndefined(z.coerce.number().nonnegative()),

  // Shipping extended
  shippingClass: emptyToUndefined(z.string().max(100)),
  isFreeShipping: z.boolean().default(false),
  isFragile: z.boolean().default(false),
  packageSize: emptyToUndefined(z.string().max(100)),

  allowCod: z.boolean().default(true),

  // Variants & Relations
  variants: z.array(inlineVariantSchema).optional(),
  images: z
    .array(
      z.object({
        url: z.string(),
        isPrimary: z.boolean().optional(),
        sortOrder: z.coerce.number().optional(),
      })
    )
    .optional()
    .default([]),
  tagIds: z.array(z.string().min(1)).optional().default([]),
  secondaryCategoryIds: z.array(z.string().min(1)).optional().default([]),
  additionalCollectionIds: z.array(z.string().min(1)).optional().default([]),
});

export const createProductSchema = z.object({
  body: productBaseSchema,
});

export type CreateProductDto = z.infer<typeof createProductSchema>['body'];

export const updateProductSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Invalid product ID'),
  }),
  body: z.preprocess(
    (obj: any) => {
      if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
        const nullableKeys = new Set([
          'collectionId',
          'department',
          'productType',
          'attributes',
          'customizationConfig',
          'dimensions',
        ]);
        const cleaned: any = {};
        for (const [k, v] of Object.entries(obj)) {
          if (v !== null || nullableKeys.has(k)) cleaned[k] = v;
        }
        return cleaned;
      }
      return obj;
    },
    productBaseSchema.partial()
  ),
});

export type UpdateProductDto = z.infer<typeof updateProductSchema>['body'];

// ─── Status & Inventory Patch ──────────────────────────────────────────────────
export const patchStatusSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Invalid product ID'),
  }),
  body: z.object({
    status: z.nativeEnum(ProductStatus),
  }),
});

export type PatchStatusDto = z.infer<typeof patchStatusSchema>['body'];

export const patchInventorySchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Invalid product ID'),
  }),
  body: z.object({
    stockQuantity: z.number().int().nonnegative().optional(),
    lowStockThreshold: z.number().int().nonnegative().optional(),
    trackInventory: z.boolean().optional(),
    allowBackorders: z.boolean().optional(),
  }),
});

export type PatchInventoryDto = z.infer<typeof patchInventorySchema>['body'];

// ─── Bulk Actions ─────────────────────────────────────────────────────────────
export const bulkActionSchema = z.object({
  body: z.object({
    action: z.enum([
      'publish',
      'hide',
      'archive',
      'delete',
      'feature',
      'unfeature',
      'mark_best_seller',
      'mark_new_arrival',
      'change_category',
      'change_collection',
      'add_homepage_section',
      'remove_homepage_section',
    ]),
    ids: z.array(z.string().min(1)).min(1),
    extra: z.any().optional(),
  }),
});

export type BulkActionDto = z.infer<typeof bulkActionSchema>['body'];

// ─── Duplicate ────────────────────────────────────────────────────────────────
export const duplicateProductSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Invalid product ID'),
  }),
  body: z
    .object({
      withImages: z.boolean().default(true),
      withInventory: z.boolean().default(false),
    })
    .optional(),
});

export type DuplicateProductDto = z.infer<typeof duplicateProductSchema>['body'];

// ─── Media Management ─────────────────────────────────────────────────────────
export const mediaUpsertSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Invalid product ID'),
  }),
  body: z.object({
    type: z.nativeEnum(MediaType).default(MediaType.IMAGE),
    url: z.string().min(1, 'URL is required'),
    thumbnail: z.string().optional(),
    altText: z.string().max(255).optional(),
    caption: z.string().max(255).optional(),
    sortOrder: z.number().int().nonnegative().default(0),
    isPrimary: z.boolean().default(false),
    width: z.number().int().positive().optional(),
    height: z.number().int().positive().optional(),
  }),
});

export type MediaUpsertDto = z.infer<typeof mediaUpsertSchema>['body'];

export const reorderSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Invalid product ID'),
  }),
  body: z.object({
    items: z.array(
      z.object({
        id: z.string().min(1),
        sortOrder: z.number().int().nonnegative(),
      })
    ),
  }),
});

export type ReorderDto = z.infer<typeof reorderSchema>['body'];

// ─── Variant Management ───────────────────────────────────────────────────────
export const variantUpsertSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Invalid product ID'),
  }),
  body: z.object({
    id: z.string().min(1).optional(),
    name: z.string().min(1).max(100),
    value: z.string().min(1).max(100),
    options: z.record(z.string(), z.string()).nullable().optional(),
    sku: z.string().max(100).nullable().optional(),
    priceAdjustment: z.number().default(0),
    stockQuantity: z.number().int().nonnegative().default(0),
    isActive: z.boolean().default(true),
  }),
});

export type VariantUpsertDto = z.infer<typeof variantUpsertSchema>['body'];
