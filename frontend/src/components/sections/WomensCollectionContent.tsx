import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { SlidersHorizontal, X, ArrowRight, RefreshCw, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import { Category, Product } from '../../data/products';
import { productService } from '../../services/productService';
import { normalizeDepartmentKey } from '../../config/catalogTaxonomy';
import {
  useWishlist,
  useAddToWishlist,
  useRemoveFromWishlist,
  useAddToCart,
} from '../../hooks/useCommerce';
import { useCartStore } from '../../store/cartStore';
import ProductCard from '../ui/ProductCard';
import { Skeleton } from '../ui/Skeleton';
import { ScrollReveal } from '../ui/ScrollReveal';

type SortOption = 'newest' | 'price-asc' | 'price-desc';

const getVariantValuesByAxis = (product: Product, pattern: RegExp): string[] => {
  if (!Array.isArray(product.variants)) return [];
  const values: string[] = [];
  for (const v of product.variants) {
    if (v.isActive === false) continue;
    if (pattern.test(v.name || '') && v.value) {
      values.push(String(v.value).trim());
    }
    if (v.options && typeof v.options === 'object') {
      for (const [k, val] of Object.entries(v.options)) {
        if (pattern.test(k) && val) values.push(String(val).trim());
      }
    }
  }
  return values;
};

const getProductMaterials = (product: Product): string[] => {
  const out: string[] = [];
  const attrs = product.attributes || {};
  if (attrs.fabric) out.push(String(attrs.fabric).trim());
  if (attrs.material) out.push(String(attrs.material).trim());
  if (Array.isArray(product.materialsIncluded)) {
    for (const m of product.materialsIncluded) {
      if (typeof m === 'string' && m.trim()) out.push(m.trim());
    }
  }
  return out.filter(Boolean);
};

export const WomensCollectionContent: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategorySlug = (searchParams.get('category') || 'all').toLowerCase();

  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedMaterial, setSelectedMaterial] = useState<string>('');
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState<boolean>(false);

  const setCartOpen = useCartStore((state) => state.setCartOpen);
  const addToCartMutation = useAddToCart();
  const { data: wishlistItems } = useWishlist();
  const addToWishlist = useAddToWishlist();
  const removeFromWishlist = useRemoveFromWishlist();

  // Reuse authoritative React Query keys & services shared with Main Shop and Navbar
  const {
    data: allCategoriesData,
    isLoading: categoriesLoading,
  } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => productService.getCategories(),
    staleTime: 60 * 1000,
    refetchOnMount: 'always',
  });
  const allCategories: Category[] = allCategoriesData || [];

  const {
    data: productsRes,
    isLoading: productsLoading,
    isError: productsError,
    refetch: refetchProducts,
  } = useQuery({
    queryKey: ['products', 'department', 'WOMEN'],
    queryFn: () => productService.getProducts({ department: 'WOMEN', limit: 100 }),
    staleTime: 30 * 1000,
    refetchOnMount: 'always',
  });

  const womensProducts: Product[] = productsRes?.products || [];

  // Derive customer-facing Women's categories without repeating parent + all its children
  const allWomensCategories = useMemo<Category[]>(() => {
    return allCategories.filter((c: Category) => normalizeDepartmentKey(c.department) === 'WOMEN');
  }, [allCategories]);

  const browseCategories = useMemo<Category[]>(() => {
    const parentIdsWithChildren = new Set(
      allWomensCategories.filter((c: Category) => c.parentId).map((c: Category) => c.parentId as string)
    );
    // Display leaf shopping categories (e.g., Crochet Tops & Blouses, Crochet Dresses, ...)
    // and standalone parents that have no children.
    const leafCandidates = allWomensCategories.filter((c: Category) => !parentIdsWithChildren.has(c.id));

    // Do not promote empty 0-product categories as empty shopping destinations,
    // unless a user explicitly navigated to that category slug via URL.
    return leafCandidates.filter(
      (c: Category) => (c.count ?? 0) > 0 || c.slug.toLowerCase() === selectedCategorySlug
    );
  }, [allWomensCategories, selectedCategorySlug]);

  // Extract data-driven filter facets (only shown when real product data supports them)
  const filterOptions = useMemo(() => {
    const sizes = new Set<string>();
    const colors = new Set<string>();
    const materials = new Set<string>();
    let hasUnavailable = false;
    let minP = Infinity;
    let maxP = 0;

    for (const p of womensProducts) {
      getVariantValuesByAxis(p, /size/i).forEach((s) => sizes.add(s));
      getVariantValuesByAxis(p, /colou?r/i).forEach((c) => colors.add(c));
      if (p.attributes?.color) colors.add(String(p.attributes.color).trim());
      getProductMaterials(p).forEach((m) => materials.add(m));
      if (p.stock === 'Out of Stock' || (p.stockQuantity !== undefined && p.stockQuantity <= 0)) {
        hasUnavailable = true;
      }
      if (p.price < minP) minP = p.price;
      if (p.price > maxP) maxP = p.price;
    }

    return {
      sizes: Array.from(sizes),
      colors: Array.from(colors),
      materials: Array.from(materials),
      hasUnavailable,
      priceMin: minP === Infinity ? 0 : minP,
      priceMax: maxP,
      hasPriceSpread: minP !== Infinity && maxP > minP,
    };
  }, [womensProducts]);

  // Filter & Sort using real DB categories and attributes
  const filteredProducts = useMemo(() => {
    const matches = womensProducts.filter((p) => {
      if (selectedCategorySlug !== 'all') {
        const slugMatch = (p.categorySlug || '').toLowerCase() === selectedCategorySlug;
        const parentMatch = (p.categoryParentSlug || '').toLowerCase() === selectedCategorySlug;
        if (!slugMatch && !parentMatch) return false;
      }
      if (selectedSize) {
        const pSizes = getVariantValuesByAxis(p, /size/i).map((s) => s.toLowerCase());
        if (!pSizes.includes(selectedSize.toLowerCase())) return false;
      }
      if (selectedColor) {
        const pColors = [
          ...getVariantValuesByAxis(p, /colou?r/i),
          ...(p.attributes?.color ? [String(p.attributes.color)] : []),
        ].map((c) => c.toLowerCase());
        if (!pColors.includes(selectedColor.toLowerCase())) return false;
      }
      if (selectedMaterial) {
        const pMats = getProductMaterials(p).map((m) => m.toLowerCase());
        if (!pMats.includes(selectedMaterial.toLowerCase())) return false;
      }
      if (inStockOnly) {
        if (p.stock === 'Out of Stock' || (p.stockQuantity !== undefined && p.stockQuantity <= 0)) {
          return false;
        }
      }
      if (maxPrice !== null && p.price > maxPrice) return false;
      return true;
    });

    return [...matches].sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      return b.id.localeCompare(a.id);
    });
  }, [
    womensProducts,
    selectedCategorySlug,
    selectedSize,
    selectedColor,
    selectedMaterial,
    inStockOnly,
    maxPrice,
    sortBy,
  ]);

  const activeCategoryObj = useMemo(() => {
    if (selectedCategorySlug === 'all') return null;
    return allWomensCategories.find((c) => c.slug.toLowerCase() === selectedCategorySlug) || null;
  }, [allWomensCategories, selectedCategorySlug]);

  const hasActiveFilters = Boolean(
    selectedCategorySlug !== 'all' ||
      selectedSize ||
      selectedColor ||
      selectedMaterial ||
      inStockOnly ||
      maxPrice !== null
  );

  const selectCategory = (slug: string, shouldScroll = false) => {
    const next = new URLSearchParams(searchParams);
    if (!slug || slug === 'all') {
      next.delete('category');
    } else {
      next.set('category', slug);
    }
    setSearchParams(next, { replace: false });
    if (shouldScroll) {
      const el = document.getElementById('the-collection');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const clearAllFilters = () => {
    setSelectedSize('');
    setSelectedColor('');
    setSelectedMaterial('');
    setInStockOnly(false);
    setMaxPrice(null);
    setSortBy('newest');
    selectCategory('all');
  };

  const isWishlisted = (productId: string) =>
    Boolean(wishlistItems?.some((item: any) => item.productId === productId));

  const handleToggleWishlist = (productId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isWishlisted(productId)) {
      removeFromWishlist.mutate(productId);
    } else {
      addToWishlist.mutate(productId);
    }
  };

  const handleQuickAdd = async (product: Product, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (Array.isArray(product.variants) && product.variants.length > 0) {
      navigate(`/shop/${product.slug || product.id}`);
      return;
    }
    try {
      await addToCartMutation.mutateAsync({ productId: product.id, quantity: 1 });
      setCartOpen(true);
    } catch (err: any) {
      toast.error(err?.message || 'Please select options on the product page.');
    }
  };

  const activeFilterCount =
    (selectedCategorySlug !== 'all' ? 1 : 0) +
    (selectedSize ? 1 : 0) +
    (selectedColor ? 1 : 0) +
    (selectedMaterial ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (maxPrice !== null ? 1 : 0);

  return (
    <>
      {/* ─────────────────────────────────────────────────────────────────────
          SECTION 2: SHORT INTRODUCTORY TEXT
         ───────────────────────────────────────────────────────────────────── */}
      <section className="pt-14 pb-8 md:pt-20 md:pb-10 px-4 sm:px-6 md:px-14 bg-[#f5f0eb] text-center">
        <div className="max-w-2xl mx-auto">
          <ScrollReveal direction="up">
            <span className="font-sans text-[10px] tracking-[0.32em] uppercase text-[#8b6f5c] font-semibold block mb-2.5">
              The Women&apos;s Collection
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-light text-[#2d2520] tracking-tight leading-tight">
              Made by hand. Made to be cherished.
            </h2>
            <p className="font-sans text-xs sm:text-sm text-[#6b5a4e] mt-3 max-w-xl mx-auto leading-relaxed">
              Explore thoughtfully handcrafted crochet pieces, where every stitch brings texture, character and individuality.
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────────────
          SECTION 3: EXPLORE BY CATEGORY (Rectangular Dynamic Category Cards)
         ───────────────────────────────────────────────────────────────────── */}
      <section
        id="explore-collection"
        className="pt-6 pb-14 md:pt-8 md:pb-20 px-4 sm:px-6 md:px-14 bg-[#f5f0eb]"
      >
        <div className="max-w-7xl mx-auto">
          <div className="flex items-end justify-between gap-4 mb-6 md:mb-8 pb-3 border-b border-[#2d2520]/10">
            <h3 className="font-serif text-xl sm:text-2xl md:text-3xl font-light text-[#2d2520]">
              Explore by category
            </h3>
            <button
              type="button"
              onClick={() => selectCategory('all', true)}
              className="inline-flex items-center gap-1.5 font-sans text-[10px] sm:text-xs tracking-[0.2em] uppercase text-[#8b6f5c] hover:text-[#2d2520] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>View All Products</span>
              <ArrowRight size={13} />
            </button>
          </div>

          {categoriesLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-28 sm:h-32 w-full" />
              ))}
            </div>
          ) : browseCategories.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
              {browseCategories.map((cat) => {
                const isSelected = selectedCategorySlug === cat.slug.toLowerCase();
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => selectCategory(isSelected ? 'all' : cat.slug, true)}
                    className={`group relative text-left overflow-hidden border transition-all duration-300 cursor-pointer min-h-[112px] sm:min-h-[136px] flex flex-col justify-between p-4 sm:p-6 ${
                      isSelected
                        ? 'bg-[#2d2520] border-[#2d2520] text-[#f5f0eb]'
                        : 'bg-[#ede6de] border-[#ddd2c6] hover:border-[#8b6f5c] text-[#2d2520]'
                    }`}
                  >
                    {cat.image && (
                      <>
                        <img
                          src={cat.image}
                          alt=""
                          loading="lazy"
                          aria-hidden="true"
                          className="absolute inset-0 w-full h-full object-cover object-center opacity-20 group-hover:opacity-30 group-hover:scale-105 transition-all duration-700"
                        />
                        <div
                          className={`absolute inset-0 ${
                            isSelected ? 'bg-[#2d2520]/80' : 'bg-[#f5f0eb]/75 group-hover:bg-[#ede6de]/65'
                          } transition-colors duration-300`}
                        />
                      </>
                    )}

                    <div className="relative z-10 flex items-start justify-between gap-2">
                      <h4 className="font-serif text-lg sm:text-xl md:text-2xl font-normal leading-snug">
                        {cat.name}
                      </h4>
                      {isSelected && (
                        <span className="font-sans text-[8px] tracking-[0.18em] uppercase bg-[#f5f0eb] text-[#2d2520] px-1.5 py-0.5 shrink-0">
                          Active
                        </span>
                      )}
                    </div>

                    <div className="relative z-10 flex items-center justify-between pt-3">
                      <span
                        className={`inline-flex items-center gap-1.5 font-sans text-[10px] tracking-[0.16em] uppercase transition-transform duration-300 group-hover:translate-x-0.5 ${
                          isSelected ? 'text-[#e3dad1]' : 'text-[#8b6f5c]'
                        }`}
                      >
                        Explore collection
                        <ArrowRight size={11} />
                      </span>
                      <span
                        className={`font-sans text-[10px] hidden sm:inline ${
                          isSelected ? 'text-[#c8b5aa]' : 'text-[#8b6f5c]/80'
                        }`}
                      >
                        {cat.count ?? 0}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="bg-white border border-[#e3dad1] py-10 px-6 text-center max-w-2xl mx-auto">
              <p className="font-serif text-xl text-[#2d2520] font-light mb-2">
                New handmade crochet pieces are arriving soon.
              </p>
              <p className="font-sans text-xs sm:text-sm text-[#6b5a4e] mb-5">
                No published Women&apos;s products are live in the catalogue yet. Explore our other handcrafted collections in the meantime.
              </p>
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 font-sans text-xs tracking-[0.2em] uppercase text-[#2d2520] border-b border-[#2d2520] pb-0.5 hover:text-[#8b6f5c] hover:border-[#8b6f5c] transition-colors no-underline"
              >
                <span>Browse All Products</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────────────
          SECTION 2: THE COLLECTION (Live Filtered Products Grid)
         ───────────────────────────────────────────────────────────────────── */}
      <section
        id="the-collection"
        className="py-12 md:py-20 px-4 sm:px-6 md:px-14 bg-[#ede6de]/60 border-t border-[#e3dad1]"
      >
        <div className="max-w-7xl mx-auto">
          {/* Header & Controls */}
          <div className="flex flex-col md:flex-row md:items-end justify-between pb-5 mb-8 border-b border-[#2d2520]/15 gap-4">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-light text-[#2d2520]">
                {activeCategoryObj ? activeCategoryObj.name : 'The Collection'}
              </h2>
              <p className="font-sans text-[11px] tracking-[0.2em] uppercase text-[#8b6f5c] font-medium mt-1">
                {productsLoading
                  ? 'Loading pieces...'
                  : `${filteredProducts.length} ${filteredProducts.length === 1 ? 'piece' : 'pieces'}`}
              </p>
            </div>

            {/* Desktop Controls */}
            <div className="hidden md:flex flex-wrap items-center gap-4">
              {browseCategories.length > 0 && (
                <div className="flex flex-wrap items-center gap-3 mr-2">
                  <button
                    type="button"
                    onClick={() => selectCategory('all')}
                    className={`font-sans text-xs tracking-[0.14em] uppercase pb-0.5 transition-colors cursor-pointer ${
                      selectedCategorySlug === 'all'
                        ? 'text-[#2d2520] font-semibold border-b border-[#2d2520]'
                        : 'text-[#8b6f5c] hover:text-[#2d2520]'
                    }`}
                  >
                    All Women&apos;s
                  </button>
                  {browseCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => selectCategory(cat.slug)}
                      className={`font-sans text-xs tracking-[0.14em] uppercase pb-0.5 transition-colors cursor-pointer ${
                        selectedCategorySlug === cat.slug.toLowerCase()
                          ? 'text-[#2d2520] font-semibold border-b border-[#2d2520]'
                          : 'text-[#8b6f5c] hover:text-[#2d2520]'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              )}

              {filterOptions.sizes.length > 0 && (
                <select
                  value={selectedSize}
                  onChange={(e) => setSelectedSize(e.target.value)}
                  aria-label="Filter by size"
                  className="bg-white border border-[#d8cdc2] font-sans text-xs text-[#2d2520] px-3 py-1.5 focus:outline-none focus:border-[#8b6f5c] cursor-pointer"
                >
                  <option value="">All Sizes</option>
                  {filterOptions.sizes.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              )}

              {filterOptions.colors.length > 0 && (
                <select
                  value={selectedColor}
                  onChange={(e) => setSelectedColor(e.target.value)}
                  aria-label="Filter by colour"
                  className="bg-white border border-[#d8cdc2] font-sans text-xs text-[#2d2520] px-3 py-1.5 focus:outline-none focus:border-[#8b6f5c] cursor-pointer"
                >
                  <option value="">All Colours</option>
                  {filterOptions.colors.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              )}

              {filterOptions.materials.length > 0 && (
                <select
                  value={selectedMaterial}
                  onChange={(e) => setSelectedMaterial(e.target.value)}
                  aria-label="Filter by material"
                  className="bg-white border border-[#d8cdc2] font-sans text-xs text-[#2d2520] px-3 py-1.5 focus:outline-none focus:border-[#8b6f5c] cursor-pointer"
                >
                  <option value="">All Materials</option>
                  {filterOptions.materials.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              )}

              {filterOptions.hasUnavailable && (
                <label className="inline-flex items-center gap-1.5 font-sans text-xs text-[#2d2520] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                    className="accent-[#2d2520]"
                  />
                  In Stock
                </label>
              )}

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort products"
                className="bg-white border border-[#d8cdc2] font-sans text-xs text-[#2d2520] font-medium uppercase tracking-wider px-3 py-1.5 focus:outline-none focus:border-[#8b6f5c] cursor-pointer"
              >
                <option value="newest">Newest</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex items-center gap-1 font-sans text-[11px] uppercase tracking-wider text-[#8b6f5c] hover:text-[#2d2520] cursor-pointer"
                >
                  <RotateCcw size={12} /> Clear
                </button>
              )}
            </div>

            {/* Mobile Filter / Sort Trigger */}
            <div className="flex md:hidden items-center justify-between gap-3">
              {selectedCategorySlug !== 'all' ? (
                <button
                  type="button"
                  onClick={() => selectCategory('all')}
                  className="font-sans text-[11px] uppercase tracking-wider text-[#8b6f5c] underline underline-offset-4 cursor-pointer"
                >
                  All Women&apos;s
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setIsFilterOpen(true)}
                className="inline-flex items-center gap-2 font-sans text-xs tracking-[0.18em] uppercase text-[#2d2520] font-medium border border-[#2d2520]/30 bg-white px-4 py-2 cursor-pointer"
              >
                <SlidersHorizontal size={14} />
                <span>
                  Filter / Sort{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                </span>
              </button>
            </div>
          </div>

          {/* Product Grid States */}
          {productsLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 md:gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="aspect-[4/5] w-full" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/3" />
                </div>
              ))}
            </div>
          ) : productsError ? (
            <div className="bg-white border border-[#e3dad1] py-14 px-6 text-center max-w-lg mx-auto">
              <p className="font-serif text-2xl text-[#2d2520] font-light mb-2">
                Unable to Load Collection
              </p>
              <p className="font-sans text-xs sm:text-sm text-[#6b5a4e] mb-6">
                We encountered a connection issue while fetching the latest Women&apos;s pieces.
              </p>
              <button
                type="button"
                onClick={() => refetchProducts()}
                className="inline-flex items-center gap-2 bg-[#2d2520] text-[#f5f0eb] px-6 py-2.5 font-sans text-xs tracking-[0.18em] uppercase hover:bg-[#8b6f5c] transition-colors cursor-pointer"
              >
                <RefreshCw size={13} /> Retry
              </button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-white border border-[#e3dad1] py-14 px-6 text-center max-w-lg mx-auto">
              <p className="font-serif text-2xl text-[#2d2520] font-light mb-2">
                {womensProducts.length === 0
                  ? 'Women’s Crochet Collection Coming Soon'
                  : 'No Pieces Match Your Filters'}
              </p>
              <p className="font-sans text-xs sm:text-sm text-[#6b5a4e] mb-6 leading-relaxed">
                {womensProducts.length === 0
                  ? 'Our artisans are preparing the first handcrafted crochet garments. Check back soon or explore the full studio catalogue.'
                  : 'Try clearing one or more filters to browse all available Women’s pieces.'}
              </p>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex items-center gap-2 bg-[#2d2520] text-[#f5f0eb] px-6 py-2.5 font-sans text-xs tracking-[0.18em] uppercase hover:bg-[#8b6f5c] transition-colors cursor-pointer"
                >
                  Clear Filters
                </button>
              ) : (
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 bg-[#2d2520] text-[#f5f0eb] px-6 py-2.5 font-sans text-xs tracking-[0.18em] uppercase hover:bg-[#8b6f5c] transition-colors no-underline"
                >
                  <span>Visit Main Shop</span>
                  <ArrowRight size={13} />
                </Link>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 md:gap-6">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isWishlisted={isWishlisted(product.id)}
                  onToggleWishlist={(e) => handleToggleWishlist(product.id, e)}
                  onAddToCart={(e) => handleQuickAdd(product, e)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Mobile FILTER / SORT Drawer */}
      {isFilterOpen && (
        <div className="fixed inset-0 z-50 flex justify-end md:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setIsFilterOpen(false)}
          />
          <div className="relative w-full max-w-xs bg-[#f5f0eb] h-full shadow-2xl z-10 flex flex-col justify-between">
            <div className="p-6 overflow-y-auto flex-1 space-y-7">
              <div className="flex items-center justify-between pb-4 border-b border-[#d8cdc2]">
                <h3 className="font-serif text-xl font-light text-[#2d2520]">Filter &amp; Sort</h3>
                <button
                  type="button"
                  onClick={() => setIsFilterOpen(false)}
                  aria-label="Close filters"
                  className="text-[#6b5a4e] hover:text-[#2d2520] p-1 cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Sort */}
              <div>
                <h4 className="font-sans text-[10px] tracking-[0.22em] uppercase text-[#8b6f5c] font-semibold mb-3">
                  Sort By
                </h4>
                <div className="flex flex-col gap-2">
                  {[
                    { label: 'Newest', value: 'newest' },
                    { label: 'Price: Low to High', value: 'price-asc' },
                    { label: 'Price: High to Low', value: 'price-desc' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSortBy(opt.value as SortOption)}
                      className={`text-left font-sans text-xs tracking-wider uppercase py-1 cursor-pointer ${
                        sortBy === opt.value ? 'text-[#2d2520] font-bold' : 'text-[#6b5a4e]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Category */}
              {browseCategories.length > 0 && (
                <div>
                  <h4 className="font-sans text-[10px] tracking-[0.22em] uppercase text-[#8b6f5c] font-semibold mb-3">
                    Category
                  </h4>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => selectCategory('all')}
                      className={`text-left font-sans text-xs tracking-wider uppercase py-1 cursor-pointer ${
                        selectedCategorySlug === 'all' ? 'text-[#2d2520] font-bold' : 'text-[#6b5a4e]'
                      }`}
                    >
                      All Women&apos;s Products
                    </button>
                    {browseCategories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => selectCategory(cat.slug)}
                        className={`text-left font-sans text-xs tracking-wider uppercase py-1 cursor-pointer ${
                          selectedCategorySlug === cat.slug.toLowerCase()
                            ? 'text-[#2d2520] font-bold'
                            : 'text-[#6b5a4e]'
                        }`}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Size */}
              {filterOptions.sizes.length > 0 && (
                <div>
                  <h4 className="font-sans text-[10px] tracking-[0.22em] uppercase text-[#8b6f5c] font-semibold mb-3">
                    Size
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {filterOptions.sizes.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSelectedSize(selectedSize === s ? '' : s)}
                        className={`px-3 py-1.5 border text-xs font-sans cursor-pointer ${
                          selectedSize === s
                            ? 'bg-[#2d2520] text-white border-[#2d2520]'
                            : 'bg-white text-[#2d2520] border-[#d8cdc2]'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Colour */}
              {filterOptions.colors.length > 0 && (
                <div>
                  <h4 className="font-sans text-[10px] tracking-[0.22em] uppercase text-[#8b6f5c] font-semibold mb-3">
                    Colour
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {filterOptions.colors.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setSelectedColor(selectedColor === c ? '' : c)}
                        className={`px-3 py-1.5 border text-xs font-sans cursor-pointer ${
                          selectedColor === c
                            ? 'bg-[#2d2520] text-white border-[#2d2520]'
                            : 'bg-white text-[#2d2520] border-[#d8cdc2]'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Material */}
              {filterOptions.materials.length > 0 && (
                <div>
                  <h4 className="font-sans text-[10px] tracking-[0.22em] uppercase text-[#8b6f5c] font-semibold mb-3">
                    Material
                  </h4>
                  <div className="flex flex-col gap-2">
                    {filterOptions.materials.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setSelectedMaterial(selectedMaterial === m ? '' : m)}
                        className={`text-left font-sans text-xs py-1 cursor-pointer ${
                          selectedMaterial === m ? 'text-[#2d2520] font-bold' : 'text-[#6b5a4e]'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Price Range */}
              {filterOptions.hasPriceSpread && (
                <div>
                  <h4 className="font-sans text-[10px] tracking-[0.22em] uppercase text-[#8b6f5c] font-semibold mb-3">
                    Max Price: ₹{(maxPrice ?? filterOptions.priceMax).toLocaleString('en-IN')}
                  </h4>
                  <input
                    type="range"
                    min={filterOptions.priceMin}
                    max={filterOptions.priceMax}
                    value={maxPrice ?? filterOptions.priceMax}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    className="w-full accent-[#2d2520]"
                  />
                </div>
              )}

              {/* Availability */}
              {filterOptions.hasUnavailable && (
                <label className="flex items-center gap-2 font-sans text-xs text-[#2d2520] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                    className="accent-[#2d2520]"
                  />
                  In Stock Only
                </label>
              )}
            </div>

            <div className="p-5 border-t border-[#d8cdc2] bg-white flex gap-3">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="px-4 py-3 border border-[#d8cdc2] font-sans text-xs tracking-[0.16em] uppercase text-[#2d2520] cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsFilterOpen(false)}
                className="flex-1 bg-[#2d2520] text-white font-sans text-xs tracking-[0.2em] uppercase py-3 font-semibold hover:bg-[#8b6f5c] transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default WomensCollectionContent;
