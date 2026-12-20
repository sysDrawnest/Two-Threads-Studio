import { CatalogDepartment } from '@prisma/client';
import prisma from '../prisma/index';

interface SubCatDef {
  name: string;
  slug: string;
  productTypeHint: string;
  description?: string;
}

interface ParentCatDef {
  name: string;
  slug: string;
  department: CatalogDepartment;
  productTypeHint: string;
  description?: string;
  existingId?: string;
  children: SubCatDef[];
}

const TAXONOMY_TREE: ParentCatDef[] = [
  // ─── A. MEN ────────────────────────────────────────────────────────────────
  {
    name: 'Shirts',
    slug: 'shirts',
    department: CatalogDepartment.MEN,
    productTypeHint: 'SHIRT',
    description: "Hand-embroidered and handmade men's shirts.",
    children: [
      { name: 'Hand-Embroidered Shirts', slug: 'hand-embroidered-shirts', productTypeHint: 'SHIRT' },
      { name: 'Other Handmade Shirts', slug: 'other-handmade-shirts', productTypeHint: 'SHIRT' },
    ],
  },
  {
    name: 'T-shirts',
    slug: 'men-t-shirts',
    department: CatalogDepartment.MEN,
    productTypeHint: 'SHIRT',
    description: "Handmade and hand-embroidered men's T-shirts.",
    children: [
      { name: 'Hand-Embroidered T-shirts', slug: 'hand-embroidered-t-shirts', productTypeHint: 'SHIRT' },
      { name: 'Other Handmade T-shirts', slug: 'other-handmade-t-shirts', productTypeHint: 'SHIRT' },
    ],
  },
  {
    name: 'Kurtas',
    slug: 'men-kurtas',
    department: CatalogDepartment.MEN,
    productTypeHint: 'SHIRT',
    description: "Artisanal men's kurtas.",
    children: [
      { name: 'Hand-Embroidered Kurtas', slug: 'hand-embroidered-kurtas', productTypeHint: 'SHIRT' },
      { name: 'Other Handmade Kurtas', slug: 'other-handmade-kurtas', productTypeHint: 'SHIRT' },
    ],
  },
  {
    name: 'Pants & Trousers',
    slug: 'men-pants-trousers',
    department: CatalogDepartment.MEN,
    productTypeHint: 'APPAREL',
    children: [],
  },
  {
    name: 'Knitwear',
    slug: 'men-knitwear',
    department: CatalogDepartment.MEN,
    productTypeHint: 'SWEATER',
    children: [
      { name: 'Handmade Sweaters', slug: 'men-handmade-sweaters', productTypeHint: 'SWEATER' },
      { name: 'Handmade Cardigans', slug: 'men-handmade-cardigans', productTypeHint: 'SWEATER' },
    ],
  },
  {
    name: 'Outerwear',
    slug: 'men-outerwear',
    department: CatalogDepartment.MEN,
    productTypeHint: 'APPAREL',
    children: [
      { name: 'Handmade Jackets', slug: 'men-handmade-jackets', productTypeHint: 'APPAREL' },
      { name: 'Handmade Coats', slug: 'men-handmade-coats', productTypeHint: 'APPAREL' },
    ],
  },
  {
    name: 'Accessories',
    slug: 'men-accessories',
    department: CatalogDepartment.MEN,
    productTypeHint: 'HANDKERCHIEF',
    children: [
      { name: 'Handkerchiefs', slug: 'men-handkerchiefs', productTypeHint: 'HANDKERCHIEF' },
      { name: 'Handmade Accessories', slug: 'men-handmade-accessories', productTypeHint: 'GENERAL' },
      { name: 'Other Accessories', slug: 'men-other-accessories', productTypeHint: 'GENERAL' },
    ],
  },

  // ─── B. WOMEN (Explicit Handmade Crochet Fashion) ──────────────────────────
  {
    name: 'Crochet Clothing',
    slug: 'crochet-clothing',
    department: CatalogDepartment.WOMEN,
    productTypeHint: 'DRESS',
    description: "Handmade crochet women's fashion crafted by studio artisans.",
    children: [
      { name: 'Crochet Tops & Blouses', slug: 'crochet-tops-blouses', productTypeHint: 'DRESS' },
      { name: 'Crochet Shirts', slug: 'crochet-shirts', productTypeHint: 'SHIRT' },
      { name: 'Crochet One-Piece Dresses', slug: 'crochet-one-piece-dresses', productTypeHint: 'DRESS' },
      { name: 'Crochet Jumpsuits & Rompers', slug: 'crochet-jumpsuits-rompers', productTypeHint: 'DRESS' },
      { name: 'Crochet Skirts', slug: 'crochet-skirts', productTypeHint: 'APPAREL' },
      { name: 'Crochet Pants & Trousers', slug: 'crochet-pants-trousers', productTypeHint: 'APPAREL' },
      { name: 'Crochet Shorts', slug: 'crochet-shorts', productTypeHint: 'APPAREL' },
      { name: 'Crochet Sweaters & Cardigans', slug: 'crochet-sweaters-cardigans', productTypeHint: 'SWEATER' },
      { name: 'Crochet Coats & Jackets', slug: 'crochet-coats-jackets', productTypeHint: 'APPAREL' },
      { name: 'Crochet Swimwear & Beachwear', slug: 'crochet-swimwear-beachwear', productTypeHint: 'BIKINI' },
    ],
  },
  {
    name: "Women's Accessories",
    slug: 'women-accessories',
    department: CatalogDepartment.WOMEN,
    productTypeHint: 'TOTE_BAG',
    description: "Handmade crochet bags, pouches, handkerchiefs and women's accessories.",
    children: [
      { name: 'Handkerchiefs', slug: 'women-handkerchiefs', productTypeHint: 'HANDKERCHIEF' },
      { name: 'Crochet Handbags', slug: 'crochet-handbags', productTypeHint: 'TOTE_BAG' },
      { name: 'Crochet Pouches', slug: 'crochet-pouches', productTypeHint: 'TOTE_BAG' },
      { name: 'Other Handmade Accessories', slug: 'women-other-handmade-accessories', productTypeHint: 'GENERAL' },
    ],
  },

  // ─── C. KIDS ───────────────────────────────────────────────────────────────
  {
    name: 'Tops & T-shirts',
    slug: 'kids-tops-t-shirts',
    department: CatalogDepartment.KIDS,
    productTypeHint: 'APPAREL',
    children: [],
  },
  {
    name: 'Shirts',
    slug: 'kids-shirts',
    department: CatalogDepartment.KIDS,
    productTypeHint: 'SHIRT',
    children: [],
  },
  {
    name: 'Dresses',
    slug: 'kids-dresses',
    department: CatalogDepartment.KIDS,
    productTypeHint: 'DRESS',
    children: [],
  },
  {
    name: 'Bottomwear',
    slug: 'kids-bottomwear',
    department: CatalogDepartment.KIDS,
    productTypeHint: 'APPAREL',
    children: [
      { name: 'Pants', slug: 'kids-pants', productTypeHint: 'APPAREL' },
      { name: 'Trousers', slug: 'kids-trousers', productTypeHint: 'APPAREL' },
      { name: 'Shorts', slug: 'kids-shorts', productTypeHint: 'APPAREL' },
      { name: 'Skirts', slug: 'kids-skirts', productTypeHint: 'APPAREL' },
    ],
  },
  {
    name: 'Knitwear',
    slug: 'kids-knitwear',
    department: CatalogDepartment.KIDS,
    productTypeHint: 'SWEATER',
    children: [
      { name: 'Sweaters', slug: 'kids-sweaters', productTypeHint: 'SWEATER' },
      { name: 'Cardigans', slug: 'kids-cardigans', productTypeHint: 'SWEATER' },
    ],
  },
  {
    name: "Kids' Accessories",
    slug: 'kids-accessories',
    department: CatalogDepartment.KIDS,
    productTypeHint: 'HANDKERCHIEF',
    children: [
      { name: 'Bags', slug: 'kids-bags', productTypeHint: 'TOTE_BAG' },
      { name: 'Handkerchiefs', slug: 'kids-handkerchiefs', productTypeHint: 'HANDKERCHIEF' },
      { name: 'Other Handmade Accessories', slug: 'kids-other-handmade-accessories', productTypeHint: 'GENERAL' },
    ],
  },

  // ─── D. HOME_LIVING (stored as HOME_DECOR enum for zero-downtime compat) ───
  {
    name: 'Textile Décor',
    slug: 'textile-decor',
    department: CatalogDepartment.HOME_DECOR,
    productTypeHint: 'HOME_DECOR',
    children: [
      { name: 'Cushion Covers', slug: 'cushion-covers', productTypeHint: 'HOME_DECOR' },
      { name: 'Table Linen', slug: 'table-linen', productTypeHint: 'HOME_DECOR' },
      { name: 'Fabric Décor', slug: 'fabric-decor', productTypeHint: 'HOME_DECOR' },
    ],
  },
  {
    name: 'Wall Décor',
    slug: 'wall-decor',
    department: CatalogDepartment.HOME_DECOR,
    productTypeHint: 'HOME_DECOR',
    children: [
      { name: 'Macramé Wall Hangings', slug: 'macrame-wall-hangings', productTypeHint: 'HOME_DECOR' },
      { name: 'Crochet Wall Décor', slug: 'crochet-wall-decor', productTypeHint: 'HOME_DECOR' },
      { name: 'Textile Hangings', slug: 'textile-hangings', productTypeHint: 'HOME_DECOR' },
    ],
  },
  {
    name: 'Handmade Bouquets',
    slug: 'handmade-bouquets',
    department: CatalogDepartment.HOME_DECOR,
    productTypeHint: 'HOME_DECOR',
    children: [
      { name: 'Crochet Bouquets', slug: 'crochet-bouquets', productTypeHint: 'HOME_DECOR' },
      { name: 'Yarn Bouquets', slug: 'yarn-bouquets', productTypeHint: 'HOME_DECOR' },
      { name: 'Other Handmade Bouquets', slug: 'other-handmade-bouquets', productTypeHint: 'HOME_DECOR' },
    ],
  },
  {
    name: 'Decorative Accessories',
    slug: 'decorative-accessories',
    department: CatalogDepartment.HOME_DECOR,
    productTypeHint: 'HOME_DECOR',
    children: [
      { name: 'Handmade Decorative Pieces', slug: 'handmade-decorative-pieces', productTypeHint: 'HOME_DECOR' },
      { name: 'Other Home Accessories', slug: 'other-home-accessories', productTypeHint: 'HOME_DECOR' },
    ],
  },

  // ─── E. CRAFT_DIY (stored as CRAFT_SUPPLIES enum for zero-downtime compat) ─
  {
    name: 'Embroidery Kits',
    slug: 'embroidery-kits',
    existingId: 'cat1',
    department: CatalogDepartment.CRAFT_SUPPLIES,
    productTypeHint: 'DIY_KIT',
    description: 'Curated DIY embroidery kits with patterns, threads, hoops, and stitch guides.',
    children: [
      { name: 'Beginner Kits', slug: 'beginner-kits', productTypeHint: 'DIY_KIT' },
      { name: 'Complete Kits', slug: 'complete-kits', productTypeHint: 'DIY_KIT' },
      { name: 'Themed Kits', slug: 'themed-kits', productTypeHint: 'DIY_KIT' },
    ],
  },
  {
    name: 'Embroidery Hoops',
    slug: 'embroidery-hoops',
    department: CatalogDepartment.CRAFT_SUPPLIES,
    productTypeHint: 'EMBROIDERY_HOOP',
    children: [
      { name: 'Bamboo Hoops', slug: 'bamboo-hoops', productTypeHint: 'EMBROIDERY_HOOP' },
      { name: 'Wooden Hoops', slug: 'wooden-hoops', productTypeHint: 'EMBROIDERY_HOOP' },
      { name: 'Decorative Hoops', slug: 'decorative-hoops', productTypeHint: 'EMBROIDERY_HOOP' },
    ],
  },
  {
    name: 'Threads & Materials',
    slug: 'threads-materials',
    department: CatalogDepartment.CRAFT_SUPPLIES,
    productTypeHint: 'GENERAL',
    children: [
      { name: 'Embroidery Threads', slug: 'embroidery-threads', productTypeHint: 'GENERAL' },
      { name: 'Fabric', slug: 'craft-fabric', productTypeHint: 'GENERAL' },
      { name: 'Yarn', slug: 'craft-yarn', productTypeHint: 'GENERAL' },
    ],
  },
  {
    name: 'Tools & Accessories',
    slug: 'tools-accessories',
    department: CatalogDepartment.CRAFT_SUPPLIES,
    productTypeHint: 'GENERAL',
    children: [
      { name: 'Needles', slug: 'craft-needles', productTypeHint: 'GENERAL' },
      { name: 'Scissors', slug: 'craft-scissors', productTypeHint: 'GENERAL' },
      { name: 'Other Tools', slug: 'other-tools', productTypeHint: 'GENERAL' },
    ],
  },
  {
    name: 'Patterns & Guides',
    slug: 'patterns-guides',
    department: CatalogDepartment.CRAFT_SUPPLIES,
    productTypeHint: 'GENERAL',
    children: [
      { name: 'Digital Patterns', slug: 'digital-patterns', productTypeHint: 'GENERAL' },
      { name: 'Printed Patterns', slug: 'printed-patterns', productTypeHint: 'GENERAL' },
    ],
  },

  // ─── F. ART ────────────────────────────────────────────────────────────────
  {
    name: 'Lippan Art',
    slug: 'lippan-art',
    existingId: 'cat3',
    department: CatalogDepartment.ART,
    productTypeHint: 'LIPPAN_ART',
    description: 'Handcrafted Kutch clay-and-mirror Lippan wall art.',
    children: [
      { name: 'Traditional Lippan Art', slug: 'traditional-lippan-art', productTypeHint: 'LIPPAN_ART' },
      { name: 'Contemporary Lippan Art', slug: 'contemporary-lippan-art', productTypeHint: 'LIPPAN_ART' },
      { name: 'Custom Lippan Art', slug: 'custom-lippan-art', productTypeHint: 'LIPPAN_ART' },
    ],
  },
  {
    name: 'Textile Art',
    slug: 'textile-art',
    department: CatalogDepartment.ART,
    productTypeHint: 'HOME_DECOR',
    children: [
      { name: 'Embroidered Art', slug: 'embroidered-art', productTypeHint: 'HOME_DECOR' },
      { name: 'Fabric Art', slug: 'fabric-art', productTypeHint: 'HOME_DECOR' },
    ],
  },
  {
    name: 'Wall Art',
    slug: 'wall-art',
    department: CatalogDepartment.ART,
    productTypeHint: 'HOME_DECOR',
    children: [
      { name: 'Handmade Wall Art', slug: 'handmade-wall-art', productTypeHint: 'HOME_DECOR' },
      { name: 'Framed Art', slug: 'framed-art', productTypeHint: 'HOME_DECOR' },
    ],
  },
  {
    name: 'Artisan Objects',
    slug: 'artisan-objects',
    department: CatalogDepartment.ART,
    productTypeHint: 'GENERAL',
    children: [
      { name: 'Decorative Collectibles', slug: 'decorative-collectibles', productTypeHint: 'GENERAL' },
      { name: 'Limited Editions', slug: 'art-limited-editions', productTypeHint: 'GENERAL' },
    ],
  },
];

const CURATED_COLLECTIONS = [
  { name: 'New Arrivals', slug: 'new-arrivals', description: 'Latest handmade releases from Two Threads Studio.', sortOrder: 1 },
  { name: 'Best Sellers', slug: 'best-sellers', description: 'Most-loved handcrafted pieces.', sortOrder: 2 },
  { name: 'Gift Collection', slug: 'gift-collection', description: 'Thoughtfully curated handmade gifts and boxes.', sortOrder: 3 },
  { name: 'Seasonal Collections', slug: 'seasonal-collections', description: 'Seasonal artisan editions.', sortOrder: 4 },
  { name: 'Crochet Collection', slug: 'crochet-collection', description: 'Handmade crochet fashion, bouquets, and home accents.', sortOrder: 5 },
  { name: 'Handmade Collection', slug: 'handmade-collection', description: 'Small-batch pieces handcrafted by studio artisans.', sortOrder: 6 },
  { name: 'Limited Editions', slug: 'limited-editions', description: 'Small-run collector pieces and bespoke editions.', sortOrder: 7 },
];

const PRODUCT_REASSIGNMENTS: Array<{
  id: string;
  targetSlug: string;
  department: CatalogDepartment;
  productType: string;
  technique?: string;
  additionalCollectionSlugs?: string[];
}> = [
  { id: 'cmxqmudis00012gh5910c5yp8', targetSlug: 'hand-embroidered-shirts', department: CatalogDepartment.MEN, productType: 'SHIRT', technique: 'Hand Embroidery' },
  { id: 'cmt6nnm0y00001vkjsgg06fac', targetSlug: 'men-handkerchiefs', department: CatalogDepartment.MEN, productType: 'HANDKERCHIEF', technique: 'Hand Embroidery' },
  { id: 'prod-p11', targetSlug: 'crochet-bouquets', department: CatalogDepartment.HOME_DECOR, productType: 'HOME_DECOR', technique: 'Crochet', additionalCollectionSlugs: ['crochet-collection'] },
  { id: 'prod-p9', targetSlug: 'macrame-wall-hangings', department: CatalogDepartment.HOME_DECOR, productType: 'HOME_DECOR', technique: 'Macramé' },
  { id: 'prod-p7', targetSlug: 'embroidered-art', department: CatalogDepartment.ART, productType: 'HOME_DECOR', technique: 'Hand Embroidery' },
  { id: 'prod-p8', targetSlug: 'embroidered-art', department: CatalogDepartment.ART, productType: 'HOME_DECOR', technique: 'Hand Embroidery' },
  { id: 'prod-p10', targetSlug: 'embroidered-art', department: CatalogDepartment.ART, productType: 'HOME_DECOR', technique: 'Hand Embroidery' },
  { id: 'cmrxe4f560000vsv5wulk44p1', targetSlug: 'handmade-decorative-pieces', department: CatalogDepartment.HOME_DECOR, productType: 'HOME_DECOR' },
  { id: 'cmrx5cybw0002zkv5e5w12czh', targetSlug: 'cushion-covers', department: CatalogDepartment.HOME_DECOR, productType: 'HOME_DECOR', technique: 'Hand Embroidery' },
  { id: 'cmrx5czk90004zkv5zduiaa46', targetSlug: 'embroidered-art', department: CatalogDepartment.ART, productType: 'HOME_DECOR', technique: 'Hand Embroidery' },
  { id: 'cmrx5d0mj0006zkv5sw2oak5y', targetSlug: 'other-tools', department: CatalogDepartment.CRAFT_SUPPLIES, productType: 'GENERAL' },
  { id: 'cmrx5d33p0008zkv52wv1r8fc', targetSlug: 'embroidered-art', department: CatalogDepartment.ART, productType: 'HOME_DECOR', technique: 'Hand Embroidery', additionalCollectionSlugs: ['gift-collection'] },
  { id: 'prod-p12', targetSlug: 'handmade-decorative-pieces', department: CatalogDepartment.HOME_DECOR, productType: 'GENERAL', additionalCollectionSlugs: ['gift-collection'] },
  { id: 'prod-p2', targetSlug: 'digital-patterns', department: CatalogDepartment.CRAFT_SUPPLIES, productType: 'GENERAL' },
  { id: 'prod-p6', targetSlug: 'digital-patterns', department: CatalogDepartment.CRAFT_SUPPLIES, productType: 'GENERAL' },
  { id: 'prod-p4', targetSlug: 'craft-fabric', department: CatalogDepartment.CRAFT_SUPPLIES, productType: 'GENERAL' },
  { id: 'prod-p1', targetSlug: 'beginner-kits', department: CatalogDepartment.CRAFT_SUPPLIES, productType: 'DIY_KIT' },
  { id: 'cmrx5cwvw0000zkv5zji67af1', targetSlug: 'beginner-kits', department: CatalogDepartment.CRAFT_SUPPLIES, productType: 'DIY_KIT' },
  { id: 'prod-p3', targetSlug: 'complete-kits', department: CatalogDepartment.CRAFT_SUPPLIES, productType: 'DIY_KIT' },
  { id: 'prod-p5', targetSlug: 'themed-kits', department: CatalogDepartment.CRAFT_SUPPLIES, productType: 'DIY_KIT' },
];

const OBSOLETE_CATEGORY_IDS = [
  'cat2', // old Crochet
  'cat4', // old Macramé
  'cat5', // old Handkerchiefs
  'cat6', // old DIY Kits
  'cat7', // old Bouquet
  'cat8', // old Gift Collection
  'cat9', // old Clothing
  'cmxqlo3mx00002gh50ozozxr9', // old Men's Shirts
];

async function run() {
  console.log('Starting safe taxonomy migration...');
  const slugToId = new Map<string, string>();
  let sortIdx = 1;

  // 1. Upsert parent categories & subcategories
  for (const parentDef of TAXONOMY_TREE) {
    let parentRecord = await prisma.category.findUnique({ where: { slug: parentDef.slug } });
    if (!parentRecord && parentDef.existingId) {
      parentRecord = await prisma.category.findUnique({ where: { id: parentDef.existingId } });
    }

    if (parentRecord) {
      parentRecord = await prisma.category.update({
        where: { id: parentRecord.id },
        data: {
          name: parentDef.name,
          slug: parentDef.slug,
          department: parentDef.department,
          parentId: null,
          productTypeHint: parentDef.productTypeHint,
          description: parentDef.description ?? parentRecord.description,
          isActive: true,
          sortOrder: sortIdx++,
        },
      });
    } else {
      parentRecord = await prisma.category.create({
        data: {
          name: parentDef.name,
          slug: parentDef.slug,
          department: parentDef.department,
          parentId: null,
          productTypeHint: parentDef.productTypeHint,
          description: parentDef.description,
          isActive: true,
          sortOrder: sortIdx++,
        },
      });
    }
    slugToId.set(parentDef.slug, parentRecord.id);

    for (const childDef of parentDef.children) {
      let childRecord = await prisma.category.findUnique({ where: { slug: childDef.slug } });
      if (childRecord) {
        childRecord = await prisma.category.update({
          where: { id: childRecord.id },
          data: {
            name: childDef.name,
            department: parentDef.department,
            parentId: parentRecord.id,
            productTypeHint: childDef.productTypeHint,
            description: childDef.description ?? childRecord.description,
            isActive: true,
            sortOrder: sortIdx++,
          },
        });
      } else {
        childRecord = await prisma.category.create({
          data: {
            name: childDef.name,
            slug: childDef.slug,
            department: parentDef.department,
            parentId: parentRecord.id,
            productTypeHint: childDef.productTypeHint,
            description: childDef.description,
            isActive: true,
            sortOrder: sortIdx++,
          },
        });
      }
      slugToId.set(childDef.slug, childRecord.id);
    }
  }
  console.log(`Upserted ${slugToId.size} categories & subcategories.`);

  // 2. Upsert curated collections
  const colSlugToId = new Map<string, string>();
  for (const col of CURATED_COLLECTIONS) {
    const rec = await prisma.collection.upsert({
      where: { slug: col.slug },
      create: {
        name: col.name,
        slug: col.slug,
        description: col.description,
        isActive: true,
        sortOrder: col.sortOrder,
      },
      update: {
        name: col.name,
        description: col.description,
        isActive: true,
      },
    });
    colSlugToId.set(col.slug, rec.id);
  }
  console.log(`Upserted ${colSlugToId.size} curated collections.`);

  // 3. Reassign existing products safely (never deletes any product!)
  let reassignedCount = 0;
  for (const item of PRODUCT_REASSIGNMENTS) {
    const catId = slugToId.get(item.targetSlug);
    if (!catId) {
      console.warn(`Missing target category slug: ${item.targetSlug}`);
      continue;
    }
    const existing = await prisma.product.findUnique({ where: { id: item.id }, select: { id: true, name: true } });
    if (!existing) {
      console.warn(`Product not found (skipping): ${item.id}`);
      continue;
    }

    await prisma.product.update({
      where: { id: item.id },
      data: {
        categoryId: catId,
        department: item.department,
        productType: item.productType,
        ...(item.technique ? { technique: item.technique } : {}),
      },
    });

    if (item.additionalCollectionSlugs?.length) {
      for (const cSlug of item.additionalCollectionSlugs) {
        const colId = colSlugToId.get(cSlug);
        if (colId) {
          await prisma.productAdditionalCollection.upsert({
            where: { productId_collectionId: { productId: item.id, collectionId: colId } },
            create: { productId: item.id, collectionId: colId },
            update: {},
          });
        }
      }
    }
    reassignedCount++;
    console.log(`Reassigned: ${existing.name} -> ${item.targetSlug}`);
  }
  console.log(`Reassigned ${reassignedCount} products.`);

  // 4. Deactivate obsolete legacy categories ONLY if 0 products remain assigned
  for (const obsId of OBSOLETE_CATEGORY_IDS) {
    const obs = await prisma.category.findUnique({
      where: { id: obsId },
      include: { _count: { select: { products: true } } },
    });
    if (!obs) continue;
    if (obs._count.products > 0) {
      console.warn(`SKIP deactivate ${obs.name} (${obsId}): still has ${obs._count.products} products!`);
    } else {
      await prisma.category.update({
        where: { id: obsId },
        data: { isActive: false },
      });
      console.log(`Deactivated obsolete category: ${obs.name} (${obsId})`);
    }
  }

  console.log('Migration complete.');
  process.exit(0);
}

run().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
