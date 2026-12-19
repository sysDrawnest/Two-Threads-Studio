import React, { useState, useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import PageContainer from '../components/layout/PageContainer';
import { Category, Product } from '../data/products';
import { productService } from '../services/productService';
import { CATALOG_DEPARTMENTS, DEPARTMENT_LABEL_MAP, normalizeDepartmentKey } from '../config/catalogTaxonomy';
import { useAddToCart } from '../hooks/useCommerce';
import { ScrollReveal } from '../components/ui/ScrollReveal';
import { ChevronDown, SlidersHorizontal, X, RotateCcw, ShoppingBag, Check } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Shop() {
  const location = useLocation();
  const navigate = useNavigate();

  const [activeDepartment, setActiveDepartment] = useState<string>('ALL');
  const [activeCategorySlug, setActiveCategorySlug] = useState<string>('ALL');
  const [collectionFilter, setCollectionFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'newest' | 'price-asc' | 'price-desc'>('newest');
  const [activeDropdown, setActiveDropdown] = useState<'department' | 'collection' | 'sort' | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [addedProductId, setAddedProductId] = useState<string | null>(null);

  const addToCartMutation = useAddToCart();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveDropdown(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Fetch live active categories from backend
  const { data: liveCategoriesData } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => productService.getCategories(),
    staleTime: 60 * 1000,
    refetchOnMount: 'always',
  });
  const liveCategories: Category[] = liveCategoriesData || [];

  // Sync URL query parameters cleanly
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const deptParam = params.get('department');
    const catParam = params.get('category');
    const colParam = params.get('collection');

    setActiveDepartment(deptParam ? normalizeDepartmentKey(deptParam) : 'ALL');
    setActiveCategorySlug(catParam ? catParam.toLowerCase() : 'ALL');

    if (colParam) {
      const slug = colParam.toLowerCase();
      if (slug === 'botanical') setCollectionFilter('Botanical');
      else if (slug === 'cottage' || slug === 'shadow-and-thread' || slug === 'heritage') setCollectionFilter('Cottage');
      else if (slug === 'linen' || slug === 'modern-minimal') setCollectionFilter('Linen');
      else if (slug === 'seasonal' || slug === 'seasonal-editions') setCollectionFilter('Seasonal');
      else setCollectionFilter(colParam);
    } else {
      setCollectionFilter('All');
    }
  }, [location.search]);

  // Fetch live active products from backend (invalidate via ['products'])
  const { data: productsRes, isLoading: loading } = useQuery({
    queryKey: ['products', 'shop-catalog'],
    queryFn: () => productService.getProducts({ limit: 100 }),
    staleTime: 30 * 1000,
    refetchOnMount: 'always',
  });

  const products: Product[] = productsRes?.products || [];

  // Category tabs filtered by selected Department (only non-empty categories unless currently active)
  const visibleCategoryTabs = useMemo(() => {
    const populated = liveCategories.filter(
      (c: Category) => (c.count ?? 0) > 0 || c.slug.toLowerCase() === activeCategorySlug
    );
    if (activeDepartment === 'ALL') return populated;
    return populated.filter(
      (c: Category) => normalizeDepartmentKey(c.department) === normalizeDepartmentKey(activeDepartment)
    );
  }, [liveCategories, activeDepartment, activeCategorySlug]);

  const handleQuickAdd = async (product: Product, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // If product has selectable variants or required customisations, open ProductDetail directly
    if (product.variants && product.variants.length > 0) {
      navigate(`/shop/${product.slug || product.id}`);
      return;
    }

    try {
      await addToCartMutation.mutateAsync({
        productId: product.id,
        quantity: 1,
      });

      setAddedProductId(product.id);
      setTimeout(() => setAddedProductId(null), 2000);
    } catch (err: any) {
      toast.error(err.message || 'Please select options on the product page.');
    }
  };

  const resetFilters = () => {
    setActiveDepartment('ALL');
    setActiveCategorySlug('ALL');
    setCollectionFilter('All');
    setSortBy('newest');
    navigate('/shop', { replace: true });
  };

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      if (activeDepartment !== 'ALL') {
        const effDept = normalizeDepartmentKey(product.department);
        if (effDept !== normalizeDepartmentKey(activeDepartment)) return false;
      }

      if (activeCategorySlug !== 'ALL') {
        const slugMatch = (product.categorySlug || '').toLowerCase() === activeCategorySlug;
        const parentMatch = (product.categoryParentSlug || '').toLowerCase() === activeCategorySlug;
        const nameMatch = (product.category || '').toLowerCase().replace(/[^a-z0-9]+/g, '-') === activeCategorySlug;
        const partialMatch = (product.category || '').toLowerCase().includes(activeCategorySlug);
        if (!slugMatch && !parentMatch && !nameMatch && !partialMatch) return false;
      }

      if (collectionFilter !== 'All') {
        if ((product.collection || '').toLowerCase() !== collectionFilter.toLowerCase()) return false;
      }

      return true;
    });
  }, [products, activeDepartment, activeCategorySlug, collectionFilter]);

  const sortedProducts = useMemo(() => {
    return [...filteredProducts].sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      return b.id.localeCompare(a.id);
    });
  }, [filteredProducts, sortBy]);

  const availableCollections = useMemo(() => {
    const cols = new Set<string>();
    products.forEach((p) => {
      if (p.collection) cols.add(p.collection);
    });
    return ['All', ...Array.from(cols)];
  }, [products]);

  const getSortLabel = () => {
    if (sortBy === 'price-asc') return 'Price: Low to High';
    if (sortBy === 'price-desc') return 'Price: High to Low';
    return 'Newest';
  };

  const activeCategoryObj = liveCategories.find((c) => c.slug === activeCategorySlug);

  return (
    <PageContainer>
      <div className="bg-[#FAF9F7] min-h-screen text-[#1C1C1B] pb-12 md:pb-24">
        {/* Minimalist Editorial Header */}
        <section className="px-4 sm:px-6 md:px-12 lg:px-16 pt-8 sm:pt-12 md:pt-16 pb-8 sm:pb-10 md:pb-12 max-w-[1400px] mx-auto w-full text-center">
          <p className="font-sans text-[10px] sm:text-xs tracking-[0.3em] text-[#8b6f5c] uppercase font-medium mb-3">
            {activeDepartment !== 'ALL'
              ? DEPARTMENT_LABEL_MAP[activeDepartment] || activeDepartment
              : 'The Archive'}
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-light text-[#1C1C1B] tracking-tight leading-[1.1] mb-4">
            {activeCategoryObj ? activeCategoryObj.name : 'Crafted to Endure.'}
          </h1>
          <p className="font-serif italic text-base sm:text-lg text-[#5a4a3f] max-w-xl mx-auto leading-relaxed">
            {activeCategoryObj?.description ||
              'Slow-made garments, handcrafted art, textiles, and quiet craft pieces made to outlast seasons.'}
          </p>
        </section>

        {/* Sticky Filter & Perspective Bar */}
        <div className="sticky top-[72px] z-40 bg-[#FAF9F7]/95 backdrop-blur-md border-y border-neutral-200/60 py-3.5 px-4 sm:px-6 md:px-12 lg:px-16">
          <div className="max-w-[1400px] mx-auto flex items-center justify-between gap-4">
            {/* Dynamic Categories Bar */}
            <div className="flex overflow-x-auto items-center gap-5 scrollbar-none pr-4">
              <button
                onClick={() => setActiveCategorySlug('ALL')}
                className={`font-sans text-[11px] tracking-[0.18em] uppercase whitespace-nowrap transition-colors relative py-1.5 ${
                  activeCategorySlug === 'ALL'
                    ? 'text-[#1C1C1B] font-semibold'
                    : 'text-neutral-500 hover:text-[#1C1C1B]'
                }`}
              >
                All
                {activeCategorySlug === 'ALL' && (
                  <span className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#A34A38] rounded-full" />
                )}
              </button>

              {visibleCategoryTabs.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategorySlug(cat.slug)}
                  className={`font-sans text-[11px] tracking-[0.16em] uppercase whitespace-nowrap transition-colors relative py-1.5 ${
                    activeCategorySlug === cat.slug
                      ? 'text-[#1C1C1B] font-semibold'
                      : 'text-neutral-500 hover:text-[#1C1C1B]'
                  }`}
                >
                  {cat.name}
                  {activeCategorySlug === cat.slug && (
                    <span className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#A34A38] rounded-full" />
                  )}
                </button>
              ))}
            </div>

            {/* Desktop Filters (Department, Collection, Sort) */}
            <div className="hidden md:flex items-center gap-6 relative shrink-0">
              {/* Department Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setActiveDropdown(activeDropdown === 'department' ? null : 'department')}
                  className="font-sans text-[11px] tracking-[0.15em] uppercase text-neutral-600 hover:text-[#1C1C1B] flex items-center gap-1.5 py-1"
                >
                  Department:{' '}
                  <span className="text-[#1C1C1B] font-medium">
                    {activeDepartment === 'ALL'
                      ? 'All'
                      : DEPARTMENT_LABEL_MAP[activeDepartment] || activeDepartment}
                  </span>
                  <ChevronDown size={14} className={`transition-transform duration-300 ${activeDropdown === 'department' ? 'rotate-180' : ''}`} />
                </button>
                {activeDropdown === 'department' && (
                  <div className="absolute right-0 mt-3 bg-white border border-neutral-200/70 p-2 w-52 shadow-lg z-50 flex flex-col gap-1 rounded-sm">
                    <button
                      onClick={() => {
                        setActiveDepartment('ALL');
                        setActiveCategorySlug('ALL');
                        setActiveDropdown(null);
                      }}
                      className={`text-left px-3 py-2 font-sans text-xs tracking-wider uppercase hover:bg-neutral-50 rounded-sm ${
                        activeDepartment === 'ALL' ? 'text-[#A34A38] font-medium' : 'text-neutral-600'
                      }`}
                    >
                      All Departments
                    </button>
                    {CATALOG_DEPARTMENTS.map((dept) => (
                      <button
                        key={dept.value}
                        onClick={() => {
                          setActiveDepartment(dept.value);
                          setActiveCategorySlug('ALL');
                          setActiveDropdown(null);
                        }}
                        className={`text-left px-3 py-2 font-sans text-xs tracking-wider uppercase hover:bg-neutral-50 rounded-sm ${
                          activeDepartment === dept.value ? 'text-[#A34A38] font-medium' : 'text-neutral-600'
                        }`}
                      >
                        {dept.shortLabel}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Collection Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setActiveDropdown(activeDropdown === 'collection' ? null : 'collection')}
                  className="font-sans text-[11px] tracking-[0.15em] uppercase text-neutral-600 hover:text-[#1C1C1B] flex items-center gap-1.5 py-1"
                >
                  Collection: <span className="text-[#1C1C1B] font-medium">{collectionFilter}</span>
                  <ChevronDown size={14} className={`transition-transform duration-300 ${activeDropdown === 'collection' ? 'rotate-180' : ''}`} />
                </button>
                {activeDropdown === 'collection' && (
                  <div className="absolute right-0 mt-3 bg-white border border-neutral-200/70 p-2 w-48 shadow-lg z-50 flex flex-col gap-1 rounded-sm">
                    {availableCollections.map((coll) => (
                      <button
                        key={coll}
                        onClick={() => {
                          setCollectionFilter(coll);
                          setActiveDropdown(null);
                        }}
                        className={`text-left px-3 py-2 font-sans text-xs tracking-wider uppercase hover:bg-neutral-50 rounded-sm ${
                          collectionFilter === coll ? 'text-[#A34A38] font-medium' : 'text-neutral-600'
                        }`}
                      >
                        {coll}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Sort Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setActiveDropdown(activeDropdown === 'sort' ? null : 'sort')}
                  className="font-sans text-[11px] tracking-[0.15em] uppercase text-neutral-600 hover:text-[#1C1C1B] flex items-center gap-1.5 py-1"
                >
                  Sort: <span className="text-[#1C1C1B] font-medium">{getSortLabel()}</span>
                  <ChevronDown size={14} className={`transition-transform duration-300 ${activeDropdown === 'sort' ? 'rotate-180' : ''}`} />
                </button>
                {activeDropdown === 'sort' && (
                  <div className="absolute right-0 mt-3 bg-white border border-neutral-200/70 p-2 w-48 shadow-lg z-50 flex flex-col gap-1 rounded-sm">
                    <button
                      onClick={() => { setSortBy('newest'); setActiveDropdown(null); }}
                      className={`text-left px-3 py-2 font-sans text-xs tracking-wider uppercase hover:bg-neutral-50 rounded-sm ${sortBy === 'newest' ? 'text-[#A34A38] font-medium' : 'text-neutral-600'}`}
                    >
                      Newest
                    </button>
                    <button
                      onClick={() => { setSortBy('price-asc'); setActiveDropdown(null); }}
                      className={`text-left px-3 py-2 font-sans text-xs tracking-wider uppercase hover:bg-neutral-50 rounded-sm ${sortBy === 'price-asc' ? 'text-[#A34A38] font-medium' : 'text-neutral-600'}`}
                    >
                      Price: Low to High
                    </button>
                    <button
                      onClick={() => { setSortBy('price-desc'); setActiveDropdown(null); }}
                      className={`text-left px-3 py-2 font-sans text-xs tracking-wider uppercase hover:bg-neutral-50 rounded-sm ${sortBy === 'price-desc' ? 'text-[#A34A38] font-medium' : 'text-neutral-600'}`}
                    >
                      Price: High to Low
                    </button>
                  </div>
                )}
              </div>

              {(activeDepartment !== 'ALL' || activeCategorySlug !== 'ALL' || collectionFilter !== 'All' || sortBy !== 'newest') && (
                <button onClick={resetFilters} className="p-1.5 text-neutral-400 hover:text-[#A34A38]" title="Reset Filters">
                  <RotateCcw size={14} />
                </button>
              )}
            </div>

            {activeDropdown && (
              <div className="fixed inset-0 z-10 cursor-default bg-transparent" onClick={() => setActiveDropdown(null)} />
            )}

            {/* Mobile Filter Button */}
            <div className="flex md:hidden items-center shrink-0">
              <button
                onClick={() => setMobileFiltersOpen(true)}
                className="p-2 border border-neutral-200 rounded-full text-neutral-700 bg-white shadow-sm flex items-center justify-center"
                aria-label="Open Filters"
              >
                <SlidersHorizontal size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        <section className="px-4 md:px-12 lg:px-16 pt-12 max-w-[1400px] mx-auto w-full pb-20">
          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 sm:gap-x-8 gap-y-8 sm:gap-y-16 lg:pb-12">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="animate-pulse bg-white border border-neutral-100 p-4">
                  <div className="aspect-[4/5] bg-neutral-200 mb-4" />
                  <div className="h-4 bg-neutral-200 w-3/4 mb-2" />
                  <div className="h-4 bg-neutral-200 w-1/2" />
                </div>
              ))}
            </div>
          ) : sortedProducts.length > 0 ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 sm:gap-x-8 gap-y-8 sm:gap-y-16 lg:pb-12">
              {sortedProducts.map((product, idx) => {
                const isShifted = idx % 2 === 1;
                const deptLabel = DEPARTMENT_LABEL_MAP[product.department || 'OTHER'];
                const hasVariants = Boolean(product.variants && product.variants.length > 0);

                return (
                  <ScrollReveal
                    key={product.id}
                    direction="up"
                    delay={0.08 * (idx % 3)}
                    className={`flex flex-col h-full transition-transform duration-700 ease-out ${
                      isShifted ? 'lg:translate-y-8' : ''
                    }`}
                  >
                    <Link to={`/shop/${product.slug || product.id}`} className="group no-underline flex flex-col h-full">
                      <div className="relative aspect-[4/5] overflow-hidden bg-[#f4f2ee] rounded-sm group">
                        <img
                          src={product.images[0]}
                          alt={product.name}
                          className="w-full h-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-105"
                        />
                        {product.images[1] && (
                          <img
                            src={product.images[1]}
                            alt={`${product.name} Detail`}
                            className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-700 ease-in-out"
                          />
                        )}

                        {product.badge && (
                          <div className="absolute bottom-2.5 sm:bottom-4 left-2.5 sm:left-4 z-10">
                            <span className="bg-neutral-900/80 backdrop-blur-[2px] text-[#FAF9F7] font-sans text-[8px] sm:text-[9px] tracking-widest uppercase px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-[1px]">
                              {product.badge}
                            </span>
                          </div>
                        )}

                        <button
                          onClick={(e) => handleQuickAdd(product, e)}
                          className="absolute bottom-0 left-0 right-0 bg-[#1C1C1B] text-[#FAF9F7] py-2 sm:py-3.5 text-center font-sans text-[8px] sm:text-[10px] tracking-[0.15em] sm:tracking-[0.2em] uppercase translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out flex items-center justify-center gap-2 hover:bg-neutral-900 shadow-md cursor-pointer"
                        >
                          {addedProductId === product.id ? (
                            <>
                              <Check size={10} className="text-green-400" /> Added!
                            </>
                          ) : hasVariants ? (
                            <>
                              <ShoppingBag size={10} /> Select Options
                            </>
                          ) : (
                            <>
                              <ShoppingBag size={10} /> + Add to Bag
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex flex-col mt-2.5 sm:mt-4">
                        <h3 className="font-serif text-sm sm:text-base md:text-lg font-normal text-[#1C1C1B] leading-tight sm:leading-snug group-hover:text-[#A34A38] transition-colors duration-300">
                          {product.name}
                        </h3>

                        <p className="font-sans text-[8px] sm:text-[10px] text-neutral-400 tracking-[0.12em] sm:tracking-[0.18em] uppercase mt-0.5 sm:mt-1 mb-1 sm:mb-2">
                          {deptLabel && deptLabel !== 'Other' ? `${deptLabel} · ` : ''}
                          {product.category}
                          {hasVariants ? ` · ${product.variants!.length} options` : ''}
                        </p>

                        <div className="flex items-baseline gap-2 mt-auto">
                          <p className="font-sans text-xs sm:text-sm font-semibold text-[#1C1C1B]">
                            ₹{product.price.toLocaleString('en-IN')}
                          </p>
                          {product.mrp && product.mrp > product.price && (
                            <span className="font-sans text-[11px] text-neutral-400 line-through">
                              ₹{product.mrp.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  </ScrollReveal>
                );
              })}
            </div>
          ) : (
            <ScrollReveal direction="up" className="text-center py-20 max-w-md mx-auto">
              <h2 className="font-serif text-2xl font-light text-[#1C1C1B] mb-3">A blank canvas.</h2>
              <p className="font-sans text-sm text-neutral-500 leading-relaxed mb-8">
                We couldn&apos;t find any pieces matching your selected department or category filters.
              </p>
              <button
                onClick={resetFilters}
                className="bg-[#1C1C1B] text-[#FAF9F7] border border-[#1C1C1B] px-8 py-3.5 font-sans text-xs tracking-widest uppercase cursor-pointer hover:bg-neutral-800 transition-colors shadow-sm"
              >
                Reset Filters
              </button>
            </ScrollReveal>
          )}
        </section>
      </div>

      {/* Mobile Filter Sheet */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setMobileFiltersOpen(false)} />
          <div className="relative bg-white w-full max-h-[85vh] rounded-t-2xl z-10 flex flex-col shadow-2xl p-6 overflow-hidden">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-100 mb-6">
              <h2 className="font-serif text-xl font-normal text-[#1C1C1B]">Filter &amp; Refine</h2>
              <button onClick={() => setMobileFiltersOpen(false)} className="p-1 text-neutral-500" aria-label="Close Filters">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pb-24 space-y-6">
              <div>
                <label className="block font-sans text-[10px] tracking-widest uppercase text-neutral-400 mb-2.5">Department</label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => { setActiveDepartment('ALL'); setActiveCategorySlug('ALL'); }}
                    className={`py-2 px-3 font-sans text-xs tracking-wider uppercase border rounded-sm ${
                      activeDepartment === 'ALL' ? 'border-[#1C1C1B] bg-[#1C1C1B] text-[#FAF9F7]' : 'border-neutral-200 text-neutral-600'
                    }`}
                  >
                    All
                  </button>
                  {CATALOG_DEPARTMENTS.map((dept) => (
                    <button
                      key={dept.value}
                      type="button"
                      onClick={() => { setActiveDepartment(dept.value); setActiveCategorySlug('ALL'); }}
                      className={`py-2 px-3 font-sans text-xs tracking-wider uppercase border rounded-sm ${
                        activeDepartment === dept.value ? 'border-[#1C1C1B] bg-[#1C1C1B] text-[#FAF9F7]' : 'border-neutral-200 text-neutral-600'
                      }`}
                    >
                      {dept.shortLabel}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-sans text-[10px] tracking-widest uppercase text-neutral-400 mb-2.5">Category</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveCategorySlug('ALL')}
                    className={`text-center py-2 px-3 font-sans text-xs tracking-wider uppercase border rounded-sm ${
                      activeCategorySlug === 'ALL' ? 'border-[#1C1C1B] bg-[#1C1C1B] text-[#FAF9F7]' : 'border-neutral-200 text-neutral-600'
                    }`}
                  >
                    All Categories
                  </button>
                  {visibleCategoryTabs.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveCategorySlug(cat.slug)}
                      className={`text-center py-2 px-3 font-sans text-xs tracking-wider uppercase border rounded-sm ${
                        activeCategorySlug === cat.slug ? 'border-[#1C1C1B] bg-[#1C1C1B] text-[#FAF9F7]' : 'border-neutral-200 text-neutral-600'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-neutral-100 p-6 flex gap-4">
              <button
                type="button"
                onClick={resetFilters}
                className="flex-1 py-3.5 border border-neutral-200 text-[#1C1C1B] font-sans text-xs tracking-widest uppercase rounded-sm flex items-center justify-center gap-2"
              >
                <RotateCcw size={14} /> Reset
              </button>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="flex-1 py-3.5 bg-[#1C1C1B] text-[#FAF9F7] border border-[#1C1C1B] font-sans text-xs tracking-widest uppercase rounded-sm"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  );
}
