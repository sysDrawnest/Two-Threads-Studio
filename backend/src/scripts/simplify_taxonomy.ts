import { CatalogDepartment } from '@prisma/client';
import prisma from '../prisma/index';

async function run() {
  console.log('Starting safe taxonomy simplification...');

  const beforeActive = await prisma.category.count({ where: { isActive: true } });
  console.log(`Previous active category count: ${beforeActive}`);

  // ─── 1. MEN: Reduce to 4 top-level categories ──────────────────────────────
  // Keep: Shirts (shirts), Kurtas (men-kurtas), Pants & Trousers (men-pants-trousers), Handkerchiefs (men-handkerchiefs)
  const shirtsCat = await prisma.category.findUnique({ where: { slug: 'shirts' } });
  const handEmbShirts = await prisma.category.findUnique({ where: { slug: 'hand-embroidered-shirts' } });
  if (shirtsCat && handEmbShirts) {
    const moved = await prisma.product.updateMany({
      where: { categoryId: handEmbShirts.id },
      data: { categoryId: shirtsCat.id, department: CatalogDepartment.MEN, productType: 'SHIRT' },
    });
    console.log(`Moved ${moved.count} product(s) from hand-embroidered-shirts -> shirts`);
  }

  // Make Handkerchiefs top-level under MEN
  await prisma.category.updateMany({
    where: { slug: 'men-handkerchiefs' },
    data: { parentId: null, department: CatalogDepartment.MEN, isActive: true },
  });

  const menSlugsToDeactivate = [
    'hand-embroidered-shirts',
    'other-handmade-shirts',
    'men-t-shirts',
    'hand-embroidered-t-shirts',
    'other-handmade-t-shirts',
    'hand-embroidered-kurtas',
    'other-handmade-kurtas',
    'men-knitwear',
    'men-handmade-sweaters',
    'men-handmade-cardigans',
    'men-outerwear',
    'men-handmade-jackets',
    'men-handmade-coats',
    'men-accessories',
    'men-handmade-accessories',
    'men-other-accessories',
  ];

  // ─── 2. KIDS: Reduce to 5 top-level categories ─────────────────────────────
  // Keep: Baby Clothing Sets, Tops, Shirts, Bottomwear, Toys
  await prisma.category.upsert({
    where: { slug: 'kids-baby-clothing-sets' },
    create: {
      name: 'Baby Clothing Sets',
      slug: 'kids-baby-clothing-sets',
      department: CatalogDepartment.KIDS,
      productTypeHint: 'APPAREL',
      isActive: true,
      sortOrder: 20,
    },
    update: { name: 'Baby Clothing Sets', parentId: null, isActive: true },
  });

  // Rename kids-tops-t-shirts -> Tops (slug: kids-tops) if exists, else upsert
  const oldKidsTops = await prisma.category.findUnique({ where: { slug: 'kids-tops-t-shirts' } });
  if (oldKidsTops) {
    await prisma.category.update({
      where: { id: oldKidsTops.id },
      data: { name: 'Tops', slug: 'kids-tops', parentId: null, isActive: true },
    });
  } else {
    await prisma.category.upsert({
      where: { slug: 'kids-tops' },
      create: {
        name: 'Tops',
        slug: 'kids-tops',
        department: CatalogDepartment.KIDS,
        productTypeHint: 'APPAREL',
        isActive: true,
        sortOrder: 21,
      },
      update: { name: 'Tops', parentId: null, isActive: true },
    });
  }

  await prisma.category.upsert({
    where: { slug: 'kids-toys' },
    create: {
      name: 'Toys',
      slug: 'kids-toys',
      department: CatalogDepartment.KIDS,
      productTypeHint: 'GENERAL',
      description: 'Handmade crochet toys and handcrafted children’s toys.',
      isActive: true,
      sortOrder: 24,
    },
    update: { name: 'Toys', parentId: null, isActive: true },
  });

  const kidsSlugsToDeactivate = [
    'kids-dresses',
    'kids-pants',
    'kids-trousers',
    'kids-shorts',
    'kids-skirts',
    'kids-knitwear',
    'kids-sweaters',
    'kids-cardigans',
    'kids-accessories',
    'kids-bags',
    'kids-handkerchiefs',
    'kids-other-handmade-accessories',
  ];

  // ─── 3. CRAFT & DIY: Simplify around Embroidery Kits + active standalone types ─
  // Move kit subcategories back to Embroidery Kits (cat1) so we don't have redundant kit subcategories
  const embKitsCat = await prisma.category.findUnique({ where: { slug: 'embroidery-kits' } });
  if (embKitsCat) {
    for (const kitSubSlug of ['beginner-kits', 'complete-kits', 'themed-kits']) {
      const sub = await prisma.category.findUnique({ where: { slug: kitSubSlug } });
      if (sub) {
        const moved = await prisma.product.updateMany({
          where: { categoryId: sub.id },
          data: { categoryId: embKitsCat.id },
        });
        console.log(`Moved ${moved.count} product(s) from ${kitSubSlug} -> embroidery-kits`);
      }
    }
  }

  // Keep top-level Digital Patterns, Fabric, Tools & Accessories for standalone products
  await prisma.category.updateMany({
    where: { slug: { in: ['digital-patterns', 'craft-fabric', 'other-tools'] } },
    data: { parentId: null, isActive: true },
  });

  const craftSlugsToDeactivate = [
    'beginner-kits',
    'complete-kits',
    'themed-kits',
    'embroidery-hoops',
    'bamboo-hoops',
    'wooden-hoops',
    'decorative-hoops',
    'threads-materials',
    'embroidery-threads',
    'craft-yarn',
    'tools-accessories',
    'craft-needles',
    'craft-scissors',
    'patterns-guides',
    'printed-patterns',
  ];

  // ─── Safely deactivate only categories with 0 assigned products ────────────
  const allToDeactivate = [...menSlugsToDeactivate, ...kidsSlugsToDeactivate, ...craftSlugsToDeactivate];
  let deactivatedCount = 0;

  for (const slug of allToDeactivate) {
    const cat = await prisma.category.findUnique({
      where: { slug },
      include: { _count: { select: { products: true } } },
    });
    if (!cat) continue;
    if (cat._count.products > 0) {
      console.warn(`SKIP deactivate ${cat.name} (${slug}): still has ${cat._count.products} products`);
      continue;
    }
    if (cat.isActive) {
      await prisma.category.update({ where: { id: cat.id }, data: { isActive: false } });
      deactivatedCount++;
    }
  }

  const afterActive = await prisma.category.count({ where: { isActive: true } });
  const totalProducts = await prisma.product.count();
  console.log(`Deactivated ${deactivatedCount} redundant categories.`);
  console.log(`New active category count: ${afterActive}`);
  console.log(`Total products preserved: ${totalProducts}`);
  process.exit(0);
}

run().catch((err) => {
  console.error('Simplification failed:', err);
  process.exit(1);
});
