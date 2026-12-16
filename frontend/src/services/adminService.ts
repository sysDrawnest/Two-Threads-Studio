/**
 * Admin Service — Phase 6A
 * Centralized API client for all admin operations
 */

import { apiClient } from './apiClient';
import { Product } from '../types/product';

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PaginatedProductsResponse {
  products: Product[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage?: boolean;
    hasPrevPage?: boolean;
  };
}

// Basic types to satisfy the compiler
export type Order = any;
export type User = any;
export type Review = any;

export const adminService = {
  // ── Upload ────────────────────────────────────────────────────────────────
  getUploadStatus: async () => {
    const response = await apiClient.get('/upload/status');
    return response;
  },

  uploadImage: async (file: File) => {
    const formData = new FormData();
    formData.append('image', file);
    const response = await apiClient.post('/upload/single', formData);
    return response;
  },

  uploadMultipleImages: async (files: File[]) => {
    const formData = new FormData();
    files.forEach(file => formData.append('images', file));
    const response = await apiClient.post('/upload/multiple', formData);
    return response;
  },

  // ── Dashboard ─────────────────────────────────────────────────────────────
  getDashboard: async () => {
    const response = await apiClient.get('/admin/dashboard');
    return response;
  },

  // ── Orders ────────────────────────────────────────────────────────────────
  listOrders: async (params?: any): Promise<PaginatedResponse<Order>> => {
    const response = await apiClient.get('/admin/orders', { params });
    return response;
  },
  
  getOrder: async (id: string): Promise<Order> => {
    const response = await apiClient.get(`/admin/orders/${id}`);
    return response;
  },
  
  updateOrderStatus: async (id: string, status: string, note?: string) => {
    const response = await apiClient.patch(`/admin/orders/${id}/status`, { status, note });
    return response;
  },
  
  updateOrderNote: async (id: string, note: string) => {
    const response = await apiClient.patch(`/admin/orders/${id}/note`, { note });
    return response;
  },

  // ── Shipping Engine ───────────────────────────────────────────────────────
  createShipment: async (orderId: string) => {
    return apiClient.post(`/admin/shipments/${orderId}`);
  },

  markShipped: async (orderId: string) => {
    return apiClient.post(`/admin/shipments/${orderId}/ship`);
  },

  markDelivered: async (orderId: string) => {
    return apiClient.post(`/admin/shipments/${orderId}/deliver`);
  },

  schedulePickup: async (orderId: string, pickupDate?: string) => {
    return apiClient.post(`/admin/shipments/${orderId}/pickup`, { pickupDate });
  },

  generateLabel: async (orderId: string) => {
    return apiClient.post(`/admin/shipments/${orderId}/label`);
  },

  generateInvoice: async (orderId: string) => {
    return apiClient.post(`/admin/shipments/${orderId}/invoice`);
  },

  cancelShipment: async (orderId: string, reason?: string) => {
    return apiClient.post(`/admin/shipments/${orderId}/cancel`, { reason });
  },

  createReturnShipment: async (orderId: string) => {
    return apiClient.post(`/admin/shipments/${orderId}/return`);
  },

  getShipmentTimeline: async (orderId: string) => {
    return apiClient.get(`/admin/shipments/${orderId}/timeline`);
  },

  getProviderHealth: async () => {
    return apiClient.get('/admin/shipments/health');
  },

  getShippingCapabilities: async () => {
    return apiClient.get('/admin/shipments/capabilities');
  },

  getShippingSettings: async () => {
    return apiClient.get('/admin/shipments/settings');
  },

  updateShippingSettings: async (data: any) => {
    return apiClient.put('/admin/shipments/settings', data);
  },
  
  // ── Customers ─────────────────────────────────────────────────────────────
  listCustomers: async (params?: any): Promise<PaginatedResponse<User>> => {
    const response = await apiClient.get('/admin/customers', { params });
    return response;
  },
  
  getCustomer: async (id: string) => {
    const response = await apiClient.get(`/admin/customers/${id}`);
    return response;
  },
  
  updateCustomerStatus: async (id: string, isActive: boolean) => {
    const response = await apiClient.patch(`/admin/customers/${id}/status`, { isActive });
    return response;
  },

  deleteCustomer: async (id: string) => {
    const response = await apiClient.delete(`/admin/customers/${id}`);
    return response;
  },
  
  // ── PIM / Products ────────────────────────────────────────────────────────
  listProducts: async (params?: any): Promise<PaginatedProductsResponse> => {
    const response = await apiClient.get('/products/admin', { params });
    return response.data;
  },
  
  getProduct: async (id: string) => {
    const response = await apiClient.get(`/products/admin/${id}`);
    return response.data;
  },
  
  createProduct: async (data: any) => {
    const response = await apiClient.post('/products', data);
    return response.data;
  },
  
  updateProduct: async (id: string, data: any) => {
    const response = await apiClient.put(`/products/${id}`, data);
    return response.data;
  },
  
  deleteProduct: async (id: string) => {
    const response = await apiClient.delete(`/products/${id}`);
    return response.data;
  },
  
  duplicateProduct: async (id: string, data: any) => {
    const response = await apiClient.post(`/products/${id}/duplicate`, data);
    return response.data;
  },
  
  bulkProductAction: async (data: any) => {
    const response = await apiClient.post('/products/admin/bulk-action', data);
    return response.data;
  },
  
  addProductMedia: async (id: string, data: any) => {
    const response = await apiClient.post(`/products/${id}/media`, data);
    return response.data;
  },
  
  removeProductMedia: async (id: string, mediaId: string) => {
    const response = await apiClient.delete(`/products/${id}/media/${mediaId}`);
    return response.data;
  },
  
  reorderProductMedia: async (id: string, data: any) => {
    const response = await apiClient.put(`/products/${id}/media/reorder`, data);
    return response.data;
  },
  
  upsertProductVariant: async (id: string, data: any) => {
    const response = await apiClient.post(`/products/${id}/variants`, data);
    return response.data;
  },
  
  deleteProductVariant: async (id: string, variantId: string) => {
    const response = await apiClient.delete(`/products/${id}/variants/${variantId}`);
    return response.data;
  },
  
  getProductAnalytics: async (id: string) => {
    const response = await apiClient.get(`/products/${id}/analytics`);
    return response.data;
  },
  
  listInventory: async (params?: any): Promise<PaginatedResponse<Product>> => {
    const response = await apiClient.get('/admin/inventory', { params });
    return response.data;
  },
  
  adjustStock: async (id: string, data: { adjustment: number, reason?: string, variantId?: string }) => {
    const response = await apiClient.patch(`/admin/inventory/${id}`, data);
    return response.data;
  },
  
  // ── Reviews ───────────────────────────────────────────────────────────────
  listReviews: async (params?: any): Promise<PaginatedResponse<Review>> => {
    const response = await apiClient.get('/admin/reviews', { params });
    return response;
  },
  
  approveReview: async (id: string) => {
    const response = await apiClient.patch(`/admin/reviews/${id}/approve`);
    return response;
  },
  
  rejectReview: async (id: string) => {
    const response = await apiClient.patch(`/admin/reviews/${id}/reject`);
    return response;
  },
  
  deleteReview: async (id: string) => {
    const response = await apiClient.delete(`/admin/reviews/${id}`);
    return response;
  },

  moderateReview: async (id: string, data: { status?: string; isFeatured?: boolean; isPinned?: boolean; rejectionReason?: string }) => {
    const response = await apiClient.patch(`/admin/reviews/${id}/moderate`, data);
    return response;
  },
  
  // ── Risk & Fraud ──────────────────────────────────────────────────────────
  getRiskDashboard: async () => {
    const response = await apiClient.get('/admin/risk/dashboard');
    return response;
  },
  
  listFraudFlags: async (params?: any) => {
    const response = await apiClient.get('/admin/risk/fraud-flags', { params });
    return response;
  },
  
  resolveFraudFlag: async (flagId: string) => {
    const response = await apiClient.patch(`/admin/risk/fraud-flags/${flagId}/resolve`);
    return response;
  },
  
  listReviewQueue: async (params?: any) => {
    const response = await apiClient.get('/admin/risk/review-queue', { params });
    return response;
  },
  
  approveOrder: async (orderId: string, note?: string) => {
    const response = await apiClient.post(`/admin/risk/review-queue/${orderId}/approve`, { note });
    return response;
  },
  
  rejectOrder: async (orderId: string, note?: string) => {
    const response = await apiClient.post(`/admin/risk/review-queue/${orderId}/reject`, { note });
    return response;
  },

  blockCustomer: async (userId: string, data: { isBlocked: boolean, reason?: string }) => {
    const response = await apiClient.patch(`/admin/risk/customers/${userId}/block`, data);
    return response;
  },

  // ── Analytics ─────────────────────────────────────────────────────────────
  getAnalyticsRevenue: async (params?: any) => {
    const response = await apiClient.get('/admin/analytics/revenue', { params });
    return response;
  },
  
  getAnalyticsOrders: async (params?: any) => {
    const response = await apiClient.get('/admin/analytics/orders', { params });
    return response;
  },
  
  getAnalyticsProducts: async (params?: any) => {
    const response = await apiClient.get('/admin/analytics/products', { params });
    return response;
  },
  
  getAnalyticsCustomers: async (params?: any) => {
    const response = await apiClient.get('/admin/analytics/customers', { params });
    return response;
  },

  getAnalyticsCategories: async (params?: any) => {
    const response = await apiClient.get('/admin/analytics/categories', { params });
    return response;
  },
  
  // ── Settings ──────────────────────────────────────────────────────────────
  getSettings: async () => {
    const response = await apiClient.get('/admin/settings');
    return response;
  },
  
  updateSettingsCompany: async (data: any) => {
    const response = await apiClient.patch('/admin/settings/company', data);
    return response;
  },
  
  updateSettingsGst: async (data: any) => {
    const response = await apiClient.patch('/admin/settings/gst', data);
    return response;
  },
  
  updateSettingsShipping: async (data: any) => {
    const response = await apiClient.patch('/admin/settings/shipping', data);
    return response;
  },
  
  updateSettingsCod: async (data: any) => {
    const response = await apiClient.patch('/admin/settings/cod', data);
    return response;
  },
  
  updateSettingsReturns: async (data: any) => {
    const response = await apiClient.patch('/admin/settings/returns', data);
    return response;
  },
  
  updateSettingsInvoice: async (data: any) => {
    const response = await apiClient.patch('/admin/settings/invoice', data);
    return response;
  },
  
  updateSettingsContact: async (data: any) => {
    const response = await apiClient.patch('/admin/settings/contact', data);
    return response;
  },
  
  updateSettingsEmailTemplates: async (data: any) => {
    const response = await apiClient.patch('/admin/settings/email-templates', data);
    return response;
  },

  // ── Categories ────────────────────────────────────────────────────────────
  listCategoriesAdmin: async (): Promise<any> => {
    const response = await apiClient.get('/categories/admin');
    return response.data;
  },
  createCategory: async (data: any) => {
    const response = await apiClient.post('/categories', data);
    return response.data;
  },
  updateCategory: async (id: string, data: any) => {
    const response = await apiClient.put(`/categories/${id}`, data);
    return response.data;
  },
  toggleCategoryActive: async (id: string) => {
    const response = await apiClient.patch(`/categories/${id}/toggle`);
    return response.data;
  },
  deleteCategory: async (id: string) => {
    const response = await apiClient.delete(`/categories/${id}`);
    return response.data;
  },

  // ── Collections ───────────────────────────────────────────────────────────
  listCollectionsAdmin: async (): Promise<any> => {
    const response = await apiClient.get('/collections');
    return response.data;
  },
  createCollection: async (data: any) => {
    const response = await apiClient.post('/collections', data);
    return response.data;
  },
  updateCollection: async (id: string, data: any) => {
    const response = await apiClient.put(`/collections/${id}`, data);
    return response.data;
  },
  deleteCollection: async (id: string) => {
    const response = await apiClient.delete(`/collections/${id}`);
    return response.data;
  },

  // ── Refunds ───────────────────────────────────────────────────────────────
  processRefund: async (paymentId: string, data: { amount?: number; reason?: string }) => {
    const response = await apiClient.post(`/admin/payments/${paymentId}/refund`, data);
    return response;
  },

  retryRefund: async (refundId: string) => {
    const response = await apiClient.post(`/admin/refunds/${refundId}/retry`);
    return response.data;
  },

  syncRefund: async (refundId: string) => {
    const response = await apiClient.post(`/admin/refunds/${refundId}/sync`);
    return response.data;
  },

  overrideRefund: async (refundId: string, reason: string) => {
    const response = await apiClient.post(`/admin/refunds/${refundId}/override`, { reason });
    return response.data;
  },

  getRefundAnalytics: async () => {
    const response = await apiClient.get('/admin/analytics/refunds');
    return response.data;
  },

  // ── Security & RBAC ───────────────────────────────────────────────────────
  getSecurityAuditLogs: async (params?: any) => {
    const response = await apiClient.get('/admin/risk/dashboard', { params });
    return response;
  },

  updateSecuritySettings: async (data: any) => {
    const response = await apiClient.patch('/admin/settings/company', data);
    return response;
  },

  // ── Promotions & Coupons (Phase 7.3) ───────────────────────────────────────
  listCouponsAdmin: async (params?: any): Promise<any> => {
    const response = await apiClient.get('/admin/coupons', { params });
    return response;
  },

  getCouponAdmin: async (id: string): Promise<any> => {
    const response = await apiClient.get(`/admin/coupons/${id}`);
    return response.data;
  },

  createCouponAdmin: async (data: any): Promise<any> => {
    const response = await apiClient.post('/admin/coupons', data);
    return response.data;
  },

  updateCouponAdmin: async (id: string, data: any): Promise<any> => {
    const response = await apiClient.put(`/admin/coupons/${id}`, data);
    return response.data;
  },

  deleteCouponAdmin: async (id: string): Promise<any> => {
    const response = await apiClient.delete(`/admin/coupons/${id}`);
    return response.data;
  },

  cloneCouponAdmin: async (id: string): Promise<any> => {
    const response = await apiClient.post(`/admin/coupons/${id}/clone`);
    return response.data;
  },

  toggleCouponActiveAdmin: async (id: string): Promise<any> => {
    const response = await apiClient.patch(`/admin/coupons/${id}/toggle`);
    return response.data;
  },

  getCouponAnalyticsAdmin: async (): Promise<any> => {
    const response = await apiClient.get('/admin/coupons/analytics/summary');
    return response.data;
  },

  // ── Returns Management ─────────────────────────────────────────────────
  listReturnRequests: async (params?: {
    status?: string;
    fraudFlagged?: boolean;
    autoApproved?: boolean;
    startDate?: string;
    endDate?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.fraudFlagged !== undefined) query.set('fraudFlagged', String(params.fraudFlagged));
    if (params?.autoApproved !== undefined) query.set('autoApproved', String(params.autoApproved));
    if (params?.startDate) query.set('startDate', params.startDate);
    if (params?.endDate) query.set('endDate', params.endDate);
    if (params?.search) query.set('search', params.search);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    return apiClient.get(`/admin/returns?${query.toString()}`);
  },
  
  getReturnRequest: async (returnId: string) =>
    apiClient.get(`/admin/returns/${returnId}`),

  getReturnAnalytics: async (startDate?: string, endDate?: string) => {
    const query = new URLSearchParams();
    if (startDate) query.set('startDate', startDate);
    if (endDate) query.set('endDate', endDate);
    return apiClient.get(`/admin/returns/analytics?${query.toString()}`);
  },
  
  approveReturn: async (returnId: string, data?: { note?: string; approvedAmount?: number; refundType?: string; restockingFee?: number }) =>
    apiClient.post(`/admin/returns/${returnId}/approve`, data || {}),

  rejectReturn: async (returnId: string, note: string) =>
    apiClient.post(`/admin/returns/${returnId}/reject`, { note }),

  markReturnPickedUp: async (returnId: string) =>
    apiClient.post(`/admin/returns/${returnId}/picked-up`, {}),

  markReturnReceived: async (returnId: string) =>
    apiClient.post(`/admin/returns/${returnId}/received`, {}),

  recordReturnInspection: async (returnId: string, data: {
    passed: boolean;
    disposition?: string;
    note?: string;
    adjustedAmount?: number;
  }) => apiClient.post(`/admin/returns/${returnId}/inspect`, data),

  // ── Custom Commissions ─────────────────────────────────────────────────
  listCustomCommissions: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    category?: string;
    serviceType?: string;
    fulfilmentMethod?: string;
    garmentType?: string;
    textileItemType?: string;
    search?: string;
  }) => apiClient.get('/admin/custom-commissions', { params }),

  getCustomCommission: async (id: string) =>
    apiClient.get(`/admin/custom-commissions/${id}`),

  updateCustomCommission: async (
    id: string,
    data: {
      status?: string;
      adminNotes?: string | null;
      garmentSourcingStatus?: string | null;
      sourcingNotes?: string | null;
      supplierDetails?: string | null;
      estimatedGarmentCost?: number | null;
    }
  ) => apiClient.patch(`/admin/custom-commissions/${id}`, data),
};

