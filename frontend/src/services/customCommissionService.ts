import { apiClient } from './apiClient';

export type CustomCommissionCategory =
  | 'EMBROIDERY_ARTWORK'
  | 'PERSONALISED_HOOP'
  | 'TEXTILE_DECOR'
  | 'WEDDING_GIFT'
  | 'CORPORATE_BULK'
  | 'OTHER';

export type CustomServiceType =
  | 'PERSONALISED_GARMENT'
  | 'TEXTILE_GIFT_ACCESSORY'
  | 'DIY_KIT';

export type CustomFulfilmentMethod =
  | 'STUDIO_VISIT'
  | 'STUDIO_SOURCED_ONLINE'
  | 'DIY_KIT';

export type CustomCommissionStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'NEEDS_INFORMATION'
  | 'DECLINED';

export interface CommissionReferenceImage {
  url: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  provider: string;
}

export interface DiyKitSpecs {
  preferredDesign?: string | null;
  hoopSize?: string | null;
  colorPalette?: string | null;
  skillLevel?: string | null;
  additionalRequirements?: string | null;
}

export const CUSTOM_INTEREST_OPTIONS = [
  'Embroidered clothing',
  'Crochet',
  'Baby & kids',
  'Home & flowers',
  'Wall art',
  'DIY kit',
  'Not sure',
] as const;

export interface CustomCommission {
  id: string;
  referenceNumber: string;
  userId?: string | null;
  fullName: string;
  email?: string | null;
  phone: string;
  interest?: string | null;
  serviceType: CustomServiceType;
  serviceTypeLabel?: string | null;
  fulfilmentMethod: CustomFulfilmentMethod;
  fulfilmentMethodLabel?: string | null;
  category: CustomCommissionCategory;
  categoryLabel?: string | null;
  description: string;
  dimensions?: string | null;
  colorPalette?: string | null;
  quantity: number;
  budgetRange?: string | null;
  desiredCompletionDate?: string | null;
  referenceImages: CommissionReferenceImage[];

  // Garment fields
  garmentType?: string | null;
  garmentSize?: string | null;
  garmentColor?: string | null;
  fitPreference?: string | null;
  fabricPreference?: string | null;
  embroideryStyle?: string | null;
  embroideryPlacement?: string | null;
  embroideryDimensions?: string | null;
  threadColors?: string | null;

  // Textile gift & personalisation fields
  personalisationText?: string | null;
  textileItemType?: string | null;
  giftOccasion?: string | null;

  // DIY kit specs
  diyKitSpecs?: DiyKitSpecs | null;

  // Studio visit preferences
  preferredVisitDate?: string | null;
  preferredVisitTime?: string | null;
  visitNotes?: string | null;

  status: CustomCommissionStatus;

  // Admin-only fields (never present on customer endpoints)
  adminNotes?: string | null;
  garmentSourcingStatus?: string | null;
  sourcingNotes?: string | null;
  supplierDetails?: string | null;
  estimatedGarmentCost?: number | null;

  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone?: string | null;
  } | null;
}

export const SERVICE_TYPES: Array<{
  value: CustomServiceType;
  label: string;
  shortLabel: string;
  tagline: string;
}> = [
  {
    value: 'PERSONALISED_GARMENT',
    label: 'Personalised Garments',
    shortLabel: 'Garments',
    tagline: 'Studio-sourced shirts, sweaters, kurtas & dresses embroidered by hand.',
  },
  {
    value: 'TEXTILE_GIFT_ACCESSORY',
    label: 'Textile Gifts & Accessories',
    shortLabel: 'Textile Gifts',
    tagline: 'Monogrammed handkerchiefs, tote bags, scarves & wedding keepsakes.',
  },
  {
    value: 'DIY_KIT',
    label: 'DIY Embroidery Kits',
    shortLabel: 'DIY Kits',
    tagline: 'Curated hoops, linen fabric, threads & printed patterns for stitching at home.',
  },
];

export const FULFILMENT_METHODS: Array<{
  value: CustomFulfilmentMethod;
  label: string;
  description: string;
}> = [
  {
    value: 'STUDIO_VISIT',
    label: 'Visit the Studio',
    description: 'Discuss designs, explore garment options, and finalise materials in person.',
  },
  {
    value: 'STUDIO_SOURCED_ONLINE',
    label: 'Online — Studio-Sourced',
    description: 'Share your size & colour preferences; we check availability, source & stitch.',
  },
  {
    value: 'DIY_KIT',
    label: 'DIY Kit Enquiry',
    description: 'Curated kit materials prepared for you to stitch by hand at home.',
  },
];

export const GARMENT_TYPES = [
  'Shirt',
  'T-Shirt',
  'Sweater',
  'Cardigan',
  'Sweatshirt',
  'Kurta',
  'Dress',
  'Other',
];

export const GARMENT_SIZES = [
  'XS',
  'S',
  'M',
  'L',
  'XL',
  'XXL',
  'Custom / Discuss at Studio',
];

export const EMBROIDERY_STYLES = [
  'Names & Initials',
  'Monogram',
  'Minimal Floral Embroidery',
  'Small Decorative Motif',
  'Personal Symbol',
  'Dates & Short Text',
  'Custom Illustration',
  'Larger Custom Embroidery Artwork',
];

export const EMBROIDERY_PLACEMENTS = [
  'Left chest',
  'Right chest',
  'Pocket',
  'Collar',
  'Sleeve',
  'Cuff',
  'Back',
  'Front centre',
  'Other',
];

export const TEXTILE_ITEM_TYPES = [
  'Handkerchief',
  'Tote Bag',
  'Pouch',
  'Scarf',
  'Fabric Accessory',
  'Wedding Gift',
  'Anniversary Gift',
  'Baby Gift',
  'Corporate / Bulk Keepsake',
  'Other Textile Keepsake',
];

export const DIY_HOOP_SIZES = [
  '4-inch hoop',
  '6-inch hoop',
  '8-inch hoop',
  '10-inch hoop',
  '12-inch hoop',
  'Not sure — studio recommendation',
];

export const DIY_SKILL_LEVELS = [
  'Complete Beginner',
  'Some Experience',
  'Intermediate',
  'Advanced',
];

export const GARMENT_SOURCING_STATUSES = [
  { value: 'PENDING_AVAILABILITY_CHECK', label: 'Pending Availability Check' },
  { value: 'CHECKING_SUPPLIER', label: 'Checking Supplier Stock' },
  { value: 'GARMENT_AVAILABLE', label: 'Garment Available' },
  { value: 'ALTERNATIVE_SUGGESTED', label: 'Alternative Suggested' },
  { value: 'UNAVAILABLE', label: 'Currently Unavailable' },
  { value: 'STUDIO_IN_PERSON', label: 'To Select In Studio' },
  { value: 'NOT_APPLICABLE', label: 'Not Applicable (DIY Kit)' },
];

export const COMMISSION_CATEGORIES: Array<{
  value: CustomCommissionCategory;
  label: string;
}> = [
  { value: 'EMBROIDERY_ARTWORK', label: 'Embroidery Artwork' },
  { value: 'PERSONALISED_HOOP', label: 'Personalised Hoop' },
  { value: 'TEXTILE_DECOR', label: 'Textile Décor' },
  { value: 'WEDDING_GIFT', label: 'Wedding Gift' },
  { value: 'CORPORATE_BULK', label: 'Corporate / Bulk Commission' },
  { value: 'OTHER', label: 'Other' },
];

export const COMMISSION_STATUS_META: Record<
  CustomCommissionStatus,
  { label: string; badgeVariant: 'info' | 'warning' | 'gold' | 'error' }
> = {
  SUBMITTED: { label: 'Submitted', badgeVariant: 'info' },
  UNDER_REVIEW: { label: 'Under Review', badgeVariant: 'warning' },
  NEEDS_INFORMATION: { label: 'Needs Information', badgeVariant: 'gold' },
  DECLINED: { label: 'Declined', badgeVariant: 'error' },
};

export function getCategoryLabel(category: string): string {
  return COMMISSION_CATEGORIES.find((c) => c.value === category)?.label || category;
}

export function getServiceTypeLabel(serviceType?: string | null): string {
  if (!serviceType) return 'Custom Commission';
  return SERVICE_TYPES.find((s) => s.value === serviceType)?.label || serviceType;
}

export function getFulfilmentLabel(fulfilment?: string | null): string {
  if (!fulfilment) return 'Online — Studio-Sourced';
  return FULFILMENT_METHODS.find((f) => f.value === fulfilment)?.label || fulfilment;
}

export const customCommissionService = {
  submitCommission: async (
    formData: FormData
  ): Promise<{
    success: boolean;
    message: string;
    data: { commission: CustomCommission; emailSent: boolean };
  }> => {
    return apiClient.post('/custom-commissions', formData);
  },

  getMyCommissions: async (): Promise<{
    success: boolean;
    data: { commissions: CustomCommission[] };
  }> => {
    return apiClient.get('/custom-commissions/my');
  },

  getMyCommissionById: async (
    id: string
  ): Promise<{
    success: boolean;
    data: { commission: CustomCommission };
  }> => {
    return apiClient.get(`/custom-commissions/my/${id}`);
  },
};
