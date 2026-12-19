import { AttributeFieldDefinition, CatalogDepartment, Category, CustomizationOptionConfig } from '../types/product';

/**
 * Six canonical primary storefront departments.
 * Legacy DB values (HOME_DECOR, CRAFT_SUPPLIES, UNISEX, OTHER) are normalized
 * via `normalizeDepartmentKey` for zero-downtime backward compatibility.
 */
export type CanonicalDepartment =
  | 'MEN'
  | 'WOMEN'
  | 'KIDS'
  | 'HOME_LIVING'
  | 'CRAFT_DIY'
  | 'ART';

export const CATALOG_DEPARTMENTS: Array<{
  value: CanonicalDepartment;
  dbValue: CatalogDepartment;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    value: 'MEN',
    dbValue: CatalogDepartment.MEN,
    label: "Men's Handmade Clothing & Accessories",
    shortLabel: 'Men',
    description: 'Hand-embroidered shirts, T-shirts, kurtas, trousers, knitwear, outerwear & handkerchiefs',
  },
  {
    value: 'WOMEN',
    dbValue: CatalogDepartment.WOMEN,
    label: "Women's Crochet Fashion & Accessories",
    shortLabel: 'Women',
    description: 'Handmade crochet clothing, swimwear & beachwear, plus handcrafted accessories',
  },
  {
    value: 'KIDS',
    dbValue: CatalogDepartment.KIDS,
    label: "Kids' Handmade Collection",
    shortLabel: 'Kids',
    description: "Handmade children's garments, knitwear & accessories",
  },
  {
    value: 'HOME_LIVING',
    dbValue: CatalogDepartment.HOME_DECOR,
    label: 'Home & Living',
    shortLabel: 'Home & Living',
    description: 'Textile décor, wall décor, macramé, crochet bouquets & decorative pieces',
  },
  {
    value: 'CRAFT_DIY',
    dbValue: CatalogDepartment.CRAFT_SUPPLIES,
    label: 'Craft & DIY',
    shortLabel: 'Craft & DIY',
    description: 'Embroidery kits, hoops, threads, fabrics, tools & patterns',
  },
  {
    value: 'ART',
    dbValue: CatalogDepartment.ART,
    label: 'Art',
    shortLabel: 'Art',
    description: 'Lippan art, embroidered textile art, wall art & artisan collectibles',
  },
];

export const DEPARTMENT_LABEL_MAP: Record<string, string> = {
  ...Object.fromEntries(CATALOG_DEPARTMENTS.map((d) => [d.value, d.shortLabel])),
  HOME_DECOR: 'Home & Living',
  CRAFT_SUPPLIES: 'Craft & DIY',
  UNISEX: 'Unisex',
  OTHER: 'Other',
};

/** Maps legacy database department values to the 6 canonical storefront departments */
export function normalizeDepartmentKey(raw?: string | null): CanonicalDepartment | 'OTHER' {
  if (!raw) return 'OTHER';
  const upper = raw.toUpperCase();
  if (upper === 'MEN') return 'MEN';
  if (upper === 'WOMEN') return 'WOMEN';
  if (upper === 'KIDS') return 'KIDS';
  if (upper === 'HOME_LIVING' || upper === 'HOME_DECOR') return 'HOME_LIVING';
  if (upper === 'CRAFT_DIY' || upper === 'CRAFT_SUPPLIES') return 'CRAFT_DIY';
  if (upper === 'ART') return 'ART';
  return 'OTHER';
}

/** Maps canonical UI department keys to DB-safe enum values */
export function toDbDepartment(raw?: string | null): CatalogDepartment {
  const norm = normalizeDepartmentKey(raw);
  if (norm === 'HOME_LIVING') return CatalogDepartment.HOME_DECOR;
  if (norm === 'CRAFT_DIY') return CatalogDepartment.CRAFT_SUPPLIES;
  if (norm === 'MEN') return CatalogDepartment.MEN;
  if (norm === 'WOMEN') return CatalogDepartment.WOMEN;
  if (norm === 'KIDS') return CatalogDepartment.KIDS;
  if (norm === 'ART') return CatalogDepartment.ART;
  return CatalogDepartment.OTHER;
}

// ─── Separated Classification Concepts (Phase 4) ──────────────────────────────

export const CRAFT_TECHNIQUES: readonly string[] = [
  'Crochet',
  'Hand Embroidery',
  'Machine Embroidery',
  'Macramé',
  'Knitting',
  'Weaving',
  'Lippan',
  'Other',
];

export const PRODUCT_MATERIALS: readonly string[] = [
  'Cotton',
  'Wool',
  'Acrylic Yarn',
  'Linen',
  'Silk',
  'Bamboo',
  'Wood',
  'Clay',
  'Mixed Materials',
  'Other',
];

export const PRODUCT_AUDIENCES: readonly string[] = [
  'MEN',
  'WOMEN',
  'KIDS',
  'UNISEX',
];

export const CURATED_COLLECTIONS: Array<{
  slug: string;
  label: string;
  description: string;
  isRuleBased?: boolean;
}> = [
  { slug: 'new-arrivals', label: 'New Arrivals', description: 'Latest handcrafted releases', isRuleBased: true },
  { slug: 'best-sellers', label: 'Best Sellers', description: 'Most-loved studio pieces', isRuleBased: true },
  { slug: 'gift-collection', label: 'Gift Collection', description: 'Curated handmade gifts & boxes' },
  { slug: 'seasonal-collections', label: 'Seasonal Collections', description: 'Limited seasonal editions' },
  { slug: 'crochet-collection', label: 'Crochet Collection', description: 'Handmade crochet fashion, bouquets & décor' },
  { slug: 'handmade-collection', label: 'Handmade Collection', description: 'Small-batch artisan-made pieces', isRuleBased: true },
  { slug: 'limited-editions', label: 'Limited Editions', description: 'Small-run collector editions' },
];

/**
 * Proposed Category Hierarchy Blueprint for Admin reference.
 * Categories are managed dynamically in Admin; do not auto-publish empty categories.
 */
export const PROPOSED_CATEGORY_HIERARCHY: Record<
  CanonicalDepartment,
  Array<{ name: string; productTypeHint?: string; children: string[] }>
> = {
  MEN: [
    { name: 'Shirts', productTypeHint: 'SHIRT', children: ['Hand-Embroidered Shirts', 'Other Handmade Shirts'] },
    { name: 'T-shirts', productTypeHint: 'SHIRT', children: ['Hand-Embroidered T-shirts', 'Other Handmade T-shirts'] },
    { name: 'Kurtas', productTypeHint: 'SHIRT', children: ['Hand-Embroidered Kurtas', 'Other Handmade Kurtas'] },
    { name: 'Pants & Trousers', productTypeHint: 'APPAREL', children: [] },
    { name: 'Knitwear', productTypeHint: 'SWEATER', children: ['Handmade Sweaters', 'Handmade Cardigans'] },
    { name: 'Outerwear', productTypeHint: 'APPAREL', children: ['Handmade Jackets', 'Handmade Coats'] },
    { name: 'Accessories', productTypeHint: 'HANDKERCHIEF', children: ['Handkerchiefs', 'Handmade Accessories', 'Other Accessories'] },
  ],
  WOMEN: [
    {
      name: 'Crochet Clothing',
      productTypeHint: 'DRESS',
      children: [
        'Crochet Tops & Blouses',
        'Crochet Shirts',
        'Crochet One-Piece Dresses',
        'Crochet Jumpsuits & Rompers',
        'Crochet Skirts',
        'Crochet Pants & Trousers',
        'Crochet Shorts',
        'Crochet Sweaters & Cardigans',
        'Crochet Coats & Jackets',
        'Crochet Swimwear & Beachwear',
      ],
    },
    {
      name: 'Accessories',
      productTypeHint: 'TOTE_BAG',
      children: ['Handkerchiefs', 'Crochet Handbags', 'Crochet Pouches', 'Other Handmade Accessories'],
    },
  ],
  KIDS: [
    { name: 'Tops & T-shirts', productTypeHint: 'APPAREL', children: [] },
    { name: 'Shirts', productTypeHint: 'SHIRT', children: [] },
    { name: 'Dresses', productTypeHint: 'DRESS', children: [] },
    { name: 'Bottomwear', productTypeHint: 'APPAREL', children: ['Pants', 'Trousers', 'Shorts', 'Skirts'] },
    { name: 'Knitwear', productTypeHint: 'SWEATER', children: ['Sweaters', 'Cardigans'] },
    { name: 'Accessories', productTypeHint: 'HANDKERCHIEF', children: ['Bags', 'Handkerchiefs', 'Other Handmade Accessories'] },
  ],
  HOME_LIVING: [
    { name: 'Textile Décor', productTypeHint: 'HOME_DECOR', children: ['Cushion Covers', 'Table Linen', 'Fabric Décor'] },
    { name: 'Wall Décor', productTypeHint: 'HOME_DECOR', children: ['Macramé Wall Hangings', 'Crochet Wall Décor', 'Textile Hangings'] },
    { name: 'Handmade Bouquets', productTypeHint: 'HOME_DECOR', children: ['Crochet Bouquets', 'Yarn Bouquets', 'Other Handmade Bouquets'] },
    { name: 'Decorative Accessories', productTypeHint: 'HOME_DECOR', children: ['Handmade Decorative Pieces', 'Other Home Accessories'] },
  ],
  CRAFT_DIY: [
    { name: 'Embroidery Kits', productTypeHint: 'DIY_KIT', children: ['Beginner Kits', 'Complete Kits', 'Themed Kits'] },
    { name: 'Embroidery Hoops', productTypeHint: 'EMBROIDERY_HOOP', children: ['Bamboo Hoops', 'Wooden Hoops', 'Decorative Hoops'] },
    { name: 'Threads & Materials', productTypeHint: 'GENERAL', children: ['Embroidery Threads', 'Fabric', 'Yarn'] },
    { name: 'Tools & Accessories', productTypeHint: 'GENERAL', children: ['Needles', 'Scissors', 'Other Tools'] },
    { name: 'Patterns & Guides', productTypeHint: 'GENERAL', children: ['Digital Patterns', 'Printed Patterns'] },
  ],
  ART: [
    { name: 'Lippan Art', productTypeHint: 'LIPPAN_ART', children: ['Traditional Lippan Art', 'Contemporary Lippan Art', 'Custom Lippan Art'] },
    { name: 'Textile Art', productTypeHint: 'HOME_DECOR', children: ['Embroidered Art', 'Fabric Art'] },
    { name: 'Wall Art', productTypeHint: 'HOME_DECOR', children: ['Handmade Wall Art', 'Framed Art'] },
    { name: 'Artisan Objects', productTypeHint: 'GENERAL', children: ['Decorative Collectibles', 'Limited Editions'] },
  ],
};

// ─── Product Type Templates (Separate from Categories — Phase 5) ──────────────

export interface ProductTypeTemplate {
  key: string;
  label: string;
  description: string;
  defaultDepartment: CatalogDepartment;
  supportsVariants: boolean;
  suggestedVariantAxes: Array<{ name: string; presets: string[] }>;
  fields: AttributeFieldDefinition[];
  suggestedCustomizations?: CustomizationOptionConfig[];
}

export const PRODUCT_TYPE_TEMPLATES: Record<string, ProductTypeTemplate> = {
  SHIRT: {
    key: 'SHIRT',
    label: 'Shirts, T-Shirts & Kurtas',
    description: 'Hand-embroidered or handmade upperwear (sizes, fit, fabric, sleeve style)',
    defaultDepartment: CatalogDepartment.MEN,
    supportsVariants: true,
    suggestedVariantAxes: [
      { name: 'Size', presets: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
      { name: 'Colour', presets: ['Warm Ivory', 'Charcoal', 'Sage', 'Indigo', 'Sand'] },
    ],
    fields: [
      { key: 'fit', label: 'Fit', type: 'select', options: ['Regular Fit', 'Relaxed Fit', 'Tailored Fit', 'Oversized'] },
      { key: 'fabric', label: 'Fabric', type: 'text', placeholder: 'e.g. 100% European Linen / Organic Cotton' },
      { key: 'sleeveType', label: 'Sleeve Type', type: 'select', options: ['Full Sleeve', 'Half Sleeve', 'Short Sleeve', 'Three-Quarter Sleeve', 'Sleeveless'] },
      { key: 'collarStyle', label: 'Collar / Neckline', type: 'text', placeholder: 'e.g. Mandarin Collar / Camp Collar / Crew Neck' },
      { key: 'color', label: 'Primary Colour', type: 'text', placeholder: 'e.g. Warm Ivory / Indigo' },
      { key: 'sizeGuide', label: 'Sizes Offered', type: 'text', placeholder: 'e.g. S, M, L, XL' },
    ],
    suggestedCustomizations: [
      {
        id: 'embroidered_initials',
        label: 'Add Embroidered Initials / Name',
        type: 'text',
        price: 350,
        required: false,
        maxLength: 20,
        placeholder: 'e.g. A.M. or full name',
      },
    ],
  },
  DRESS: {
    key: 'DRESS',
    label: 'Crochet Dresses, Tops & One-Piece',
    description: 'Handmade crochet dresses, tops, rompers & skirts (fit, length, stitch pattern)',
    defaultDepartment: CatalogDepartment.WOMEN,
    supportsVariants: true,
    suggestedVariantAxes: [
      { name: 'Size', presets: ['XS', 'S', 'M', 'L', 'XL'] },
      { name: 'Colour', presets: ['Ivory', 'Terracotta', 'Olive', 'Black'] },
    ],
    fields: [
      { key: 'fit', label: 'Fit', type: 'select', options: ['Relaxed', 'A-Line', 'Fitted', 'Tailored', 'Flowy'] },
      { key: 'length', label: 'Garment Length', type: 'select', options: ['Mini', 'Knee-Length', 'Midi', 'Maxi', 'Cropped'] },
      { key: 'sleeveType', label: 'Sleeve Style', type: 'select', options: ['Sleeveless', 'Strappy', 'Short Sleeve', 'Full Sleeve', 'Bell Sleeve'] },
      { key: 'neckline', label: 'Neckline', type: 'text', placeholder: 'e.g. Halter / Square / V-Neck' },
      { key: 'stitchPattern', label: 'Crochet Stitch Pattern', type: 'text', placeholder: 'e.g. Granny Square / Open Mesh / Scallop' },
      { key: 'fabric', label: 'Yarn / Material', type: 'text', placeholder: 'e.g. 100% Mercerised Cotton' },
      { key: 'lining', label: 'Lining', type: 'text', placeholder: 'e.g. 100% Cotton Lining / Unlined' },
      { key: 'color', label: 'Primary Colour', type: 'text', placeholder: 'e.g. Terracotta Rose' },
    ],
  },
  BIKINI: {
    key: 'BIKINI',
    label: 'Crochet Swimwear & Beachwear',
    description: 'Handmade crochet swimwear sets & resort wear (top/bottom style, lining, coverage)',
    defaultDepartment: CatalogDepartment.WOMEN,
    supportsVariants: true,
    suggestedVariantAxes: [
      { name: 'Size', presets: ['XS', 'S', 'M', 'L', 'XL'] },
      { name: 'Colour', presets: ['Sand', 'Espresso', 'Terracotta', 'Black'] },
    ],
    fields: [
      { key: 'swimwearStyle', label: 'Top / Set Style', type: 'select', options: ['Triangle Bikini', 'Two-Piece Crochet Set', 'High-Waisted Set', 'One-Piece Swimsuit', 'Crochet Resort Set'] },
      { key: 'bottomStyle', label: 'Bottom Style', type: 'text', placeholder: 'e.g. Tie-Side / High-Waisted / Cheeky' },
      { key: 'stitchPattern', label: 'Crochet Stitch Pattern', type: 'text', placeholder: 'e.g. Tight Cotton Weave / Shell Stitch' },
      { key: 'fabric', label: 'Yarn / Material', type: 'text', placeholder: 'e.g. Quick-Dry Cotton-Elastane Blend' },
      { key: 'fit', label: 'Coverage', type: 'select', options: ['Minimal Coverage', 'Moderate Coverage', 'Full Coverage', 'Adjustable Tie'] },
      { key: 'lining', label: 'Lining / Padding', type: 'select', options: ['Fully Lined', 'Removable Pads', 'Lightly Lined', 'Unlined'] },
      { key: 'color', label: 'Colour', type: 'text', placeholder: 'e.g. Sunbaked Sand' },
    ],
  },
  SWEATER: {
    key: 'SWEATER',
    label: 'Sweaters, Cardigans & Knitwear',
    description: 'Handmade crochet, knit or embroidered knitwear (knit gauge, yarn material)',
    defaultDepartment: CatalogDepartment.WOMEN,
    supportsVariants: true,
    suggestedVariantAxes: [
      { name: 'Size', presets: ['S', 'M', 'L', 'XL'] },
      { name: 'Colour', presets: ['Oatmeal', 'Charcoal', 'Moss'] },
    ],
    fields: [
      { key: 'knitType', label: 'Knit / Crochet Type', type: 'select', options: ['Chunky Hand-Knit', 'Fine Gauge', 'Cable Knit', 'Crochet Knit', 'Granny Square'] },
      { key: 'material', label: 'Yarn / Material', type: 'text', placeholder: 'e.g. Organic Combed Cotton / Merino Blend' },
      { key: 'fit', label: 'Fit', type: 'select', options: ['Relaxed Fit', 'Boxy / Cropped', 'Classic Fit', 'Oversized'] },
      { key: 'color', label: 'Primary Colour', type: 'text', placeholder: 'e.g. Oatmeal' },
    ],
  },
  APPAREL: {
    key: 'APPAREL',
    label: 'General Handmade Apparel / Bottomwear',
    description: 'Trousers, shorts, skirts, jackets & children’s garments',
    defaultDepartment: CatalogDepartment.MEN,
    supportsVariants: true,
    suggestedVariantAxes: [
      { name: 'Size', presets: ['XS', 'S', 'M', 'L', 'XL'] },
      { name: 'Colour', presets: ['Ivory', 'Charcoal', 'Indigo'] },
    ],
    fields: [
      { key: 'fit', label: 'Fit', type: 'select', options: ['Regular', 'Relaxed', 'Tailored', 'Oversized'] },
      { key: 'waist', label: 'Waist / Rise', type: 'text', placeholder: 'e.g. Mid-Rise / Elasticated Waist' },
      { key: 'length', label: 'Length', type: 'text', placeholder: 'e.g. Full Length / Knee-Length' },
      { key: 'fabric', label: 'Fabric / Yarn', type: 'text', placeholder: 'e.g. Organic Cotton / Handloom Linen' },
      { key: 'closure', label: 'Closure', type: 'text', placeholder: 'e.g. Button & Zip / Drawstring' },
      { key: 'pocketDetails', label: 'Pocket Details', type: 'text', placeholder: 'e.g. 2 Side Pockets' },
      { key: 'color', label: 'Primary Colour', type: 'text', placeholder: 'e.g. Charcoal' },
    ],
  },
  LIPPAN_ART: {
    key: 'LIPPAN_ART',
    label: 'Lippan Art & Wall Art',
    description: 'Clay-mirror wall art & framed textile art (dimensions, frame, display method)',
    defaultDepartment: CatalogDepartment.ART,
    supportsVariants: true,
    suggestedVariantAxes: [
      { name: 'Size', presets: ['12 × 12 inches', '18 × 18 inches', '24 × 24 inches'] },
    ],
    fields: [
      { key: 'artworkDimensions', label: 'Artwork Dimensions', type: 'text', placeholder: 'e.g. 18 × 18 inches' },
      { key: 'material', label: 'Primary Material', type: 'text', placeholder: 'e.g. Natural Kutch Clay, Glass Mirrors & Seasoned MDF' },
      { key: 'frameType', label: 'Frame Type', type: 'select', options: ['Frameless Edge-Finished', 'Natural Teak Frame', 'Walnut Shadowbox Frame', 'Raw Wood Frame'] },
      { key: 'colorPalette', label: 'Colour Palette', type: 'text', placeholder: 'e.g. Chalk White, Terracotta & Antique Gold' },
      { key: 'mountingMethod', label: 'Mounting / Display Method', type: 'select', options: ['Wall Hook / D-Ring Ready', 'Keyhole Slot', 'Tabletop Easel Included', 'Frameless Hanging Loop'] },
    ],
  },
  HOME_DECOR: {
    key: 'HOME_DECOR',
    label: 'Home Décor, Macramé & Bouquets',
    description: 'Wall hangings, cushion covers, crochet/yarn bouquets & decorative pieces',
    defaultDepartment: CatalogDepartment.HOME_DECOR,
    supportsVariants: true,
    suggestedVariantAxes: [
      { name: 'Size', presets: ['Small', 'Medium', 'Large'] },
      { name: 'Colour', presets: ['Natural Ecru', 'Terracotta', 'Sage'] },
    ],
    fields: [
      { key: 'dimensions', label: 'Dimensions', type: 'text', placeholder: 'e.g. 24 × 36 inches / 14 in height' },
      { key: 'material', label: 'Material / Yarn', type: 'text', placeholder: 'e.g. Unbleached Cotton Cord / Mercerised Yarn' },
      { key: 'colorPalette', label: 'Colour Palette', type: 'text', placeholder: 'e.g. Warm Sunset / Natural Ecru' },
      { key: 'flowerType', label: 'Flower Type (Bouquets)', type: 'text', placeholder: 'e.g. Sunflower, Tulip & Daisy' },
      { key: 'flowerCount', label: 'Number of Flowers (Bouquets)', type: 'text', placeholder: 'e.g. 5 Stems' },
      { key: 'wrapping', label: 'Wrapping (Bouquets)', type: 'text', placeholder: 'e.g. Kraft Paper & Satin Ribbon' },
      { key: 'displayMethod', label: 'Placement / Display', type: 'text', placeholder: 'e.g. Wall-mounted wooden dowel / Vase ready' },
    ],
  },
  EMBROIDERY_HOOP: {
    key: 'EMBROIDERY_HOOP',
    label: 'Embroidery Hoops (Hardware / Display)',
    description: 'Standalone embroidery hoops (diameter, wood, finish)',
    defaultDepartment: CatalogDepartment.CRAFT_SUPPLIES,
    supportsVariants: true,
    suggestedVariantAxes: [
      { name: 'Hoop Diameter', presets: ['4 inch', '6 inch', '8 inch', '10 inch', '12 inch'] },
      { name: 'Finish', presets: ['Natural Bamboo', 'Beechwood', 'Walnut Stain'] },
    ],
    fields: [
      { key: 'hoopDiameter', label: 'Hoop Diameter', type: 'select', options: ['4 inch', '5 inch', '6 inch', '7 inch', '8 inch', '10 inch', '12 inch'] },
      { key: 'material', label: 'Wood / Material', type: 'select', options: ['Bamboo', 'German Beechwood', 'Walnut Wood', 'Flexi-Rubber Woodgrain'] },
      { key: 'finish', label: 'Surface Finish', type: 'select', options: ['Natural Matte', 'Hand-Sanded Smooth', 'Dark Walnut Stain', 'Clear Satin Seal'] },
      { key: 'hardware', label: 'Tension Hardware', type: 'text', placeholder: 'e.g. Solid Brass Adjustment Screw' },
    ],
  },
  DIY_KIT: {
    key: 'DIY_KIT',
    label: 'DIY Embroidery Kit',
    description: 'Self-stitching craft kits (included hoop, threads, fabric, needles & optional skill level)',
    defaultDepartment: CatalogDepartment.CRAFT_SUPPLIES,
    supportsVariants: false,
    suggestedVariantAxes: [
      { name: 'Edition', presets: ['Standard Kit', 'Gift Box Edition'] },
    ],
    fields: [
      { key: 'includedHoopSize', label: 'Included Hoop Size', type: 'text', placeholder: 'e.g. 8-inch Bamboo Hoop' },
      { key: 'includedThreads', label: 'Included Thread Colours', type: 'text', placeholder: 'e.g. 12 Stranded Cotton Skeins' },
      { key: 'fabricType', label: 'Fabric Included', type: 'text', placeholder: 'e.g. Pre-printed 100% Organic Cotton Linen' },
      { key: 'printedDesign', label: 'Printed Pattern Included', type: 'select', options: ['Yes — Pre-printed on Fabric', 'Yes — Transfer Pattern Sheet', 'No — Blank Practice Cloth'] },
      { key: 'accessoriesIncluded', label: 'Needles & Accessories', type: 'text', placeholder: 'e.g. 2 Embroidery Needles & Threader' },
      { key: 'instructionsIncluded', label: 'Printed Stitch Guide Included', type: 'select', options: ['Yes — Illustrated Booklet', 'Yes — Step-by-Step Card', 'No'] },
      { key: 'recommendedFor', label: 'Skill Level (Optional)', type: 'select', options: ['Beginner Friendly', 'Intermediate Makers', 'Experienced Stitchers', 'All Skill Levels'] },
    ],
    suggestedCustomizations: [
      {
        id: 'hoopFinish',
        label: 'Upgrade Kit Hoop Finish',
        type: 'select',
        price: 0,
        choices: [
          { label: 'Standard Bamboo Hoop', value: 'bamboo', price: 0 },
          { label: 'Premium Walnut Hoop (+₹500)', value: 'walnut', price: 500 },
        ],
      },
    ],
  },
  HANDKERCHIEF: {
    key: 'HANDKERCHIEF',
    label: 'Handkerchiefs & Pocket Squares',
    description: 'Woven cotton/linen handkerchiefs (dimensions, weave, edge finish)',
    defaultDepartment: CatalogDepartment.MEN,
    supportsVariants: true,
    suggestedVariantAxes: [
      { name: 'Colour', presets: ['Ivory', 'Pure White', 'Blush', 'Sage'] },
      { name: 'Pack', presets: ['Single', 'Set of 2', 'Set of 4'] },
    ],
    fields: [
      { key: 'dimensions', label: 'Dimensions', type: 'text', placeholder: 'e.g. 12 × 12 inches' },
      { key: 'fabric', label: 'Fabric', type: 'text', placeholder: 'e.g. 100% Fine Mulmul Cotton / Belgian Linen' },
      { key: 'edgeFinish', label: 'Edge Finish', type: 'select', options: ['Hand-Rolled Hem', 'Scalloped Stitch', 'Picot Edge', 'Classic Folded Hem'] },
      { key: 'color', label: 'Primary Colour', type: 'text', placeholder: 'e.g. Natural Ivory' },
    ],
    suggestedCustomizations: [
      {
        id: 'monogram_text',
        label: 'Custom Embroidered Name / Monogram',
        type: 'text',
        price: 350,
        maxLength: 24,
        placeholder: 'e.g. R.K. or wedding date',
      },
    ],
  },
  TOTE_BAG: {
    key: 'TOTE_BAG',
    label: 'Crochet Bags, Handbags & Pouches',
    description: 'Handmade carry goods & textile pouches (dimensions, material, capacity, closure)',
    defaultDepartment: CatalogDepartment.WOMEN,
    supportsVariants: true,
    suggestedVariantAxes: [
      { name: 'Colour', presets: ['Natural Canvas', 'Charcoal', 'Terracotta'] },
      { name: 'Size', presets: ['Standard', 'Oversized'] },
    ],
    fields: [
      { key: 'dimensions', label: 'Dimensions', type: 'text', placeholder: 'e.g. 15 × 14 × 4 inches' },
      { key: 'material', label: 'Material', type: 'text', placeholder: 'e.g. 14oz Heavyweight Organic Canvas / Cotton Yarn' },
      { key: 'capacity', label: 'Capacity / Fit', type: 'text', placeholder: 'e.g. Fits 15" Laptop / 12L' },
      { key: 'closureType', label: 'Closure', type: 'select', options: ['Open Top', 'Magnetic Snap', 'Zipper', 'Drawstring'] },
      { key: 'color', label: 'Primary Colour', type: 'text', placeholder: 'e.g. Unbleached Canvas' },
    ],
  },
  GENERAL: {
    key: 'GENERAL',
    label: 'General / Custom Category Product',
    description: 'Flexible specification template for any handmade studio product category',
    defaultDepartment: CatalogDepartment.HOME_DECOR,
    supportsVariants: true,
    suggestedVariantAxes: [
      { name: 'Size', presets: ['Standard', 'Small', 'Medium', 'Large'] },
      { name: 'Colour', presets: ['Natural', 'Ivory', 'Charcoal'] },
    ],
    fields: [
      { key: 'material', label: 'Material / Fabric', type: 'text', placeholder: 'e.g. Natural Linen / Terracotta Clay' },
      { key: 'dimensions', label: 'Dimensions / Size', type: 'text', placeholder: 'e.g. 10 × 8 inches' },
      { key: 'color', label: 'Colour', type: 'text', placeholder: 'e.g. Warm Ivory' },
      { key: 'style', label: 'Style / Finish', type: 'text', placeholder: 'e.g. Matte Handcrafted' },
    ],
  },
};

export const PRODUCT_TYPE_LIST = Object.values(PRODUCT_TYPE_TEMPLATES);

export function inferProductTypeKey(
  category?: Partial<Category> | null,
  explicitProductType?: string | null
): string {
  if (explicitProductType && PRODUCT_TYPE_TEMPLATES[explicitProductType]) {
    return explicitProductType;
  }
  if (category?.productTypeHint && PRODUCT_TYPE_TEMPLATES[category.productTypeHint]) {
    return category.productTypeHint;
  }

  const haystack = `${explicitProductType || ''} ${category?.slug || ''} ${category?.name || ''}`.toLowerCase();

  if (/bikini|swimwear|swim|beachwear/.test(haystack)) return 'BIKINI';
  if (/dress|gown|tunic|romper|jumpsuit/.test(haystack)) return 'DRESS';
  if (/sweater|cardigan|knitwear|pullover|sweatshirt/.test(haystack)) return 'SWEATER';
  if (/trouser|pant|short|skirt/.test(haystack)) return 'APPAREL';
  if (/shirt|t-shirt|tee|kurta|top|jacket|coat|menswear/.test(haystack)) return 'SHIRT';
  if (/lippan|wall art|painting/.test(haystack)) return 'LIPPAN_ART';
  if (/hoop/.test(haystack) && !/kit/.test(haystack)) return 'EMBROIDERY_HOOP';
  if (/diy|embroidery kit|kit|pattern/.test(haystack)) return 'DIY_KIT';
  if (/handkerchief|hankie|pocket square/.test(haystack)) return 'HANDKERCHIEF';
  if (/tote|handbag|bag|pouch/.test(haystack)) return 'TOTE_BAG';
  if (/decor|macram|bouquet|wall hanging|cushion|tapestry/.test(haystack)) return 'HOME_DECOR';

  return 'GENERAL';
}

export function getMergedFieldsForProduct(
  category?: Partial<Category> | null,
  explicitProductType?: string | null
): AttributeFieldDefinition[] {
  const typeKey = inferProductTypeKey(category, explicitProductType);
  const template = PRODUCT_TYPE_TEMPLATES[typeKey] || PRODUCT_TYPE_TEMPLATES.GENERAL;
  const customSchema = category && Array.isArray(category.attributeSchema) ? category.attributeSchema : [];

  const merged = new Map<string, AttributeFieldDefinition>();
  for (const field of template.fields) {
    merged.set(field.key, field);
  }
  for (const field of customSchema) {
    if (field?.key && field?.label) {
      merged.set(field.key, field);
    }
  }
  return Array.from(merged.values());
}

export const ATTRIBUTE_KEY_LABELS: Record<string, string> = (() => {
  const labels: Record<string, string> = {};
  for (const tpl of PRODUCT_TYPE_LIST) {
    for (const f of tpl.fields) {
      labels[f.key] = f.label;
    }
  }
  return labels;
})();
