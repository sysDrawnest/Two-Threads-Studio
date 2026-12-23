/**
 * BestSellers
 *
 * PERFORMANCE FIX (Phase 7):
 * - Replaced raw useState + useEffect + productService.getBestSellers()
 *   with a useQuery hook so results are cached in React Query.
 * - staleTime: 5 min  \u2014 data is served from cache on re-mounts/navigation.
 * - gcTime:   10 min  \u2014 cache is kept alive for the whole session.
 * - No visual change: same section layout, card design, filter pills.
 */
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ScrollReveal } from '../ui/ScrollReveal';
import { ProductCard } from '../ui/ProductCard';
import { productService } from '../../services/productService';
import type { Product } from '../../data/products';
import { ArrowRight } from 'lucide-react';

type FilterKey = 'ALL' | 'MEN' | 'WOMEN' | 'KIDS' | 'HOME_LIVING' | 'CRAFT_DIY' | 'ART';

const DEPARTMENT_FILTERS: Array<{ key: FilterKey; label: string }> = [
  { key: 'ALL', label: 'All Bestsellers' },
  { key: 'MEN', label: 'Men' },
  { key: 'WOMEN', label: 'Women' },
  { key: 'KIDS', label: 'Kids' },
  { key: 'HOME_LIVING', label: 'Home & Living' },
  { key: 'CRAFT_DIY', label: 'Craft & DIY' },
  { key: 'ART', label: 'Art' },
];

const normalizeDept = (dept?: string | null): string => {
  const d = (dept || '').toUpperCase();
  if (d === 'HOME_DECOR') return 'HOME_LIVING';
  if (d === 'CRAFT_SUPPLIES') return 'CRAFT_DIY';
  return d;
};

export default function BestSellers() {
  const [activeFilter, setActiveFilter] = useState<FilterKey>('ALL');

  const { data: productsData, isLoading } = useQuery({
    queryKey: ['best-sellers'],
    queryFn: (): Promise<Product[]> => productService.getBestSellers(),
    staleTime: 5 * 60 * 1000,   // 5 minutes
    gcTime:    10 * 60 * 1000,  // 10 minutes
  });
  const products: Product[] = productsData ?? [];

  const filteredProducts = products.filter((p: Product) => {
    if (activeFilter === 'ALL') return true;
    const dept = normalizeDept((p as any).department || (p as any).category?.department);
    return dept === activeFilter;
  }).slice(0, 8);

  return (
    <section className="py-16 sm:py-20 md:py-24 px-4 sm:px-6 md:px-16 bg-[#FBFBFA]">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <ScrollReveal direction="up" className="text-center mb-8 sm:mb-10 md:mb-12">
          <p className="font-sans text-[10px] sm:text-xs tracking-[0.3em] uppercase text-[#A34A38] mb-2 font-medium">
            Most Loved
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-light text-[#1C1C1B]">
            Best Sellers
          </h2>
          <p className="font-sans text-xs sm:text-sm text-neutral-500 mt-2">
            The pieces our community keeps coming back for
          </p>

          {/* Department Filter Pills */}
          <div className="flex flex-wrap justify-center gap-2 mt-8">
            {DEPARTMENT_FILTERS.map((filter) => (
              <button
                key={filter.key}
                onClick={() => setActiveFilter(filter.key)}
                className={`font-sans text-[10px] sm:text-xs tracking-wider uppercase px-4 py-2 border transition-all duration-300 cursor-pointer ${
                  activeFilter === filter.key
                    ? 'bg-[#1C1C1B] text-[#FAF9F7] border-[#1C1C1B]'
                    : 'bg-transparent text-neutral-500 border-neutral-200 hover:border-neutral-400'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </ScrollReveal>

        {/* Product Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="animate-pulse bg-white border border-neutral-100 p-4">
                <div className="aspect-[4/5] bg-neutral-200 mb-4" />
                <div className="h-4 bg-neutral-200 w-3/4 mb-2" />
                <div className="h-4 bg-neutral-200 w-1/2" />
              </div>
            ))
          ) : filteredProducts.length === 0 ? (
            <div className="col-span-full text-center py-12 text-neutral-400">
              No best sellers found in this category.
            </div>
          ) : (
            filteredProducts.map((product: Product, i: number) => (
              <ScrollReveal key={product.id} direction="up" distance={20} delay={0.07 * i}>
                <ProductCard product={product} isBestSeller={true} />
              </ScrollReveal>
            ))
          )}
        </div>

        {/* View All */}
        <ScrollReveal direction="up" className="text-center mt-10 md:mt-12">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 font-sans text-[11px] tracking-[0.2em] uppercase text-[#A34A38] hover:gap-3 transition-all duration-300 no-underline border-b border-[#A34A38]/40 pb-0.5"
          >
            View All Bestsellers
            <ArrowRight size={13} />
          </Link>
        </ScrollReveal>
      </div>
    </section>
  );
}