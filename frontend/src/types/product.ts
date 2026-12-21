export enum ProductStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  HIDDEN = 'HIDDEN',
  ARCHIVED = 'ARCHIVED',
  OUT_OF_STOCK = 'OUT_OF_STOCK'
}

export enum ProductType {
  PHYSICAL = 'PHYSICAL',
  DIGITAL = 'DIGITAL',
  SERVICE = 'SERVICE',
  WORKSHOP = 'WORKSHOP',
  BUNDLE = 'BUNDLE'
}

export enum CatalogDepartment {
  MEN = 'MEN',
  WOMEN = 'WOMEN',
  KIDS = 'KIDS',
  HOME_LIVING = 'HOME_LIVING',
  CRAFT_DIY = 'CRAFT_DIY',
  ART = 'ART',
  // Legacy DB enum values retained for zero-downtime backward compatibility
  UNISEX = 'UNISEX',
  HOME_DECOR = 'HOME_DECOR',
  CRAFT_SUPPLIES = 'CRAFT_SUPPLIES',
  OTHER = 'OTHER'
}

export enum StudioProductType {
  EMBROIDERY_KIT = 'EMBROIDERY_KIT',
  DIY_KIT = 'DIY_KIT',
  DIGITAL_PATTERN = 'DIGITAL_PATTERN',
  FINISHED_HOOP = 'FINISHED_HOOP',
  HOME_DECOR = 'HOME_DECOR',
  ACCESSORY = 'ACCESSORY',
  FABRIC = 'FABRIC',
  WORKSHOP = 'WORKSHOP',
  GIFT_CARD = 'GIFT_CARD'
}

export enum HomepageSection {
  HERO = 'HERO',
  FEATURED = 'FEATURED',
  NEW_ARRIVALS = 'NEW_ARRIVALS',
  BEST_SELLERS = 'BEST_SELLERS',
  SEASONAL = 'SEASONAL',
  GIFTS = 'GIFTS',
  WORKSHOPS = 'WORKSHOPS',
  KITS = 'KITS',
  PATTERNS = 'PATTERNS',
  BUNDLES = 'BUNDLES'
}

export enum MediaType {
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
  MODEL_3D = 'MODEL_3D',
  DOCUMENT = 'DOCUMENT'
}

export interface AttributeFieldDefinition {
  key: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'multiselect' | 'boolean';
  options?: string[];
  placeholder?: string;
  unit?: string;
  required?: boolean;
}

export interface CustomizationChoiceConfig {
  label: string;
  value: string;
  price: number;
}

export interface CustomizationOptionConfig {
  id: string;
  label: string;
  description?: string;
  type: 'text' | 'textarea' | 'select' | 'checkbox' | 'number' | 'radio';
  required?: boolean;
  price: number;
  maxLength?: number;
  placeholder?: string;
  choices?: CustomizationChoiceConfig[];
  sortOrder?: number;
  isActive?: boolean;
}

export interface SpecialRequestConfig {
  enabled: boolean;
  heading?: string;
  description?: string;
  placeholder?: string;
  required?: boolean;
  maxLength?: number;
}

export interface ProductCustomizationConfig {
  enabled: boolean;
  allowGiftWrap?: boolean;
  options: CustomizationOptionConfig[];
  specialRequest?: SpecialRequestConfig;
}

export interface ProductMedia {
  id: string;
  productId: string;
  type: MediaType;
  url: string;
  thumbnail?: string | null;
  altText?: string | null;
  caption?: string | null;
  sortOrder: number;
  isPrimary: boolean;
  width?: number | null;
  height?: number | null;
  createdAt: string;
}

export interface ProductVariant {
  id?: string;
  productId?: string;
  name: string;
  value: string;
  options?: Record<string, string> | null;
  sku?: string | null;
  priceAdjustment: number;
  stockQuantity: number;
  isActive: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  image?: string | null;
  department: CatalogDepartment;
  parentId?: string | null;
  parent?: { id: string; name: string; slug: string; department?: CatalogDepartment } | null;
  children?: Array<{ id: string; name: string; slug: string; department?: CatalogDepartment; isActive?: boolean }>;
  productTypeHint?: string | null;
  attributeSchema?: AttributeFieldDefinition[] | null;
  isActive?: boolean;
  sortOrder?: number;
  _count?: { products: number };
}

export interface Collection {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  bannerImage?: string | null;
}

export interface Tag {
  id: string;
  name: string;
  slug: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  shortDescription?: string | null;
  description: string;
  sku?: string | null;
  categoryId: string;
  category?: Category;
  collectionId?: string | null;

  price: number;
  comparePrice?: number | null;
  costPrice?: number | null;

  stockQuantity: number;
  lowStockThreshold: number;
  trackInventory: boolean;

  status: ProductStatus;
  type: ProductType;
  department?: CatalogDepartment | null;
  productType?: string | null;
  attributes?: Record<string, any> | null;
  customizationConfig?: ProductCustomizationConfig | null;
  studioType?: StudioProductType | null;
  homepageSections: HomepageSection[];

  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  isLimitedEdition: boolean;
  isExclusive: boolean;
  isEcoFriendly: boolean;
  isDigitalDownload: boolean;

  publishedAt?: string | null;
  isVisible: boolean;
  sortOrder: number;

  subtitle?: string | null;
  productStory?: string | null;
  artisanNotes?: string | null;
  whatsIncluded?: string | null;
  barcode?: string | null;
  searchKeywords: string[];

  isHandmade: boolean;
  isSustainable: boolean;
  isCustomizable: boolean;
  isPersonalizable: boolean;
  allowGiftWrap?: boolean;
  madeToOrder: boolean;
  estimatedProductionDays?: number | null;
  estimatedShippingDays?: number | null;
  estimatedTime?: string | null;

  materials: string[];
  materialsIncluded: string[];
  technique?: string | null;
  careInstructions?: string | null;
  origin?: string | null;

  weight?: number | null;
  dimensions?: any;

  seoTitle?: string | null;
  seoDescription?: string | null;
  seoKeywords?: string | null;
  ogImageUrl?: string | null;
  canonicalUrl?: string | null;
  robotsMeta?: string | null;

  allowBackorders: boolean;
  reservedQuantity: number;
  incomingQuantity: number;

  taxClass?: string | null;
  hsnCode?: string | null;
  gstPercent?: number | null;

  shippingClass?: string | null;
  isFreeShipping: boolean;
  isFragile: boolean;
  packageSize?: string | null;

  allowCod: boolean;
  salesCount: number;

  createdAt: string;
  updatedAt: string;

  images?: ProductMedia[];
  media?: ProductMedia[];
  variants?: ProductVariant[];
  tags?: Tag[];

  averageRating?: number | null;
  reviewCount?: number;
  wishlistCount?: number;
}
