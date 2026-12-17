import { Product, Category } from '../data/products';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

/** Helper to map API products to frontend Product interface */
export function mapApiProductToFrontend(apiProd: any): Product {
  // Convert pricing from string (Decimal) to number
  const price = typeof apiProd.price === 'string' ? parseFloat(apiProd.price) : Number(apiProd.price || 0);
  const mrp = apiProd.comparePrice 
    ? (typeof apiProd.comparePrice === 'string' ? parseFloat(apiProd.comparePrice) : Number(apiProd.comparePrice))
    : undefined;

  // Map legacy difficulty only if present
  let difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | undefined = undefined;
  if (apiProd.difficulty) {
    const diff = apiProd.difficulty.toLowerCase();
    if (diff === 'beginner') difficulty = 'Beginner';
    else if (diff === 'intermediate') difficulty = 'Intermediate';
    else if (diff === 'advanced') difficulty = 'Advanced';
  }

  // Map badge capitalization
  let badge: Product['badge'] = undefined;
  if (apiProd.badge) {
    const b = apiProd.badge.toLowerCase();
    if (b === 'new') badge = 'New';
    else if (b === 'best_seller') badge = 'Best Seller';
    else if (b === 'limited') badge = 'Limited';
    else if (b === 'editors_choice') badge = "Editor's Choice";
    else if (b === 'trending') badge = 'Trending';
  }

  // Map stock status
  let stock: Product['stock'] = 'In Stock';
  if (apiProd.status === 'OUT_OF_STOCK' || apiProd.stockQuantity <= 0) {
    stock = 'Out of Stock';
  } else if (apiProd.stockQuantity <= (apiProd.lowStockThreshold || 5)) {
    stock = 'Low Stock';
  }

  // Map images from relational tables (images, media) and fallback fields (ogImageUrl, imageUrl, primaryImage)
  let images: string[] = [];
  if (Array.isArray(apiProd.images) && apiProd.images.length > 0) {
    const sorted = [...apiProd.images].sort((a: any, b: any) => {
      if (a.isPrimary) return -1;
      if (b.isPrimary) return 1;
      return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
    });
    images = sorted.map((img: any) => (typeof img === 'string' ? img : img.url)).filter(Boolean);
  }
  if (images.length === 0 && Array.isArray(apiProd.media) && apiProd.media.length > 0) {
    images = apiProd.media.map((m: any) => (typeof m === 'string' ? m : m.url)).filter(Boolean);
  }
  const fallbackUrl = apiProd.ogImageUrl || apiProd.imageUrl || apiProd.primaryImage || apiProd.image;
  if (images.length === 0 && fallbackUrl) {
    images = [fallbackUrl];
  } else if (images.length > 0 && fallbackUrl && !images.includes(fallbackUrl)) {
    images.unshift(fallbackUrl);
  }
  if (images.length === 0) {
    images = ['https://images.unsplash.com/photo-1584446927514-633215c0e0b3?q=80&w=800&auto=format&fit=crop'];
  }

  // Map reviews
  const reviews = Array.isArray(apiProd.reviews) ? apiProd.reviews.map((rev: any) => ({
    id: rev.id,
    author: `${rev.user?.firstName || 'Anonymous'} ${rev.user?.lastName || ''}`.trim(),
    avatar: rev.user?.avatarUrl || undefined,
    rating: rev.rating,
    text: rev.comment,
    date: new Date(rev.createdAt).toLocaleDateString(),
    verified: true
  })) : [];

  // Compute rating and reviewCount
  const reviewCount = apiProd.reviewCount !== undefined ? apiProd.reviewCount : reviews.length;
  let rating = 0;
  if (reviews.length > 0) {
    rating = reviews.reduce((sum: number, r: any) => sum + r.rating, 0) / reviews.length;
  } else if (apiProd.rating !== undefined) {
    rating = apiProd.rating;
  } else {
    rating = 4.8; // Default fallback rating if none
  }

  // Category and Product Category mappings
  const categoryName = apiProd.category?.name || 'Uncategorized';
  const department = apiProd.department || apiProd.category?.department || 'OTHER';
  const productType = apiProd.productType || apiProd.category?.productTypeHint || undefined;

  // Resolve explicit materials / what's included list (never invent embroidery bullets for clothing/art)
  let materialsIncluded: string[] = [];
  if (Array.isArray(apiProd.materialsIncluded) && apiProd.materialsIncluded.length > 0) {
    materialsIncluded = apiProd.materialsIncluded.filter((m: any) => typeof m === 'string' && m.trim().length > 0);
  } else if (typeof apiProd.whatsIncluded === 'string' && apiProd.whatsIncluded.trim()) {
    materialsIncluded = apiProd.whatsIncluded
      .split(/\r?\n|,/)
      .map((s: string) => s.trim().replace(/^[-•*]\s*/, ''))
      .filter((s: string) => s.length > 0);
  } else if (Array.isArray(apiProd.materials) && apiProd.materials.length > 0) {
    materialsIncluded = apiProd.materials.filter((m: any) => typeof m === 'string' && m.trim().length > 0);
  }

  const variants = Array.isArray(apiProd.variants)
    ? apiProd.variants
        .filter((v: any) => v.isActive !== false)
        .map((v: any) => ({
          id: v.id,
          name: v.name,
          value: v.value,
          options: v.options || null,
          sku: v.sku || null,
          priceAdjustment: Number(v.priceAdjustment || 0),
          stockQuantity: Number(v.stockQuantity || 0),
          isActive: v.isActive !== false,
        }))
    : [];

  return {
    id: apiProd.id,
    slug: apiProd.slug,
    name: apiProd.name,
    price,
    mrp,
    category: categoryName,
    categoryId: apiProd.category?.id || apiProd.categoryId,
    categorySlug: apiProd.category?.slug,
    categoryParentName: apiProd.category?.parent?.name,
    categoryParentSlug: apiProd.category?.parent?.slug,
    department,
    productType,
    productCategory: apiProd.category?.name,
    collection: apiProd.collection?.name ? (apiProd.collection.name as any) : undefined,
    difficulty,
    badge,
    images,
    description: apiProd.description || '',
    story: apiProd.shortDescription || '',
    sku: apiProd.sku || null,
    careInstructions: apiProd.careInstructions || null,
    attributes: apiProd.attributes && typeof apiProd.attributes === 'object' ? apiProd.attributes : {},
    variants,
    customizationConfig: apiProd.customizationConfig || null,
    materialsIncluded,
    estimatedTime: apiProd.estimatedTime || '',
    reviews,
    rating,
    reviewCount,
    stock,
    stockQuantity: Number(apiProd.stockQuantity ?? 0),
    isPersonalizable: Boolean(apiProd.isPersonalizable),
    isCustomizable: Boolean(apiProd.isCustomizable || apiProd.customizationConfig?.enabled),
    allowGiftWrap: apiProd.allowGiftWrap !== false,
    studioType: apiProd.studioType || undefined,
    hasHoop: Boolean(apiProd.hasHoop || apiProd.studioType === 'FINISHED_HOOP'),
    isHandmade: apiProd.isHandmade ?? true,
    isSustainable: apiProd.isSustainable || false,
    hasCouponOffer: apiProd.hasCouponOffer || false,
    couponDiscountPct: apiProd.couponDiscountPct || 0,
  };
}

export const productService = {
  /**
   * Get all products with filters
   */
  getProducts: async (filters: {
    category?: string;
    department?: string;
    productType?: string;
    collection?: string;
    tag?: string;
    sort?: string;
    search?: string;
    page?: number;
    limit?: number;
    status?: string;
  } = {}): Promise<{ products: Product[]; total: number }> => {
    const params = new URLSearchParams();
    if (filters.category) params.append('category', filters.category);
    if (filters.department) params.append('department', filters.department);
    if (filters.productType) params.append('productType', filters.productType);
    if (filters.collection) params.append('collection', filters.collection);
    if (filters.tag) params.append('tag', filters.tag);
    if (filters.sort) params.append('sort', filters.sort);
    if (filters.search) params.append('search', filters.search);
    if (filters.page) params.append('page', filters.page.toString());
    if (filters.limit) params.append('limit', filters.limit.toString());
    if (filters.status) params.append('status', filters.status);

    const response = await fetch(`${API_BASE_URL}/products?${params.toString()}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch products: ${response.statusText}`);
    }

    const result = await response.json();
    if (!result.success) {
      throw new Error(result.message || 'Failed to fetch products');
    }

    const { products, total } = result.data;
    return {
      products: products.map(mapApiProductToFrontend),
      total
    };
  },

  /**
   * Get a single product by slug (or ID fallback)
   */
  getProductBySlug: async (slug: string): Promise<Product> => {
    const response = await fetch(`${API_BASE_URL}/products/${encodeURIComponent(slug)}`);
    let result: any = null;
    try {
      result = await response.json();
    } catch {
      // Non-JSON response
    }

    if (!response.ok) {
      const error: any = new Error(
        result?.message || `Failed to fetch product details: ${response.statusText || response.status}`
      );
      error.status = response.status;
      throw error;
    }

    if (!result?.success || !result?.data?.product) {
      const error: any = new Error(result?.message || 'Product not found');
      error.status = 404;
      throw error;
    }

    return mapApiProductToFrontend(result.data.product);
  },

  /**
   * Get featured products
   */
  getFeaturedProducts: async (): Promise<Product[]> => {
    const response = await fetch(`${API_BASE_URL}/products/featured`);
    if (!response.ok) {
      throw new Error('Failed to fetch featured products');
    }

    const result = await response.json();
    return (result.data.products || []).map(mapApiProductToFrontend);
  },

  /**
   * Get new arrivals
   */
  getNewArrivals: async (): Promise<Product[]> => {
    const response = await fetch(`${API_BASE_URL}/products/new-arrivals`);
    if (!response.ok) {
      throw new Error('Failed to fetch new arrivals');
    }

    const result = await response.json();
    return (result.data.products || []).map(mapApiProductToFrontend);
  },

  /**
   * Get best sellers
   */
  getBestSellers: async (): Promise<Product[]> => {
    const response = await fetch(`${API_BASE_URL}/products/best-sellers`);
    if (!response.ok) {
      throw new Error('Failed to fetch best sellers');
    }

    const result = await response.json();
    return (result.data.products || []).map(mapApiProductToFrontend);
  },

  /**
   * Get categories
   */
  getCategories: async (): Promise<Category[]> => {
    const response = await fetch(`${API_BASE_URL}/categories`);
    if (!response.ok) {
      throw new Error('Failed to fetch categories');
    }

    const result = await response.json();
    return (result.data.categories || []).map((c: any) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description || null,
      image: c.image || '',
      department: c.department || 'OTHER',
      parentId: c.parentId || null,
      parent: c.parent || null,
      children: c.children || [],
      productTypeHint: c.productTypeHint || null,
      count: c._count?.products || 0,
      featured: c.isActive,
    }));
  }
};
