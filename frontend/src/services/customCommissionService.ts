import { apiClient } from './apiClient';

export type CustomCommissionCategory =
  | 'EMBROIDERY_ARTWORK'
  | 'PERSONALISED_HOOP'
  | 'TEXTILE_DECOR'
  | 'WEDDING_GIFT'
  | 'CORPORATE_BULK'
  | 'OTHER';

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

export interface CustomCommission {
  id: string;
  referenceNumber: string;
  userId?: string | null;
  fullName: string;
  email: string;
  phone: string;
  category: CustomCommissionCategory;
  categoryLabel?: string;
  description: string;
  dimensions: string;
  colorPalette: string;
  quantity: number;
  budgetRange?: string | null;
  desiredCompletionDate?: string | null;
  referenceImages: CommissionReferenceImage[];
  status: CustomCommissionStatus;
  adminNotes?: string | null;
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
  return (
    COMMISSION_CATEGORIES.find((c) => c.value === category)?.label || category
  );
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
