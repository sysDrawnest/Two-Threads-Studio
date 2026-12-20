import { CatalogDepartment, ProductStatus, ProductType } from '@prisma/client';
import prisma from '../prisma/index';

const DEMO_WOMEN_PRODUCTS = [
  {
    name: 'Sunlit Daisy Crochet Crop Top',
    slug: 'sunlit-daisy-crochet-crop-top',
    categorySlug: 'crochet-tops-blouses',
    productType: 'DRESS',
    price: 1899,
    comparePrice: 2499,
    shortDescription: 'Hand-crocheted ivory cotton top with delicate daisy motifs.',
    description: 'Crafted by hand in breathable mercerised cotton yarn, this daisy-motif crochet top offers an airy fit perfect for warm days and coastal escapes.',
    image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=800&auto=format&fit=crop',
    attributes: { fit: 'Relaxed', length: 'Cropped', sleeveType: 'Sleeveless', neckline: 'Square', stitchPattern: 'Daisy Granny Square', fabric: '100% Mercerised Cotton', color: 'Warm Ivory' },
    materials: ['Cotton'],
    isFeatured: true,
    isNewArrival: true,
  },
  {
    name: 'Coastal Breeze Open-Weave Crochet Shirt',
    slug: 'coastal-breeze-open-weave-crochet-shirt',
    categorySlug: 'crochet-shirts',
    productType: 'SHIRT',
    price: 2299,
    comparePrice: 2999,
    shortDescription: 'Button-down handmade crochet shirt with breathable lattice weave.',
    description: 'A relaxed button-down silhouette hand-crocheted in soft unbleached cotton yarn with natural coconut shell buttons.',
    image: 'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?q=80&w=800&auto=format&fit=crop',
    attributes: { fit: 'Relaxed Fit', fabric: '100% Combed Cotton', sleeveType: 'Short Sleeve', collarStyle: 'Camp Collar', color: 'Sand' },
    materials: ['Cotton'],
    isFeatured: false,
    isNewArrival: true,
  },
  {
    name: 'Terracotta Bloom Crochet Maxi Dress',
    slug: 'terracotta-bloom-crochet-maxi-dress',
    categorySlug: 'crochet-one-piece-dresses',
    productType: 'DRESS',
    price: 4499,
    comparePrice: 5499,
    shortDescription: 'Floor-length hand-crocheted dress with subtle floral lacework.',
    description: 'Individually crocheted over 35 hours by studio artisans, featuring a flattering A-line drape and breathable cotton lining.',
    image: 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?q=80&w=800&auto=format&fit=crop',
    attributes: { fit: 'A-Line', length: 'Maxi', sleeveType: 'Strappy', neckline: 'V-Neck', stitchPattern: 'Floral Lattice', fabric: 'Organic Cotton Yarn', lining: '100% Cotton Lining', color: 'Terracotta' },
    materials: ['Cotton'],
    isFeatured: true,
    isBestSeller: true,
  },
  {
    name: 'Sage Meadow Crochet Romper',
    slug: 'sage-meadow-crochet-romper',
    categorySlug: 'crochet-jumpsuits-rompers',
    productType: 'DRESS',
    price: 2999,
    comparePrice: null,
    shortDescription: 'Handcrafted sage green crochet romper with adjustable waist tie.',
    description: 'An effortless one-piece silhouette in soft sage cotton yarn designed for weekend lounging and summer travel.',
    image: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?q=80&w=800&auto=format&fit=crop',
    attributes: { fit: 'Relaxed', length: 'Mini', sleeveType: 'Sleeveless', neckline: 'Halter', stitchPattern: 'Open Mesh', fabric: 'Cotton Blend', color: 'Sage' },
    materials: ['Cotton'],
    isNewArrival: true,
  },
  {
    name: 'Heirloom Scallop Crochet Midi Skirt',
    slug: 'heirloom-scallop-crochet-midi-skirt',
    categorySlug: 'crochet-skirts',
    productType: 'APPAREL',
    price: 2699,
    comparePrice: 3299,
    shortDescription: 'Midi-length hand-crocheted skirt with scalloped hem detail.',
    description: 'Finished with a delicate scalloped border and comfortable elasticated drawstring waist, paired with a lightweight cotton slip.',
    image: 'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?q=80&w=800&auto=format&fit=crop',
    attributes: { fit: 'Relaxed', waist: 'High-Rise Drawstring', length: 'Midi', fabric: '100% Cotton Yarn', color: 'Ecru' },
    materials: ['Cotton'],
    isBestSeller: true,
  },
  {
    name: 'Sunset Stripe Crochet Wide-Leg Trousers',
    slug: 'sunset-stripe-crochet-wide-leg-trousers',
    categorySlug: 'crochet-pants-trousers',
    productType: 'APPAREL',
    price: 3199,
    comparePrice: null,
    shortDescription: 'Relaxed wide-leg trousers in warm earthy crochet stripes.',
    description: 'Handcrafted wide-leg trousers featuring breathable openwork panels and warm terracotta, cream, and ochre tones.',
    image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?q=80&w=800&auto=format&fit=crop',
    attributes: { fit: 'Relaxed', waist: 'Elasticated Waist', length: 'Full Length', fabric: 'Cotton Yarn', color: 'Terracotta & Cream' },
    materials: ['Cotton'],
  },
  {
    name: 'Boho Granny Square Crochet Shorts',
    slug: 'boho-granny-square-crochet-shorts',
    categorySlug: 'crochet-shorts',
    productType: 'APPAREL',
    price: 1599,
    comparePrice: 1999,
    shortDescription: 'Playful handmade granny-square shorts with soft cotton lining.',
    description: 'Each square is crocheted by hand and stitched together for a one-of-a-kind artisanal summer staple.',
    image: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?q=80&w=800&auto=format&fit=crop',
    attributes: { fit: 'Relaxed', waist: 'Mid-Rise Drawstring', length: 'Short', fabric: '100% Cotton Yarn', color: 'Cream & Olive' },
    materials: ['Cotton'],
  },
  {
    name: 'Oatmeal Chunky Crochet Cardigan',
    slug: 'oatmeal-chunky-crochet-cardigan',
    categorySlug: 'crochet-sweaters-cardigans',
    productType: 'SWEATER',
    price: 3699,
    comparePrice: 4499,
    shortDescription: 'Cozy hand-crocheted oatmeal cardigan with ribbed cuffs.',
    description: 'Soft, warm, and thoughtfully textured in a chunky cotton-wool blend with wooden buttons.',
    image: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?q=80&w=800&auto=format&fit=crop',
    attributes: { knitType: 'Chunky Hand-Knit', material: 'Cotton-Wool Blend', fit: 'Oversized', color: 'Oatmeal' },
    materials: ['Cotton', 'Wool'],
    isFeatured: true,
    isBestSeller: true,
  },
  {
    name: 'Heritage Motif Crochet Jacket',
    slug: 'heritage-motif-crochet-jacket',
    categorySlug: 'crochet-coats-jackets',
    productType: 'APPAREL',
    price: 4299,
    comparePrice: 5299,
    shortDescription: 'Statement open-front handmade crochet jacket with intricate borders.',
    description: 'Designed as a layering heirloom piece, showcasing tight motif crochet work in natural earth tones.',
    image: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?q=80&w=800&auto=format&fit=crop',
    attributes: { fit: 'Relaxed', length: 'Hip-Length', fabric: 'Organic Cotton Yarn', closure: 'Open Front', color: 'Warm Beige' },
    materials: ['Cotton'],
    isLimitedEdition: true,
  },
  {
    name: 'Sunbaked Sand Crochet Bikini Set',
    slug: 'sunbaked-sand-crochet-bikini-set',
    categorySlug: 'crochet-swimwear-beachwear',
    productType: 'BIKINI',
    price: 2499,
    comparePrice: 3199,
    shortDescription: 'Two-piece hand-crocheted swimwear set with adjustable tie straps.',
    description: 'Made from quick-dry cotton-elastane blend yarn with soft inner lining and wooden bead accents.',
    image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?q=80&w=800&auto=format&fit=crop',
    attributes: { swimwearStyle: 'Two-Piece Crochet Set', bottomStyle: 'Tie-Side', stitchPattern: 'Tight Shell Stitch', fabric: 'Quick-Dry Cotton-Elastane', fit: 'Adjustable Tie', lining: 'Fully Lined', color: 'Sand' },
    materials: ['Cotton'],
    isNewArrival: true,
  },
];

async function main() {
  let created = 0;
  let skipped = 0;

  for (const item of DEMO_WOMEN_PRODUCTS) {
    const cat = await prisma.category.findUnique({ where: { slug: item.categorySlug } });
    if (!cat) {
      console.warn(`Category not found for ${item.name}: ${item.categorySlug}`);
      continue;
    }

    const existing = await prisma.product.findUnique({ where: { slug: item.slug } });
    if (existing) {
      console.log(`Already exists (skipping): ${item.name}`);
      skipped++;
      continue;
    }

    await prisma.product.create({
      data: {
        name: item.name,
        slug: item.slug,
        shortDescription: item.shortDescription,
        description: item.description,
        categoryId: cat.id,
        department: CatalogDepartment.WOMEN,
        productType: item.productType,
        type: ProductType.PHYSICAL,
        status: ProductStatus.ACTIVE,
        price: item.price,
        comparePrice: item.comparePrice ?? undefined,
        stockQuantity: 10,
        isHandmade: true,
        isSustainable: true,
        isFeatured: Boolean(item.isFeatured),
        isNewArrival: Boolean(item.isNewArrival),
        isBestSeller: Boolean(item.isBestSeller),
        isLimitedEdition: Boolean(item.isLimitedEdition),
        technique: 'Crochet',
        materials: item.materials,
        attributes: item.attributes,
        ogImageUrl: item.image,
        images: {
          create: [{ url: item.image, altText: item.name, isPrimary: true, sortOrder: 0 }],
        },
        variants: {
          create: [
            { name: 'Size', value: 'S', priceAdjustment: 0, stockQuantity: 4, isActive: true },
            { name: 'Size', value: 'M', priceAdjustment: 0, stockQuantity: 4, isActive: true },
            { name: 'Size', value: 'L', priceAdjustment: 0, stockQuantity: 2, isActive: true },
          ],
        },
      },
    });
    created++;
    console.log(`Created: ${item.name} -> ${item.categorySlug}`);
  }

  console.log(`Done. Created: ${created}, Skipped: ${skipped}`);
  process.exit(0);
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
