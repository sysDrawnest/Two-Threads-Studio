import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import { Skeleton } from '../components/ui/Skeleton';
import ProductCard from '../components/ui/ProductCard';
import { Product } from '../data/products';
import { productService } from '../services/productService';
import { reviewService } from '../services/reviewService';
import { ATTRIBUTE_KEY_LABELS, DEPARTMENT_LABEL_MAP, normalizeDepartmentKey } from '../config/catalogTaxonomy';
import { useCartStore } from '../store/cartStore';
import { useAddToCart } from '../hooks/useCommerce';
import { ThumbsUp, ThumbsDown, Star, Image, MessageSquare, Play, RefreshCw, ChevronDown, Share2, Clock } from 'lucide-react';
import toast from 'react-hot-toast';

const FALLBACK_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1584446927514-633215c0e0b3?q=80&w=800&auto=format&fit=crop';

const ProductDetailSkeleton: React.FC = () => (
  <PageContainer disablePadding>
    <section className="bg-inverse-on-surface pt-4 md:pt-6 pb-8 md:pb-12 px-4 sm:px-6 md:px-16">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8 lg:gap-12 xl:gap-20">
        <div className="flex flex-col gap-3 md:gap-4">
          <Skeleton className="w-full aspect-[4/5]" />
          <div className="flex gap-2 md:gap-3">
            <Skeleton className="w-16 h-20 md:w-20 md:h-24" />
            <Skeleton className="w-16 h-20 md:w-20 md:h-24" />
            <Skeleton className="w-16 h-20 md:w-20 md:h-24" />
          </div>
        </div>
        <div className="flex flex-col gap-4 pt-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-8 w-36" />
          <div className="border-y border-neutral-200 py-5 space-y-3 my-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
          <Skeleton className="h-24 w-full" />
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Skeleton className="h-14 flex-1" />
            <Skeleton className="h-14 flex-1" />
          </div>
        </div>
      </div>
    </section>
  </PageContainer>
);

const ProductDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ status?: number; message: string } | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [activeImage, setActiveImage] = useState(0);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const addToCartMutation = useAddToCart();
  const setCartOpen = useCartStore(state => state.setCartOpen);

  // Variant selection
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);

  // Dynamic structured customisation values & independent special request message
  const [dynamicCustomValues, setDynamicCustomValues] = useState<Record<string, any>>({});
  const [specialRequestText, setSpecialRequestText] = useState('');

  // Legacy Customization States (kept for backwards compatibility)
  const [hoopFinish, setHoopFinish] = useState<'bamboo' | 'walnut'>('bamboo');
  const [hasEngraving, setHasEngraving] = useState(false);
  const [engravingText, setEngravingText] = useState('');
  const [engravingFont, setEngravingFont] = useState<'serif' | 'sans' | 'script'>('serif');
  const [hasGiftWrap, setHasGiftWrap] = useState(false);
  const [giftMessage, setGiftMessage] = useState('');

  // Reviews state
  const [reviewsData, setReviewsData] = useState<any>(null);
  const [reviewsPage, setReviewsPage] = useState(1);
  const [reviewsSort, setReviewsSort] = useState('helpful');
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [filterHasMedia, setFilterHasMedia] = useState(false);

  const fetchReviews = useCallback(async (pId: string, pageNum = 1, sortBy = 'helpful', hasMedia = false) => {
    try {
      setReviewsLoading(true);
      const res: any = await reviewService.getProductReviews(pId, { page: pageNum, sort: sortBy, hasMedia, limit: 6 });
      if (res?.success) {
        setReviewsData(res.reviews ? res : res.data || res);
      }
    } catch (err) {
      console.error('Failed to load reviews:', err);
    } finally {
      setReviewsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      setProduct(null);
      setError({ status: 404, message: 'Product not found' });
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setProduct(null);
    setRelatedProducts([]);
    setReviewsData(null);
    setReviewsPage(1);
    setActiveImage(0);
    setSelectedVariantId(null);

    productService.getProductBySlug(id)
      .then(data => {
        if (cancelled) return;
        setProduct(data);
        setActiveImage(0);
        setDynamicCustomValues({});
        setSpecialRequestText('');
        setHasEngraving(false);
        setEngravingText('');
        setHasGiftWrap(false);
        setGiftMessage('');
        const activeVars = (data.variants || []).filter((v) => v.isActive !== false);
        const defaultVariant = activeVars.find((v) => v.stockQuantity > 0) || activeVars[0] || null;
        setSelectedVariantId(defaultVariant ? defaultVariant.id : null);

        // Fetch reviews
        fetchReviews(data.id, 1, 'helpful', false);

        productService.getProducts({ limit: 20 })
          .then(res => {
            if (cancelled) return;
            const matches = res.products.filter(p => p.id !== data.id && (p.category === data.category || p.collection === data.collection));
            setRelatedProducts(matches.slice(0, 3));
          })
          .catch(err => console.error('Error fetching related products:', err));

        setLoading(false);
      })
      .catch(err => {
        if (cancelled) return;
        console.error('Error loading product details:', err);
        setError({
          status: err?.status,
          message: err?.message || 'Unable to load product details. Please try again.',
        });
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, retryToken, fetchReviews]);

  useEffect(() => {
    if (product?.id) {
      fetchReviews(product.id, reviewsPage, reviewsSort, filterHasMedia);
    }
  }, [reviewsPage, reviewsSort, filterHasMedia, product?.id, fetchReviews]);

  // All derived memos MUST run unconditionally before any early returns to satisfy Rules of Hooks
  const activeVariants = useMemo(
    () => (product?.variants || []).filter((v) => v.isActive !== false),
    [product?.variants]
  );

  const selectedVariant = useMemo(
    () => activeVariants.find((v) => v.id === selectedVariantId) || activeVariants[0] || null,
    [activeVariants, selectedVariantId]
  );

  const structuredConfig = product?.customizationConfig ?? null;
  const activeCustomOptions = useMemo(() => {
    if (!structuredConfig?.enabled || !Array.isArray(structuredConfig.options)) return [];
    return structuredConfig.options
      .filter((o) => o.isActive !== false)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }, [structuredConfig]);
  const hasStructuredCustom = activeCustomOptions.length > 0;
  const specialRequestConfig = structuredConfig?.specialRequest?.enabled
    ? structuredConfig.specialRequest
    : null;

  const structuredAddonPrice = useMemo(() => {
    if (!hasStructuredCustom) return 0;
    let total = 0;
    for (const opt of activeCustomOptions) {
      const val = dynamicCustomValues[opt.id];
      if (val === undefined || val === null || val === '' || val === false) continue;
      if ((opt.type === 'select' || opt.type === 'radio') && Array.isArray(opt.choices) && opt.choices.length > 0) {
        const chosen = opt.choices.find((c) => c.value === val);
        total += Math.max(0, Number(chosen?.price ?? opt.price ?? 0));
      } else {
        total += Math.max(0, Number(opt.price || 0));
      }
    }
    return total;
  }, [hasStructuredCustom, activeCustomOptions, dynamicCustomValues]);

  const specEntries = useMemo(() => {
    const attrs = product?.attributes || {};
    const hiddenKeys = new Set(['sizeGuide', 'sizesOffered', 'sku']);
    const seenCanonical = new Set<string>();

    const canonicalizeKey = (k: string) => {
      if (k === 'collarStyle' || k === 'collarType') return 'collar';
      if (k === 'sleeveStyle' || k === 'sleeveType') return 'sleeve';
      return k;
    };

    const labelOverrides: Record<string, string> = {
      collar: 'Collar',
      sleeve: 'Sleeve',
      embroideryType: 'Embroidery',
      embroideryPlacement: 'Placement',
    };

    return Object.entries(attrs)
      .filter(([k, v]) => !hiddenKeys.has(k) && v !== undefined && v !== null && v !== '')
      .reduce<Array<{ key: string; label: string; value: string }>>((acc, [k, v]) => {
        const canon = canonicalizeKey(k);
        if (seenCanonical.has(canon)) return acc;
        seenCanonical.add(canon);
        acc.push({
          key: canon,
          label:
            labelOverrides[canon] ||
            ATTRIBUTE_KEY_LABELS[k] ||
            k.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase()),
          value: typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v),
        });
        return acc;
      }, []);
  }, [product?.attributes]);

  const handleVoteHelpful = async (reviewId: string, isHelpful: boolean) => {
    try {
      const res = await reviewService.voteHelpful(reviewId, isHelpful);
      if (res.success && product) {
        toast.success('Thank you for your feedback!');
        fetchReviews(product.id, reviewsPage, reviewsSort, filterHasMedia);
      }
    } catch (err: any) {
      toast.error(err.message || 'Authentication required to vote on reviews');
    }
  };

  if (loading) {
    return <ProductDetailSkeleton />;
  }

  if (error && error.status !== 404 && !product) {
    return (
      <PageContainer>
        <div className="flex-1 flex flex-col items-center justify-center py-28 px-6 text-center max-w-lg mx-auto">
          <p className="font-sans text-[11px] tracking-[0.25em] uppercase text-[#8b6f5c] mb-3">
            Connection Issue
          </p>
          <h1 className="font-serif text-3xl text-primary-container mb-3 font-light">
            Unable to Load Product
          </h1>
          <p className="font-sans text-sm text-[#5a4a3f] mb-8 leading-relaxed">
            {error.message}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => setRetryToken(t => t + 1)}
              className="inline-flex items-center gap-2 bg-[#1C1C1B] text-[#FAF9F7] border border-[#1C1C1B] px-7 py-3 font-sans text-xs tracking-[0.18em] uppercase cursor-pointer hover:bg-neutral-800 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
            <Link
              to="/shop"
              className="bg-white text-[#1C1C1B] border border-[#1C1C1B] px-7 py-3 font-sans text-xs tracking-[0.18em] uppercase no-underline hover:bg-neutral-100 transition-colors"
            >
              Return to Shop
            </Link>
          </div>
        </div>
      </PageContainer>
    );
  }

  if (!product) {
    return (
      <PageContainer>
        <div className="flex-1 flex flex-col items-center justify-center py-28 px-6 text-center max-w-lg mx-auto">
          <p className="font-sans text-[11px] tracking-[0.25em] uppercase text-[#8b6f5c] mb-3">
            404
          </p>
          <h1 className="font-serif text-3xl text-primary-container mb-3 font-light">
            Product Not Found
          </h1>
          <p className="font-sans text-sm text-[#5a4a3f] mb-8 leading-relaxed">
            This piece may have been archived or moved. Explore our current studio collection instead.
          </p>
          <Link
            to="/shop"
            className="bg-[#1C1C1B] text-[#FAF9F7] border border-[#1C1C1B] px-8 py-3.5 font-sans text-xs tracking-[0.18em] uppercase no-underline hover:bg-neutral-800 transition-colors"
          >
            Back to Shop
          </Link>
        </div>
      </PageContainer>
    );
  }

  const isCustomEnabled = Boolean(
    structuredConfig?.enabled || product.isCustomizable || product.isPersonalizable
  );

  const isHoopProduct = Boolean(
    !hasStructuredCustom &&
      isCustomEnabled &&
      (product.studioType === 'FINISHED_HOOP' ||
        product.studioType === 'EMBROIDERY_KIT' ||
        /hoop/i.test(`${product.name} ${product.category || ''}`))
  );

  const hasLegacyPersonalization = Boolean(!hasStructuredCustom && product.isPersonalizable);
  const allowGiftWrap = Boolean(
    isCustomEnabled && (structuredConfig?.allowGiftWrap ?? product.allowGiftWrap !== false)
  );

  const variantAdjustment = selectedVariant ? Number(selectedVariant.priceAdjustment || 0) : 0;

  const finishPrice = isHoopProduct && hoopFinish === 'walnut' ? 500 : 0;
  const engravingPrice = hasLegacyPersonalization && hasEngraving ? 500 : 0;
  const giftPrice = allowGiftWrap && hasGiftWrap ? 300 : 0;
  const unitDisplayPrice = product.price + variantAdjustment;
  const totalPrice = unitDisplayPrice + structuredAddonPrice + finishPrice + engravingPrice + giftPrice;

  const currentStockQty = selectedVariant
    ? selectedVariant.stockQuantity
    : (product.stockQuantity ?? 1);
  const isOutOfStock = currentStockQty <= 0 || product.stock === 'Out of Stock';

  const buildCartPayload = () => {
    if (hasStructuredCustom) {
      for (const opt of activeCustomOptions) {
        const val = dynamicCustomValues[opt.id];
        const empty = val === undefined || val === null || val === '' || val === false;
        if (opt.required && empty) {
          throw new Error(`Please provide "${opt.label}" before adding to cart.`);
        }
      }
    }
    if (specialRequestConfig?.required && !specialRequestText.trim()) {
      throw new Error(`Please complete "${specialRequestConfig.heading || 'Special Request'}" before adding to cart.`);
    }

    let customizationPayload: Record<string, any> | null = null;
    if (isCustomEnabled || specialRequestConfig) {
      const cleaned: Record<string, any> = {};
      if (hasStructuredCustom) {
        Object.entries(dynamicCustomValues).forEach(([k, v]) => {
          if (v !== undefined && v !== null && v !== '' && v !== false) {
            cleaned[k] = v;
          }
        });
      }
      if (specialRequestConfig && specialRequestText.trim()) {
        cleaned.specialRequest = specialRequestText.trim();
      }
      if (isHoopProduct && hoopFinish) cleaned.hoopFinish = hoopFinish;
      if (hasLegacyPersonalization && hasEngraving) cleaned.engravingFont = engravingFont;
      if (allowGiftWrap && hasGiftWrap && giftMessage.trim()) cleaned.giftMessage = giftMessage.trim();
      if (Object.keys(cleaned).length > 0) customizationPayload = cleaned;
    }

    return {
      productId: product.id,
      variantId: selectedVariant ? selectedVariant.id : null,
      quantity: 1,
      giftWrap: allowGiftWrap ? hasGiftWrap : false,
      engravingText: hasLegacyPersonalization && hasEngraving && engravingText.trim() ? engravingText.trim() : null,
      customization: customizationPayload,
    };
  };

  const handleAddToBag = async () => {
    try {
      const payload = buildCartPayload();
      await addToCartMutation.mutateAsync(payload);
      setCartOpen(true);
    } catch (err: any) {
      toast.error(err.message || 'Failed to add item to bag.');
    }
  };

  const handleBuyNow = async () => {
    try {
      const payload = buildCartPayload();
      await addToCartMutation.mutateAsync(payload);
      navigate('/checkout');
    } catch (err: any) {
      toast.error(err.message || 'Failed to process Buy Now.');
    }
  };

  return (
    <PageContainer disablePadding>
      {/* Product Section */}
      <section className="bg-inverse-on-surface pt-4 md:pt-6 pb-8 md:pb-12 px-4 sm:px-6 md:px-16">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8 lg:gap-12 xl:gap-20">

          {/* Image Gallery - Mobile First */}
          <div className="flex flex-col gap-3 md:gap-4 order-1">
            {/* Main Image Container (touch swipe enabled on mobile) */}
            <div
              className="w-full aspect-[4/5] bg-surface-container overflow-hidden rounded-sm shadow-sm relative touch-pan-y select-none"
              onTouchStart={(e) => {
                touchEndX.current = null;
                touchStartX.current = e.targetTouches[0].clientX;
              }}
              onTouchMove={(e) => {
                touchEndX.current = e.targetTouches[0].clientX;
              }}
              onTouchEnd={() => {
                if (
                  touchStartX.current === null ||
                  touchEndX.current === null ||
                  !Array.isArray(product.images) ||
                  product.images.length <= 1
                ) {
                  return;
                }
                const delta = touchStartX.current - touchEndX.current;
                const minSwipeDistance = 40;
                if (delta > minSwipeDistance) {
                  setActiveImage((prev) => (prev + 1) % product.images.length);
                } else if (delta < -minSwipeDistance) {
                  setActiveImage((prev) => (prev - 1 + product.images.length) % product.images.length);
                }
                touchStartX.current = null;
                touchEndX.current = null;
              }}
            >
              {(() => {
                const activeSrc = (Array.isArray(product.images) && (product.images[activeImage] || product.images[0])) || FALLBACK_PRODUCT_IMAGE;
                const isVideo = /\.(mp4|webm|mov|m4v)(\?|$)/i.test(activeSrc) || activeSrc.includes('/video/upload/');
                return isVideo ? (
                  <video
                    src={activeSrc}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-cover bg-black"
                  />
                ) : (
                  <img
                    src={activeSrc}
                    alt={product.name}
                    draggable={false}
                    className="w-full h-full object-cover transition-opacity duration-500"
                  />
                );
              })()}
              {/* Mobile Swipe Indicator */}
              {product.images.length > 1 && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 md:hidden">
                  {product.images.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-label={`View image ${i + 1}`}
                      onClick={() => setActiveImage(i)}
                      className={`w-2 h-2 rounded-full transition-colors ${activeImage === i ? 'bg-[#A34A38]' : 'bg-white/70'
                        }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Thumbnail Gallery - Horizontal Scroll with touch support */}
            {product.images.length > 1 && (
              <div className="flex gap-2 md:gap-3 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-neutral-300 scrollbar-track-transparent snap-x snap-mandatory">
                {product.images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(i)}
                    className={`w-16 h-20 md:w-20 md:h-24 flex-shrink-0 bg-surface-container overflow-hidden border-2 transition-colors rounded-sm snap-start ${activeImage === i ? 'border-[#A34A38]' : 'border-transparent'
                      }`}
                  >
                    {/\.(mp4|webm|mov|m4v)(\?|$)/i.test(img) || img.includes('/video/upload/') ? (
                      <div className="relative w-full h-full bg-black">
                        <video src={img} muted playsInline preload="metadata" className="w-full h-full object-cover" />
                        <span className="absolute inset-0 flex items-center justify-center bg-black/25 text-white text-xs font-bold">
                          ▶
                        </span>
                      </div>
                    ) : (
                      <img src={img} alt={`Gallery ${i}`} className="w-full h-full object-cover" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info - Mobile First */}
          <div className="flex flex-col order-2 lg:order-1">
            {/* Department & Category Breadcrumb + Share */}
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="flex flex-wrap items-center gap-2 font-sans text-[11px] tracking-[0.2em] uppercase text-[#8b6f5c]">
                {product.department && product.department !== 'OTHER' && product.department !== 'UNISEX' && (
                  <>
                    <Link to={`/shop?department=${normalizeDepartmentKey(product.department)}`} className="hover:text-[#A34A38] no-underline text-[#8b6f5c]">
                      {DEPARTMENT_LABEL_MAP[normalizeDepartmentKey(product.department)] || DEPARTMENT_LABEL_MAP[product.department] || product.department}
                    </Link>
                    <span>/</span>
                  </>
                )}
                <Link
                  to={product.categorySlug ? `/shop?category=${product.categorySlug}` : '/shop'}
                  className="hover:text-[#A34A38] no-underline text-[#8b6f5c]"
                >
                  {product.category}
                </Link>
                {product.collection && (
                  <>
                    <span>&bull;</span>
                    <span className="text-[#A34A38]">{product.collection} Collection</span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={async () => {
                  const shareUrl = window.location.href;
                  if (navigator.share) {
                    try {
                      await navigator.share({ title: product.name, url: shareUrl });
                      return;
                    } catch {
                      // User cancelled or share failed; fall back to clipboard
                    }
                  }
                  try {
                    await navigator.clipboard.writeText(shareUrl);
                    toast.success('Product link copied!');
                  } catch {
                    toast.error('Unable to copy link');
                  }
                }}
                aria-label="Share product link"
                className="inline-flex items-center gap-1.5 shrink-0 px-2.5 py-1 border border-neutral-300 bg-white text-[#5a4a3f] hover:border-[#A34A38] hover:text-[#A34A38] font-sans text-[10px] tracking-[0.15em] uppercase rounded-sm transition-colors cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </button>
            </div>

            {/* Product Name */}
            <h1 className="font-serif text-3xl md:text-4xl xl:text-5xl font-light text-[#1C1C1B] mb-2 leading-tight">
              {product.name}
            </h1>

            {/* Price & Stock Status */}
            <div className="flex flex-wrap items-baseline gap-3 mb-4 md:mb-6">
              <p className="font-sans text-2xl md:text-3xl font-semibold text-[#1C1C1B]">
                ₹{unitDisplayPrice.toLocaleString('en-IN')}
              </p>
              {product.mrp && product.mrp > unitDisplayPrice && (
                <>
                  <span className="font-sans text-base md:text-lg text-neutral-400 line-through font-normal">
                    ₹{product.mrp.toLocaleString('en-IN')}
                  </span>
                  <span className="font-sans text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#A34A38]/10 text-[#A34A38] uppercase tracking-wider">
                    {Math.round(((product.mrp - unitDisplayPrice) / product.mrp) * 100)}% OFF
                  </span>
                </>
              )}
              <span
                className={`ml-auto font-sans text-[10px] tracking-[0.15em] uppercase px-2.5 py-1 rounded-full font-semibold ${
                  isOutOfStock
                    ? 'bg-red-50 text-red-700'
                    : currentStockQty <= 5
                      ? 'bg-amber-50 text-amber-800'
                      : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                {isOutOfStock ? 'Out of Stock' : currentStockQty <= 5 ? `Only ${currentStockQty} left` : 'In Stock'}
              </span>
            </div>

            {/* Craft Timing (estimatedTime) */}
            {product.estimatedTime && (
              <div className="inline-flex items-center gap-2 text-xs font-sans text-[#5a4a3f] mb-4">
                <Clock className="w-3.5 h-3.5 text-[#8b6f5c] shrink-0" />
                <span>
                  <span className="font-semibold text-[#1C1C1B]">Craft Timing:</span> {product.estimatedTime}
                </span>
              </div>
            )}

            {/* Variant Selector (Sizes / Colours / Diameters / Finishes) */}
            {activeVariants.length > 0 && (
              <div className="border-t border-neutral-200 pt-4 pb-5 mb-4">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="font-sans text-xs uppercase tracking-wider text-neutral-500">
                    Select {selectedVariant?.name || 'Option'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeVariants.map((variant) => {
                    const isSelected = selectedVariant?.id === variant.id;
                    const vOut = variant.stockQuantity <= 0;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        disabled={vOut}
                        onClick={() => setSelectedVariantId(variant.id)}
                        className={`px-3.5 py-2 border font-sans text-xs tracking-wider transition-all rounded-sm ${
                          isSelected
                            ? 'border-[#1C1C1B] bg-[#1C1C1B] text-white font-semibold'
                            : vOut
                              ? 'border-neutral-200 text-neutral-300 bg-neutral-50 cursor-not-allowed line-through'
                              : 'border-neutral-300 bg-white text-[#1C1C1B] hover:border-[#1C1C1B] cursor-pointer'
                        }`}
                      >
                        {variant.value}
                        {Number(variant.priceAdjustment) !== 0 && (
                          <span className="ml-1.5 text-[10px] opacity-80">
                            ({Number(variant.priceAdjustment) > 0 ? '+' : ''}₹{Number(variant.priceAdjustment)})
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Collapsible Product Details */}
            {specEntries.length > 0 && (
              <div className="border-y border-neutral-200 mb-5">
                <button
                  type="button"
                  onClick={() => setDetailsOpen((prev) => !prev)}
                  className="w-full py-4 flex items-center justify-between text-left cursor-pointer"
                  aria-expanded={detailsOpen}
                >
                  <span className="font-serif text-base md:text-lg text-[#1C1C1B]">
                    Product Details
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-neutral-500 transition-transform duration-200 ${
                      detailsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {detailsOpen && (
                  <div className="pb-4 flex flex-col gap-2.5">
                    {specEntries.map((spec) => (
                      <div key={spec.key} className="flex justify-between items-baseline gap-4">
                        <span className="font-sans text-xs uppercase tracking-wider text-neutral-500">
                          {spec.label}
                        </span>
                        <span className="font-sans text-sm text-[#1C1C1B] text-right">{spec.value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Product Overview / Description */}
            {product.description && (
              <div className="font-sans text-sm text-[#5a4a3f] leading-relaxed mb-6 space-y-2.5">
                {product.description.split(/\n\s*\n/).map((paragraph, idx) => (
                  <p key={idx} className="leading-relaxed whitespace-pre-line">
                    {paragraph}
                  </p>
                ))}
              </div>
            )}

            {/* Optional Customisation Panel — Strictly shown only when enabled for this product */}
            {isCustomEnabled && (
              <div className="bg-[#FAF9F7] p-4 md:p-5 lg:p-6 border border-neutral-200/60 rounded-sm mb-4 md:mb-6 flex flex-col gap-4 md:gap-5">
                <h3 className="font-serif text-lg md:text-xl text-[#1C1C1B] border-b border-neutral-200 pb-2">
                  Optional Personalisation &amp; Customisation
                </h3>

                {/* Structured Configurable Options */}
                {hasStructuredCustom &&
                  activeCustomOptions.map((opt) => (
                    <div key={opt.id}>
                      <label className="block font-sans text-xs uppercase tracking-wider text-neutral-600 mb-1 font-medium">
                        {opt.label} {opt.required ? <span className="text-[#A34A38]">*</span> : null}
                        {opt.price > 0 && opt.type !== 'select' && opt.type !== 'radio' && (
                          <span className="ml-2 text-[10px] text-neutral-500 font-normal">
                            (+₹{opt.price.toLocaleString('en-IN')})
                          </span>
                        )}
                      </label>
                      {opt.description && (
                        <p className="font-sans text-[11px] text-neutral-500 mb-1.5 leading-relaxed">
                          {opt.description}
                        </p>
                      )}

                      {opt.type === 'select' && Array.isArray(opt.choices) ? (
                        <select
                          value={dynamicCustomValues[opt.id] || ''}
                          onChange={(e) =>
                            setDynamicCustomValues((prev) => ({ ...prev, [opt.id]: e.target.value }))
                          }
                          className="w-full px-3 py-2 border border-neutral-200 text-sm font-sans bg-white focus:outline-none focus:border-[#A34A38] rounded-sm"
                        >
                          <option value="">Select {opt.label}...</option>
                          {opt.choices.map((ch) => (
                            <option key={ch.value} value={ch.value}>
                              {ch.label}
                              {ch.price > 0 ? ` (+₹${ch.price})` : ''}
                            </option>
                          ))}
                        </select>
                      ) : opt.type === 'radio' && Array.isArray(opt.choices) ? (
                        <div className="flex flex-wrap gap-2">
                          {opt.choices.map((ch) => {
                            const selected = dynamicCustomValues[opt.id] === ch.value;
                            return (
                              <button
                                key={ch.value}
                                type="button"
                                onClick={() =>
                                  setDynamicCustomValues((prev) => ({
                                    ...prev,
                                    [opt.id]: selected ? '' : ch.value,
                                  }))
                                }
                                className={`px-3 py-1.5 border text-xs font-sans rounded-sm cursor-pointer transition-colors ${
                                  selected
                                    ? 'bg-[#1C1C1B] text-white border-[#1C1C1B]'
                                    : 'bg-white text-neutral-700 border-neutral-300 hover:border-[#1C1C1B]'
                                }`}
                              >
                                {ch.label}
                                {ch.price > 0 ? ` (+₹${ch.price})` : ''}
                              </button>
                            );
                          })}
                        </div>
                      ) : opt.type === 'number' ? (
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={dynamicCustomValues[opt.id] || ''}
                          onChange={(e) =>
                            setDynamicCustomValues((prev) => ({ ...prev, [opt.id]: e.target.value }))
                          }
                          placeholder={opt.placeholder || `Enter ${opt.label.toLowerCase()}...`}
                          className="w-full px-3 py-2 border border-neutral-200 text-sm font-sans bg-white focus:outline-none focus:border-[#A34A38] rounded-sm"
                        />
                      ) : opt.type === 'checkbox' ? (
                        <label className="flex items-center gap-2 text-xs text-neutral-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(dynamicCustomValues[opt.id])}
                            onChange={(e) =>
                              setDynamicCustomValues((prev) => ({ ...prev, [opt.id]: e.target.checked }))
                            }
                            className="rounded border-neutral-300 text-[#A34A38]"
                          />
                          <span>
                            Add {opt.label} {opt.price > 0 ? `(+₹${opt.price})` : ''}
                          </span>
                        </label>
                      ) : opt.type === 'textarea' ? (
                        <textarea
                          maxLength={opt.maxLength || 200}
                          rows={2}
                          value={dynamicCustomValues[opt.id] || ''}
                          onChange={(e) =>
                            setDynamicCustomValues((prev) => ({ ...prev, [opt.id]: e.target.value }))
                          }
                          placeholder={opt.placeholder || `Enter ${opt.label.toLowerCase()}...`}
                          className="w-full px-3 py-2 border border-neutral-200 text-sm font-sans bg-white focus:outline-none focus:border-[#A34A38] rounded-sm"
                        />
                      ) : (
                        <input
                          type="text"
                          maxLength={opt.maxLength || 30}
                          value={dynamicCustomValues[opt.id] || ''}
                          onChange={(e) =>
                            setDynamicCustomValues((prev) => ({ ...prev, [opt.id]: e.target.value }))
                          }
                          placeholder={opt.placeholder || `Enter ${opt.label.toLowerCase()}...`}
                          className="w-full px-3 py-2 border border-neutral-200 text-sm font-sans bg-white focus:outline-none focus:border-[#A34A38] rounded-sm"
                        />
                      )}
                    </div>
                  ))}

                {/* Legacy Hoop Finish Selector (only for legacy hoop/embroidery customizable items) */}
                {isHoopProduct && (
                  <div>
                    <label className="block font-sans text-xs uppercase tracking-wider text-neutral-500 mb-2">
                      Hoop Finish Selection
                    </label>
                    <div className="grid grid-cols-2 gap-2 md:gap-3">
                      <button
                        type="button"
                        onClick={() => setHoopFinish('bamboo')}
                        className={`py-2.5 px-3 font-sans text-xs tracking-wider uppercase border transition-all cursor-pointer ${
                          hoopFinish === 'bamboo'
                            ? 'border-[#1C1C1B] bg-[#1C1C1B] text-white'
                            : 'border-neutral-200 text-neutral-600 bg-white'
                        }`}
                      >
                        Bamboo Hoop
                      </button>
                      <button
                        type="button"
                        onClick={() => setHoopFinish('walnut')}
                        className={`py-2.5 px-3 font-sans text-xs tracking-wider uppercase border transition-all cursor-pointer ${
                          hoopFinish === 'walnut'
                            ? 'border-[#1C1C1B] bg-[#1C1C1B] text-white'
                            : 'border-neutral-200 text-neutral-600 bg-white'
                        }`}
                      >
                        Walnut Hoop +₹500
                      </button>
                    </div>
                  </div>
                )}

                {/* Legacy Engraved Brass Plate */}
                {hasLegacyPersonalization && (
                  <div>
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hasEngraving}
                        onChange={(e) => setHasEngraving(e.target.checked)}
                        className="mt-1 rounded border-neutral-300 text-[#A34A38]"
                      />
                      <span className="font-sans text-xs uppercase tracking-wider text-neutral-600 font-medium leading-tight">
                        Add Engraved Brass Plate <span className="block text-[10px] text-neutral-400 font-normal">+ ₹500</span>
                      </span>
                    </label>
                    {hasEngraving && (
                      <div className="mt-3 p-3 bg-white border border-neutral-200/50 rounded-sm flex flex-col gap-3">
                        <input
                          type="text"
                          maxLength={25}
                          value={engravingText}
                          onChange={(e) => setEngravingText(e.target.value)}
                          placeholder="Engraving text (e.g. J.H. 2026)"
                          className="w-full px-3 py-2 border border-neutral-200 text-sm font-sans rounded-sm"
                        />
                        <select
                          value={engravingFont}
                          onChange={(e) => setEngravingFont(e.target.value as any)}
                          className="w-full px-3 py-2 border border-neutral-200 text-sm font-sans bg-white rounded-sm"
                        >
                          <option value="serif">Elegant Serif</option>
                          <option value="sans">Modern Minimalist</option>
                          <option value="script">Artisanal Script</option>
                        </select>
                      </div>
                    )}
                  </div>
                )}

                {/* Gift Packaging (only when enabled alongside customisation) */}
                {allowGiftWrap && (
                  <div>
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hasGiftWrap}
                        onChange={(e) => setHasGiftWrap(e.target.checked)}
                        className="mt-1 rounded border-neutral-300 text-[#A34A38]"
                      />
                      <span className="font-sans text-xs uppercase tracking-wider text-neutral-600 font-medium leading-tight">
                        Luxury Gift Packaging <span className="block text-[10px] text-neutral-400 font-normal">+ ₹300</span>
                      </span>
                    </label>
                    {hasGiftWrap && (
                      <div className="mt-3 p-3 bg-white border border-neutral-200/50 rounded-sm">
                        <textarea
                          value={giftMessage}
                          onChange={(e) => setGiftMessage(e.target.value)}
                          placeholder="Write your gift note..."
                          className="w-full px-3 py-2 border border-neutral-200 text-sm font-sans rounded-sm"
                          rows={2}
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Price Summary */}
                <div className="border-t border-neutral-200 pt-3 flex flex-col gap-1.5 text-xs text-neutral-600">
                  <div className="flex justify-between">
                    <span>Item Price</span>
                    <span>₹{unitDisplayPrice.toLocaleString('en-IN')}</span>
                  </div>
                  {(structuredAddonPrice + finishPrice + engravingPrice + giftPrice) > 0 && (
                    <div className="flex justify-between">
                      <span>Customisation Add-ons</span>
                      <span>+ ₹{(structuredAddonPrice + finishPrice + engravingPrice + giftPrice).toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-neutral-200 pt-2 font-semibold text-sm text-[#1C1C1B]">
                    <span>Total</span>
                    <span>₹{totalPrice.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Independent Special Customer Request (works even when structured customisation is OFF) */}
            {specialRequestConfig && (
              <div className="bg-[#FAF9F7] p-4 md:p-5 border border-neutral-200/70 rounded-sm mb-4 md:mb-6 space-y-2">
                <label className="block font-serif text-base md:text-lg text-[#1C1C1B]">
                  {specialRequestConfig.heading || 'Have a special request?'}
                  {specialRequestConfig.required ? <span className="text-[#A34A38] ml-1">*</span> : null}
                </label>
                {specialRequestConfig.description && (
                  <p className="font-sans text-xs text-[#5a4a3f] leading-relaxed">
                    {specialRequestConfig.description}
                  </p>
                )}
                <textarea
                  rows={3}
                  maxLength={specialRequestConfig.maxLength || 500}
                  value={specialRequestText}
                  onChange={(e) => setSpecialRequestText(e.target.value)}
                  placeholder={specialRequestConfig.placeholder || 'Describe your special request here...'}
                  className="w-full px-3 py-2 border border-neutral-200 text-sm font-sans bg-white focus:outline-none focus:border-[#A34A38] rounded-sm"
                />
                <div className="flex justify-between items-center text-[10px] font-sans text-neutral-400">
                  <span>No extra charge now — studio will review before fulfilment.</span>
                  <span>
                    {specialRequestText.length}/{specialRequestConfig.maxLength || 500}
                  </span>
                </div>
              </div>
            )}

            {/* Add to Cart & Buy Now */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                disabled={isOutOfStock || addToCartMutation.isPending}
                onClick={handleAddToBag}
                className="flex-1 bg-white text-[#1C1C1B] border border-[#1C1C1B] py-4 font-sans text-xs tracking-[0.2em] uppercase cursor-pointer hover:bg-neutral-100 transition-all font-semibold shadow-sm text-center disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
              </button>
              <button
                type="button"
                disabled={isOutOfStock || addToCartMutation.isPending}
                onClick={handleBuyNow}
                className="flex-1 bg-[#1C1C1B] text-[#FAF9F7] border border-[#1C1C1B] py-4 font-sans text-xs tracking-[0.2em] uppercase cursor-pointer hover:bg-neutral-800 transition-all font-semibold shadow-md text-center disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Buy Now
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Story Section - Mobile Optimized */}
      {product.story && (
        <section className="py-16 md:py-20 lg:py-24 px-4 sm:px-6 md:px-16 bg-[#ede6de]">
          <div className="max-w-3xl mx-auto text-center">
            <p className="font-sans text-[10px] md:text-xs tracking-[0.3em] uppercase text-on-secondary-container mb-4 md:mb-6">
              The Story
            </p>
            <p className="font-serif text-xl md:text-2xl lg:text-3xl leading-relaxed text-primary-container italic font-light">
              "{product.story}"
            </p>
          </div>
        </section>
      )}

      {/* Materials / Care & Details */}
      <section className="py-16 md:py-20 lg:py-24 px-4 sm:px-6 md:px-16 bg-inverse-on-surface">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16">
          <div>
            {product.materialsIncluded && product.materialsIncluded.length > 0 ? (
              <>
                <h3 className="font-serif text-2xl md:text-3xl font-light text-[#1C1C1B] mb-6 md:mb-8 border-b border-neutral-200 pb-3 md:pb-4">
                  What&apos;s Included
                </h3>
                <ul className="list-none p-0 flex flex-col gap-3 md:gap-4 mb-8">
                  {product.materialsIncluded.map((mat, i) => (
                    <li key={i} className="flex gap-3 md:gap-4 items-start font-sans text-sm text-[#5a4a3f]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#A34A38] mt-2 flex-shrink-0" />
                      <span className="leading-relaxed">{mat}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}

            <h3 className="font-serif text-2xl md:text-3xl font-light text-[#1C1C1B] mb-6 border-b border-neutral-200 pb-3 md:pb-4">
              Craft &amp; Care
            </h3>
            {(() => {
              const rawCare =
                product.careInstructions ||
                'Crafted in small batches by studio artisans.\nFollow the enclosed garment or textile care guide to preserve colour, texture, and finish.';
              const careBullets = rawCare
                .split(/\r?\n/)
                .map((line) => line.trim().replace(/^[-•*]\s*/, ''))
                .filter(Boolean);
              return (
                <ul className="list-none p-0 flex flex-col gap-3">
                  {careBullets.map((item, i) => (
                    <li key={i} className="flex gap-3 items-start font-sans text-sm text-[#5a4a3f]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#A34A38] mt-2 flex-shrink-0" />
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              );
            })()}
          </div>
          <div>
            <h3 className="font-serif text-2xl md:text-3xl font-light text-[#1C1C1B] mb-6 md:mb-8 border-b border-neutral-200 pb-3 md:pb-4">
              Shipping &amp; Returns
            </h3>
            <p className="font-sans text-sm text-[#5a4a3f] leading-loose mb-4">
              All our materials are sustainably sourced and packaged without plastic. Orders are typically dispatched from our studio within 2–3 business days.
            </p>
            <p className="font-sans text-sm text-[#5a4a3f] leading-loose mb-6">
              We accept returns on unopened craft kits and physical merchandise within 30 days of delivery. Personalized and custom items are final sale.
            </p>
            
            <div className="pt-4 border-t border-neutral-200/80 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
              <Link
                to="/legal?tab=shipping"
                className="inline-flex items-center gap-1.5 font-sans text-xs uppercase tracking-wider text-[#A34A38] hover:text-[#83382a] font-semibold underline underline-offset-4 transition-colors"
              >
                <span>Full Shipping Policy</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
              <span className="hidden sm:inline text-neutral-300">•</span>
              <Link
                to="/legal?tab=returns"
                className="inline-flex items-center gap-1.5 font-sans text-xs uppercase tracking-wider text-[#A34A38] hover:text-[#83382a] font-semibold underline underline-offset-4 transition-colors"
              >
                <span>Full Returns &amp; Exchange Policy</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Reviews Section - Hermès/Aesop premium styling */}
      <section className="py-16 md:py-20 lg:py-24 px-4 sm:px-6 md:px-16 bg-[#f8f3ee] border-t border-neutral-200">
        <div className="max-w-5xl mx-auto">
          <h3 className="font-serif text-3xl font-light text-[#1C1C1B] mb-12 text-center tracking-wide">
            Notes from the Studio
          </h3>

          {reviewsLoading && !reviewsData ? (
            <div className="flex justify-center py-12">
              <div className="relative w-10 h-10">
                <div className="absolute inset-0 rounded-full border border-neutral-200" />
                <div className="absolute inset-0 rounded-full border border-transparent border-t-[#A34A38] animate-spin" />
              </div>
            </div>
          ) : (
            <div className="space-y-12">
              {/* Summary Stats Grid */}
              {reviewsData?.summary && reviewsData.summary.totalReviews > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-b border-neutral-200 pb-10">
                  {/* Rating Score */}
                  <div className="flex flex-col items-center justify-center text-center bg-white p-6 rounded-lg shadow-sm border border-neutral-100">
                    <span className="text-5xl font-serif font-light text-[#1C1C1B]">
                      {reviewsData.summary.averageRating}
                    </span>
                    <div className="flex gap-0.5 my-2">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className={`h-5 w-5 ${i < Math.round(reviewsData.summary.averageRating) ? 'fill-[#A34A38] text-[#A34A38]' : 'text-neutral-300'}`} />
                      ))}
                    </div>
                    <span className="text-xs uppercase tracking-wider text-neutral-400 font-medium">
                      Based on {reviewsData.summary.totalReviews} Maker Reviews
                    </span>
                    {reviewsData.summary.recommendPercentage > 0 && (
                      <span className="mt-3 text-xs bg-[#e8f5e9] text-[#0f9d58] px-2.5 py-1 rounded-full font-semibold">
                        {reviewsData.summary.recommendPercentage}% Recommend this Kit
                      </span>
                    )}
                  </div>

                  {/* Rating Distribution Bars */}
                  <div className="flex flex-col justify-center space-y-2 bg-white p-6 rounded-lg shadow-sm border border-neutral-100">
                    <h4 className="text-xs uppercase tracking-wider font-semibold text-neutral-500 mb-1">Rating Breakdown</h4>
                    {(reviewsData.summary.ratingDistribution || []).map((dist: any) => (
                      <div key={dist.stars} className="flex items-center text-xs text-neutral-600 gap-2">
                        <span className="w-12 font-medium">{dist.stars} Star</span>
                        <div className="flex-1 bg-neutral-100 h-2 rounded-full overflow-hidden">
                          <div className="bg-[#A34A38] h-full rounded-full" style={{ width: `${dist.percentage}%` }} />
                        </div>
                        <span className="w-8 text-right text-neutral-400 font-mono">{dist.percentage}%</span>
                      </div>
                    ))}
                  </div>

                  {/* Attribute Averages */}
                  <div className="flex flex-col justify-center space-y-3 bg-white p-6 rounded-lg shadow-sm border border-neutral-100">
                    <h4 className="text-xs uppercase tracking-wider font-semibold text-neutral-500 mb-1">Craft Attributes</h4>
                    {Object.entries(reviewsData.summary.attributes || {}).map(([key, val]: [string, any]) => {
                      if (!val) return null;
                      const labelMap: Record<string, string> = {
                        quality: 'Material Quality',
                        packaging: 'Packaging Care',
                        value: 'Value for Money',
                        easeOfUse: 'Ease of Learning',
                      };
                      return (
                        <div key={key}>
                          <div className="flex justify-between text-xs font-medium text-neutral-600 mb-1">
                            <span>{labelMap[key] || key}</span>
                            <span className="font-bold">{val}/5</span>
                          </div>
                          <div className="w-full bg-neutral-100 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-[#A34A38] h-full rounded-full" style={{ width: `${(val / 5) * 100}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Photos Gallery */}
              {reviewsData?.mediaGallery && reviewsData.mediaGallery.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs uppercase tracking-wider font-semibold text-neutral-500 flex items-center gap-1">
                    <Image className="h-4 w-4" /> Photos & Videos from Makers
                  </h4>
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {reviewsData.mediaGallery.map((med: any) => (
                      <div key={med.id} className="relative h-20 w-20 rounded-lg overflow-hidden border border-neutral-200 flex-shrink-0 cursor-pointer hover:opacity-90 transition-opacity group">
                        {med.type === 'IMAGE' ? (
                          <img src={med.url} alt="Maker upload" className="h-full w-full object-cover" />
                        ) : (
                          <div className="h-full w-full bg-black/80 flex items-center justify-center">
                            <Play className="h-5 w-5 text-white fill-white" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Toolbar: Filter & Sorting */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 pb-4">
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-neutral-600 cursor-pointer font-sans">
                    <input 
                      type="checkbox" 
                      checked={filterHasMedia} 
                      onChange={(e) => {
                        setFilterHasMedia(e.target.checked);
                        setReviewsPage(1);
                      }}
                      className="accent-[#A34A38] h-4 w-4" 
                    />
                    Only show reviews with photos / videos
                  </label>
                </div>
                <div className="flex items-center gap-2 font-sans">
                  <span className="text-xs text-neutral-400 font-medium font-sans">Sort by</span>
                  <select
                    value={reviewsSort}
                    onChange={(e) => {
                      setReviewsSort(e.target.value);
                      setReviewsPage(1);
                    }}
                    className="bg-transparent text-xs font-semibold text-[#1C1C1B] border-b border-[#1C1C1B] pb-0.5 focus:outline-none cursor-pointer"
                  >
                    <option value="helpful">Most Helpful</option>
                    <option value="newest">Newest</option>
                    <option value="highest">Highest Rated</option>
                    <option value="lowest">Lowest Rated</option>
                  </select>
                </div>
              </div>

              {/* Reviews List */}
              {reviewsData?.reviews && reviewsData.reviews.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
                  {reviewsData.reviews.map((review: any) => (
                    <div key={review.id} className="bg-white p-6 md:p-8 shadow-sm rounded-lg border border-neutral-100 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start gap-4">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 bg-neutral-100 rounded-full flex items-center justify-center text-sm font-medium text-neutral-600 border border-neutral-200">
                              {review.user?.firstName?.charAt(0)}{review.user?.lastName?.charAt(0)}
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-sm text-neutral-800">
                                  {review.user?.firstName} {review.user?.lastName}
                                </span>
                                {review.isVerified && (
                                  <span className="inline-flex items-center gap-0.5 text-[8px] bg-emerald-50 text-emerald-700 border border-emerald-100 px-1 py-0.2 rounded font-bold uppercase tracking-wider">
                                    ✓ Verified Purchase
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] text-neutral-400 font-sans block mt-0.5">
                                {new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                              </span>
                            </div>
                          </div>

                          <div className="flex gap-0.5">
                            {[...Array(5)].map((_, i) => (
                              <span key={i} className={`text-sm ${i < review.rating ? 'text-[#A34A38]' : 'text-neutral-200'}`}>★</span>
                            ))}
                          </div>
                        </div>

                        {/* Title & Comment */}
                        {review.title && <h4 className="font-serif font-bold text-neutral-900 mt-4">"{review.title}"</h4>}
                        <p className="font-sans text-sm leading-relaxed text-[#5a4a3f] mt-2 italic">
                          "{review.comment}"
                        </p>

                        {/* Attribute Badges */}
                        <div className="flex flex-wrap gap-1.5 mt-4 pt-3 border-t border-dashed border-neutral-100">
                          {review.qualityRating && (
                            <span className="text-[9px] bg-neutral-50 border border-neutral-200 text-neutral-600 px-1.5 py-0.5 rounded font-sans">
                              Quality: {review.qualityRating}/5
                            </span>
                          )}
                          {review.packagingRating && (
                            <span className="text-[9px] bg-neutral-50 border border-neutral-200 text-neutral-600 px-1.5 py-0.5 rounded font-sans">
                              Packaging: {review.packagingRating}/5
                            </span>
                          )}
                          {review.valueRating && (
                            <span className="text-[9px] bg-neutral-50 border border-neutral-200 text-neutral-600 px-1.5 py-0.5 rounded font-sans">
                              Value: {review.valueRating}/5
                            </span>
                          )}
                          {review.easeOfUseRating && (
                            <span className="text-[9px] bg-neutral-50 border border-neutral-200 text-neutral-600 px-1.5 py-0.5 rounded font-sans">
                              Easy: {review.easeOfUseRating}/5
                            </span>
                          )}
                          {review.wouldRecommend !== null && (
                            <span className={`text-[9px] border px-1.5 py-0.5 rounded font-sans ${
                              review.wouldRecommend 
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                : 'bg-red-50 border-red-200 text-red-700'
                            }`}>
                              {review.wouldRecommend ? '✔ Recommend' : '✘ No'}
                            </span>
                          )}
                        </div>

                        {/* Maker Photos/Videos */}
                        {review.media && review.media.length > 0 && (
                          <div className="flex gap-2 mt-4 overflow-x-auto pb-1">
                            {review.media.map((med: any) => (
                              <div key={med.id} className="relative h-16 w-16 rounded-lg overflow-hidden border border-neutral-200 flex-shrink-0 cursor-pointer">
                                {med.type === 'IMAGE' ? (
                                  <img src={med.url} alt="Maker review photo" className="h-full w-full object-cover" />
                                ) : (
                                  <div className="h-full w-full bg-black/80 flex items-center justify-center">
                                    <Play className="h-4 w-4 text-white fill-white" />
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Vote helpful row */}
                      <div className="flex items-center gap-4 mt-6 pt-4 border-t border-neutral-100 text-xs text-neutral-400 font-sans">
                        <span>Was this review helpful?</span>
                        <div className="flex gap-2.5">
                          <button
                            onClick={() => handleVoteHelpful(review.id, true)}
                            className="flex items-center gap-1 hover:text-[#A34A38] transition-colors font-semibold"
                          >
                            <ThumbsUp className="h-3.5 w-3.5" />
                            <span>({review.helpfulCount || 0})</span>
                          </button>
                          <button
                            onClick={() => handleVoteHelpful(review.id, false)}
                            className="flex items-center gap-1 hover:text-[#A34A38] transition-colors font-semibold"
                          >
                            <ThumbsDown className="h-3.5 w-3.5" />
                            <span>({review.unhelpfulCount || 0})</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 bg-white rounded-xl border border-neutral-100 shadow-sm">
                  <MessageSquare className="mx-auto h-8 w-8 text-neutral-300 mb-3" />
                  <p className="text-sm font-medium text-neutral-500">No maker reviews yet.</p>
                  <p className="text-xs text-neutral-400 mt-1">Be the first to share your crafting experience after placing an order!</p>
                </div>
              )}

              {/* Pagination Controls */}
              {reviewsData?.pagination && reviewsData.pagination.totalPages > 1 && (
                <div className="flex justify-center items-center gap-2 pt-6 font-sans">
                  <button
                    disabled={reviewsPage === 1}
                    onClick={() => setReviewsPage(prev => Math.max(1, prev - 1))}
                    className="px-3 py-1.5 border border-neutral-200 rounded-md text-xs font-semibold text-neutral-600 hover:bg-neutral-50 transition-colors disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="text-xs font-medium text-neutral-500">
                    Page {reviewsPage} of {reviewsData.pagination.totalPages}
                  </span>
                  <button
                    disabled={reviewsPage === reviewsData.pagination.totalPages}
                    onClick={() => setReviewsPage(prev => prev + 1)}
                    className="px-3 py-1.5 border border-neutral-200 rounded-md text-xs font-semibold text-neutral-600 hover:bg-neutral-50 transition-colors disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Related Products - Consistent Storefront Grid */}
      {relatedProducts.length > 0 && (
        <section className="py-12 md:py-20 lg:py-24 px-4 sm:px-6 md:px-16 bg-inverse-on-surface border-t border-neutral-200">
          <div className="max-w-7xl mx-auto">
            <h3 className="font-serif text-2xl md:text-3xl font-light text-[#1C1C1B] mb-8 md:mb-12 text-center">
              You May Also Like
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 md:gap-6">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}
    </PageContainer>
  );
};

export default ProductDetail;