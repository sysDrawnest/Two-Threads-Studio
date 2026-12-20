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
  const { data: allCategoriesData, isLoading: categoriesLoading } = useQuery<Category[]>({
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

  // Derive active Women's leaf categories from DB (avoid redundant parent + children buttons)
  const allWomensCategories = useMemo<Category[]>(() => {
    return allCategories.filter((c: Category) => normalizeDepartmentKey(c.department) === 'WOMEN');
  }, [allCategories]);

  const browseCategories = useMemo<Category[]>(() => {
    const parentIdsWithChildren = new Set(
      allWomensCategories
        .filter((c: Category) => c.parentId)
        .map((c: Category) => c.parentId as string)
    );
    const leafCandidates = allWomensCategories.filter(
      (c: Category) => !parentIdsWithChildren.has(c.id)
    );
    return leafCandidates.filter(
      (c: Category) => (c.count ?? 0) > 0 || c.slug.toLowerCase() === selectedCategorySlug
    );
  }, [allWomensCategories, selectedCategorySlug]);

  // Derive data-driven filter options from actual Women's products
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

  // Filter & Sort using real DB category relationships and attributes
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

  const hasExtraFilterOptions = Boolean(
    filterOptions.sizes.length > 0 ||
      filterOptions.colors.length > 0 ||
      filterOptions.materials.length > 0 ||
      filterOptions.hasPriceSpread ||
      filterOptions.hasUnavailable
  );

  const activeExtraFilterCount =
    (selectedSize ? 1 : 0) +
    (selectedColor ? 1 : 0) +
    (selectedMaterial ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (maxPrice !== null ? 1 : 0);

  const hasActiveFilters = selectedCategorySlug !== 'all' || activeExtraFilterCount > 0;

  const selectCategory = (slug: string) => {
    const next = new URLSearchParams(searchParams);
    if (!slug || slug === 'all') {
      next.delete('category');
    } else {
      next.set('category', slug);
    }
    setSearchParams(next, { replace: false });
  };

  const resetFilters = () => {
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

  return (
    <section
      id="explore-collection"
      className="bg-[#f5f0eb] text-[#2d2520] pt-12 sm:pt-16 pb-20 sm:pb-24 px-4 sm:px-6 md:px-14"
    >
      <div className="max-w-7xl mx-auto">
        {/* 2. Short Introductory Text */}
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
          <h2 className="font-serif text-3xl sm:text-4xl font-light text-[#2d2520] tracking-tight">
            A World of Handmade Details
          </h2>
          <p className="font-sans text-xs sm:text-sm text-[#6b5a4e] mt-3 leading-relaxed">
            Explore thoughtfully crafted crochet clothing and accessories, made with care and an appreciation for the art of handmade work.
          </p>
        </div>

        {/* 3. Horizontal Category Selector (Best Sellers-style buttons, single scrollable row on mobile) */}
        <div className="mb-8 sm:mb-10">
          {categoriesLoading ? (
            <div className="flex justify-start md:justify-center gap-2 overflow-hidden">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-9 w-28 shrink-0" />
              ))}
            </div>
          ) : (
            <div
              className="flex items-center gap-2 overflow-x-auto whitespace-nowrap pb-2 md:justify-center scrollbar-none"
              role="tablist"
              aria-label="Women's product categories"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategorySlug === 'all'}
                onClick={() => selectCategory('all')}
                className={`shrink-0 font-sans text-[10px] sm:text-xs tracking-wider uppercase px-4 py-2 border transition-all duration-200 cursor-pointer ${
                  selectedCategorySlug === 'all'
                    ? 'bg-[#2d2520] text-[#f5f0eb] border-[#2d2520] font-semibold'
                    : 'bg-transparent text-[#6b5a4e] border-[#d8cdc2] hover:border-[#8b6f5c] hover:text-[#2d2520]'
                }`}
              >
                All Women&apos;s Products
              </button>

              {browseCategories.map((cat: Category) => {
                const isSelected = selectedCategorySlug === cat.slug.toLowerCase();
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => selectCategory(cat.slug)}
                    className={`shrink-0 font-sans text-[10px] sm:text-xs tracking-wider uppercase px-4 py-2 border transition-all duration-200 cursor-pointer ${
                      isSelected
                        ? 'bg-[#2d2520] text-[#f5f0eb] border-[#2d2520] font-semibold'
                        : 'bg-transparent text-[#6b5a4e] border-[#d8cdc2] hover:border-[#8b6f5c] hover:text-[#2d2520]'
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Compact Toolbar: Piece Count + Filter + Sort */}
        <div className="flex items-center justify-between gap-3 pb-4 mb-6 border-b border-[#d8cdc2]">
          <span className="font-sans text-[11px] tracking-[0.18em] uppercase text-[#8b6f5c] font-medium">
            {productsLoading
              ? 'Loading...'
              : `${filteredProducts.length} ${filteredProducts.length === 1 ? 'Product' : 'Products'}`}
          </span>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="hidden sm:inline-flex items-center gap-1 font-sans text-[11px] tracking-wider uppercase text-[#8b6f5c] hover:text-[#2d2520] cursor-pointer"
              >
                <RotateCcw size={12} /> Reset
              </button>
            )}

            {hasExtraFilterOptions && (
              <button
                type="button"
                onClick={() => setIsFilterOpen(true)}
                className="inline-flex items-center gap-1.5 font-sans text-[10px] sm:text-xs tracking-[0.16em] uppercase text-[#2d2520] border border-[#d8cdc2] bg-white px-3.5 py-2 hover:border-[#8b6f5c] transition-colors cursor-pointer"
              >
                <SlidersHorizontal size={13} />
                <span>Filter{activeExtraFilterCount > 0 ? ` (${activeExtraFilterCount})` : ''}</span>
              </button>
            )}

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort products"
              className="bg-white border border-[#d8cdc2] font-sans text-[10px] sm:text-xs text-[#2d2520] uppercase tracking-wider px-3 py-2 focus:outline-none focus:border-[#8b6f5c] cursor-pointer"
            >
              <option value="newest">Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* 4. Product Listing Grid */}
        {productsLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 md:gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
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
              Unable to Load Products
            </p>
            <p className="font-sans text-xs sm:text-sm text-[#6b5a4e] mb-6">
              We encountered a connection issue while loading the Women&apos;s catalogue.
            </p>
            <button
              type="button"
              onClick={() => refetchProducts()}
              className="inline-flex items-center gap-2 bg-[#2d2520] text-[#f5f0eb] px-6 py-2.5 font-sans text-xs tracking-[0.18em] uppercase hover:bg-[#5a3d2b] transition-colors cursor-pointer"
            >
              <RefreshCw size={13} /> Retry
            </button>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white border border-[#e3dad1] py-14 px-6 text-center max-w-lg mx-auto">
            <p className="font-serif text-2xl text-[#2d2520] font-light mb-2">
              {womensProducts.length === 0
                ? 'No Women’s Products Yet'
                : 'No Matching Products'}
            </p>
            <p className="font-sans text-xs sm:text-sm text-[#6b5a4e] mb-6 leading-relaxed">
              {womensProducts.length === 0
                ? 'Handmade crochet clothing and accessories will appear here once published.'
                : 'Try adjusting your category or filters to see more products.'}
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-2 bg-[#2d2520] text-[#f5f0eb] px-6 py-2.5 font-sans text-xs tracking-[0.18em] uppercase hover:bg-[#5a3d2b] transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            ) : (
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 bg-[#2d2520] text-[#f5f0eb] px-6 py-2.5 font-sans text-xs tracking-[0.18em] uppercase hover:bg-[#5a3d2b] transition-colors no-underline"
              >
                <span>Browse Main Shop</span>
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

      {/* Filter Drawer (Desktop & Mobile) */}
      {isFilterOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setIsFilterOpen(false)}
          />
          <div className="relative w-full max-w-xs bg-[#f5f0eb] h-full shadow-2xl z-10 flex flex-col justify-between">
            <div className="p-6 overflow-y-auto flex-1 space-y-7">
              <div className="flex items-center justify-between pb-4 border-b border-[#d8cdc2]">
                <h3 className="font-serif text-xl font-light text-[#2d2520]">Filters</h3>
                <button
                  type="button"
                  onClick={() => setIsFilterOpen(false)}
                  aria-label="Close filters"
                  className="text-[#6b5a4e] hover:text-[#2d2520] p-1 cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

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
                            ? 'bg-[#2d2520] text-[#f5f0eb] border-[#2d2520]'
                            : 'bg-white text-[#2d2520] border-[#d8cdc2] hover:border-[#8b6f5c]'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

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
                            ? 'bg-[#2d2520] text-[#f5f0eb] border-[#2d2520]'
                            : 'bg-white text-[#2d2520] border-[#d8cdc2] hover:border-[#8b6f5c]'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              )}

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
                  onClick={resetFilters}
                  className="px-4 py-3 border border-[#d8cdc2] font-sans text-xs tracking-[0.16em] uppercase text-[#2d2520] cursor-pointer"
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsFilterOpen(false)}
                className="flex-1 bg-[#2d2520] text-[#f5f0eb] font-sans text-xs tracking-[0.2em] uppercase py-3 font-semibold hover:bg-[#5a3d2b] transition-colors cursor-pointer"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default WomensCollectionContent;
