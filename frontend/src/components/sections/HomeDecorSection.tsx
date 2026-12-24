import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { ScrollReveal } from '../ui/ScrollReveal';
import { ProductCard } from '../ui/ProductCard';
import { productService } from '../../services/productService';
import type { Product } from '../../data/products';

export default function HomeDecorSection() {
  const { data, isLoading } = useQuery({
    queryKey: ['home-decor-products'],
    queryFn: () => productService.getProducts({ department: 'HOME_LIVING', limit: 8, sort: 'newest' }),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const products: Product[] = data?.products || [];

  // Hide cleanly when no Home & Living products are published yet
  if (!isLoading && products.length === 0) return null;

  return (
    <section className="py-16 sm:py-20 md:py-24 px-4 sm:px-6 md:px-16 bg-[#FBFBFA] border-t border-[#EBE5DF]">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <ScrollReveal direction="up" className="text-center mb-8 sm:mb-10 md:mb-12">
          <p className="font-sans text-[10px] sm:text-xs tracking-[0.3em] uppercase text-[#A34A38] mb-2 font-medium">
            Home &amp; Living
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-light text-[#1C1C1B]">
            Home D&eacute;cor
          </h2>
          <p className="font-sans text-xs sm:text-sm text-neutral-500 mt-2">
            Handcrafted accents, textiles, bouquets, and Jesmonite pieces for warm living spaces
          </p>
        </ScrollReveal>

        {/* Product Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="animate-pulse bg-white border border-neutral-100 p-4">
                  <div className="aspect-[4/5] bg-neutral-200 mb-4" />
                  <div className="h-4 bg-neutral-200 w-3/4 mb-2" />
                  <div className="h-4 bg-neutral-200 w-1/2" />
                </div>
              ))
            : products.slice(0, 8).map((product, i) => (
                <ScrollReveal key={product.id} direction="up" distance={20} delay={0.07 * i}>
                  <ProductCard product={product} />
                </ScrollReveal>
              ))}
        </div>

        {/* View All */}
        <ScrollReveal direction="up" className="text-center mt-10 md:mt-12">
          <Link
            to="/shop?department=HOME_LIVING"
            className="inline-flex items-center gap-2 font-sans text-[11px] tracking-[0.2em] uppercase text-[#A34A38] hover:gap-3 transition-all duration-300 no-underline border-b border-[#A34A38]/40 pb-0.5"
          >
            Explore All Home D&eacute;cor
            <ArrowRight size={13} />
          </Link>
        </ScrollReveal>
      </div>
    </section>
  );
}
