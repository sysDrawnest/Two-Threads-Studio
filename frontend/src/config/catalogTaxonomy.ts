import { AttributeFieldDefinition, CatalogDepartment, Category, CustomizationOptionConfig } from '../types/product';

export const CATALOG_DEPARTMENTS: Array<{
  value: CatalogDepartment;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  { value: CatalogDepartment.MEN, label: "Men's Clothing & Goods", shortLabel: 'Men', description: 'Shirts, T-shirts, kurtas, sweatshirts, jackets & menswear' },
  { value: CatalogDepartment.WOMEN, label: "Women's Clothing & Swimwear", shortLabel: 'Women', description: 'Dresses, tops, shirts, kurtas, sweaters & swimwear' },
  { value: CatalogDepartment.UNISEX, label: 'Unisex', shortLabel: 'Unisex', description: 'Gender-neutral tees, sweatshirts, handkerchiefs & accessories' },
  { value: CatalogDepartment.KIDS, label: "Kids'", shortLabel: 'Kids', description: "Children's garments, accessories & personalised keepsakes" },
  { value: CatalogDepartment.HOME_DECOR, label: 'Home & Décor', shortLabel: 'Home & Décor', description: 'Textile wall hangings, cushion covers, macramé & table linen' },
  { value: CatalogDepartment.ART, label: 'Art', shortLabel: 'Art', description: 'Lippan art, embroidered wall art & handcrafted decorative pieces' },
  { value: CatalogDepartment.CRAFT_SUPPLIES, label: 'Craft Supplies & DIY Kits', shortLabel: 'Craft Supplies', description: 'Embroidery hoops, DIY embroidery kits, patterns & threads' },
  { value: CatalogDepartment.OTHER, label: 'Other / Gift Collections', shortLabel: 'Other', description: 'Gift boxes, accessories & seasonal studio releases' },
];

export const DEPARTMENT_LABEL_MAP: Record<string, string> = Object.fromEntries(
  CATALOG_DEPARTMENTS.map((d) => [d.value, d.shortLabel])
);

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
    description: 'Tailored or relaxed upperwear (sizes, fit, fabric, sleeve style)',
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
    label: 'Dresses & Tops',
    description: 'Women’s dresses, tunics & tops (length, fit, fabric, lining)',
    defaultDepartment: CatalogDepartment.WOMEN,
    supportsVariants: true,
    suggestedVariantAxes: [
      { name: 'Size', presets: ['XS', 'S', 'M', 'L', 'XL'] },
      { name: 'Colour', presets: ['Ivory', 'Terracotta', 'Olive', 'Black'] },
    ],
    fields: [
      { key: 'fit', label: 'Fit', type: 'select', options: ['Relaxed', 'A-Line', 'Fitted', 'Tailored', 'Flowy'] },
      { key: 'length', label: 'Garment Length', type: 'select', options: ['Mini', 'Knee-Length', 'Midi', 'Maxi', 'Cropped'] },
      { key: 'fabric', label: 'Fabric', type: 'text', placeholder: 'e.g. Handwoven Cotton Mulmul / Linen' },
      { key: 'lining', label: 'Lining', type: 'text', placeholder: 'e.g. 100% Cotton Lining / Unlined' },
      { key: 'color', label: 'Primary Colour', type: 'text', placeholder: 'e.g. Terracotta Rose' },
    ],
  },
  BIKINI: {
    key: 'BIKINI',
    label: 'Bikinis & Swimwear',
    description: 'Swimwear sets & resort pieces (style, coverage, stretch fabric)',
    defaultDepartment: CatalogDepartment.WOMEN,
    supportsVariants: true,
    suggestedVariantAxes: [
      { name: 'Size', presets: ['XS', 'S', 'M', 'L', 'XL'] },
      { name: 'Colour', presets: ['Sand', 'Espresso', 'Terracotta', 'Black'] },
    ],
    fields: [
      { key: 'swimwearStyle', label: 'Swimwear Style', type: 'select', options: ['Two-Piece Bikini', 'High-Waisted Set', 'Triangle Bikini', 'One-Piece Swimsuit', 'Crochet Resort Set'] },
      { key: 'fabric', label: 'Fabric Composition', type: 'text', placeholder: 'e.g. Recycled Polyamide-Elastane / Quick-Dry Cotton Crochet' },
      { key: 'fit', label: 'Fit & Coverage', type: 'select', options: ['Minimal Coverage', 'Moderate Coverage', 'Full Coverage', 'Adjustable Tie'] },
      { key: 'padding', label: 'Support / Padding', type: 'select', options: ['Removable Pads', 'Lightly Lined', 'Unpadded', 'Underwire Support'] },
      { key: 'color', label: 'Colour', type: 'text', placeholder: 'e.g. Sunbaked Sand' },
    ],
  },
  SWEATER: {
    key: 'SWEATER',
    label: 'Sweaters, Cardigans & Knitwear',
    description: 'Hand-knit or embroidered knitwear (knit gauge, yarn material)',
    defaultDepartment: CatalogDepartment.WOMEN,
    supportsVariants: true,
    suggestedVariantAxes: [
      { name: 'Size', presets: ['S', 'M', 'L', 'XL'] },
      { name: 'Colour', presets: ['Oatmeal', 'Charcoal', 'Moss'] },
    ],
    fields: [
      { key: 'knitType', label: 'Knit Type', type: 'select', options: ['Chunky Hand-Knit', 'Fine Gauge', 'Cable Knit', 'Crochet Knit', 'Fleece Sweatshirt'] },
      { key: 'material', label: 'Yarn / Material', type: 'text', placeholder: 'e.g. Organic Combed Cotton / Merino Blend' },
      { key: 'fit', label: 'Fit', type: 'select', options: ['Relaxed Fit', 'Boxy / Cropped', 'Classic Fit', 'Oversized'] },
      { key: 'color', label: 'Primary Colour', type: 'text', placeholder: 'e.g. Oatmeal' },
    ],
  },
  APPAREL: {
    key: 'APPAREL',
    label: 'General Clothing / Apparel',
    description: 'General garments across Men, Women, Unisex & Kids',
    defaultDepartment: CatalogDepartment.UNISEX,
    supportsVariants: true,
    suggestedVariantAxes: [
      { name: 'Size', presets: ['XS', 'S', 'M', 'L', 'XL'] },
      { name: 'Colour', presets: ['Ivory', 'Charcoal', 'Indigo'] },
    ],
    fields: [
      { key: 'fit', label: 'Fit', type: 'select', options: ['Regular', 'Relaxed', 'Tailored', 'Oversized'] },
      { key: 'fabric', label: 'Fabric', type: 'text', placeholder: 'e.g. Organic Cotton / Handloom Linen' },
      { key: 'sleeveType', label: 'Sleeve / Cut', type: 'text', placeholder: 'e.g. Long Sleeve / Relaxed Cut' },
      { key: 'color', label: 'Primary Colour', type: 'text', placeholder: 'e.g. Charcoal' },
    ],
  },
  LIPPAN_ART: {
    key: 'LIPPAN_ART',
    label: 'Lippan Art & Wall Art',
    description: 'Clay-mirror wall art & framed textile art (dimensions, frame, mounting)',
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
    label: 'Home Décor & Textile Hangings',
    description: 'Macramé, cushion covers, table runners & handmade décor pieces',
    defaultDepartment: CatalogDepartment.HOME_DECOR,
    supportsVariants: true,
    suggestedVariantAxes: [
      { name: 'Size', presets: ['Small', 'Medium', 'Large'] },
      { name: 'Colour', presets: ['Natural Ecru', 'Terracotta', 'Sage'] },
    ],
    fields: [
      { key: 'dimensions', label: 'Dimensions', type: 'text', placeholder: 'e.g. 24 × 36 inches' },
      { key: 'material', label: 'Material', type: 'text', placeholder: 'e.g. Unbleached Cotton Cord / Handspun Linen' },
      { key: 'colorPalette', label: 'Colour Palette', type: 'text', placeholder: 'e.g. Natural Ecru & Warm Sand' },
      { key: 'displayMethod', label: 'Placement / Display', type: 'text', placeholder: 'e.g. Wall-mounted wooden dowel' },
    ],
  },
  EMBROIDERY_HOOP: {
    key: 'EMBROIDERY_HOOP',
    label: 'Embroidery Hoops (Hardware / Display)',
    description: 'Embroidery hoops sold as craft supplies (diameter, wood, finish)',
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
    description: 'Self-stitching craft kits (included hoop, threads, fabric & buyer guide)',
    defaultDepartment: CatalogDepartment.CRAFT_SUPPLIES,
    supportsVariants: false,
    suggestedVariantAxes: [
      { name: 'Edition', presets: ['Standard Kit', 'Gift Box Edition'] },
    ],
    fields: [
      { key: 'includedHoopSize', label: 'Included Hoop Size', type: 'text', placeholder: 'e.g. 8-inch Bamboo Hoop' },
      { key: 'includedThreads', label: 'Included Thread Colours', type: 'text', placeholder: 'e.g. 12 Stranded Cotton Skeins (Sage, Terracotta, Ochre)' },
      { key: 'fabricType', label: 'Fabric Included', type: 'text', placeholder: 'e.g. Pre-printed 100% Organic Cotton Linen' },
      { key: 'printedDesign', label: 'Printed Pattern Included', type: 'select', options: ['Yes — Pre-printed on Fabric', 'Yes — Transfer Pattern Sheet', 'No — Blank Practice Cloth'] },
      { key: 'accessoriesIncluded', label: 'Needles & Accessories', type: 'text', placeholder: 'e.g. 2 Embroidery Needles & Threader' },
      { key: 'instructionsIncluded', label: 'Printed Stitch Guide Included', type: 'select', options: ['Yes — Illustrated Booklet', 'Yes — Step-by-Step Card', 'No'] },
      { key: 'recommendedFor', label: 'Recommended Kit User Level', type: 'select', options: ['Beginner Friendly', 'Intermediate Makers', 'Experienced Stitchers', 'All Skill Levels'] },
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
    defaultDepartment: CatalogDepartment.UNISEX,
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
    label: 'Tote Bags, Handbags & Pouches',
    description: 'Carry goods & textile pouches (dimensions, material, capacity, closure)',
    defaultDepartment: CatalogDepartment.UNISEX,
    supportsVariants: true,
    suggestedVariantAxes: [
      { name: 'Colour', presets: ['Natural Canvas', 'Charcoal', 'Terracotta'] },
      { name: 'Size', presets: ['Standard', 'Oversized'] },
    ],
    fields: [
      { key: 'dimensions', label: 'Dimensions', type: 'text', placeholder: 'e.g. 15 × 14 × 4 inches' },
      { key: 'material', label: 'Material', type: 'text', placeholder: 'e.g. 14oz Heavyweight Organic Canvas / Wool' },
      { key: 'capacity', label: 'Capacity / Fit', type: 'text', placeholder: 'e.g. Fits 15" Laptop / 12L' },
      { key: 'closureType', label: 'Closure', type: 'select', options: ['Open Top', 'Magnetic Snap', 'Zipper', 'Drawstring'] },
      { key: 'color', label: 'Primary Colour', type: 'text', placeholder: 'e.g. Unbleached Canvas' },
    ],
  },
  GENERAL: {
    key: 'GENERAL',
    label: 'General / Custom Category Product',
    description: 'Flexible specification template for any studio product category',
    defaultDepartment: CatalogDepartment.OTHER,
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

  if (/bikini|swimwear|swim/.test(haystack)) return 'BIKINI';
  if (/dress|gown|tunic/.test(haystack)) return 'DRESS';
  if (/sweater|cardigan|knitwear|pullover|sweatshirt/.test(haystack)) return 'SWEATER';
  if (/shirt|t-shirt|tee|kurta|top|jacket|menswear|womenswear|clothing|apparel/.test(haystack)) return 'SHIRT';
  if (/lippan|wall art|painting/.test(haystack)) return 'LIPPAN_ART';
  if (/hoop/.test(haystack) && !/kit/.test(haystack)) return 'EMBROIDERY_HOOP';
  if (/diy|embroidery kit|kit|pattern/.test(haystack)) return 'DIY_KIT';
  if (/handkerchief|hankie|pocket square/.test(haystack)) return 'HANDKERCHIEF';
  if (/tote|handbag|bag|pouch/.test(haystack)) return 'TOTE_BAG';
  if (/decor|macram|crochet|bouquet|wall hanging|cushion/.test(haystack)) return 'HOME_DECOR';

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
  // Category-defined custom schema overrides or extends template fields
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
