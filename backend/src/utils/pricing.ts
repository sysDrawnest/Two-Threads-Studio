import { AppError } from './AppError';
import { HTTP_STATUS } from '../constants/httpStatus';

export interface CustomizationChoiceConfig {
  label: string;
  value: string;
  price?: number;
}

export interface CustomizationOptionConfig {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'checkbox';
  required?: boolean;
  price?: number;
  maxLength?: number;
  placeholder?: string;
  choices?: CustomizationChoiceConfig[];
}

export interface ProductCustomizationConfig {
  enabled?: boolean;
  allowGiftWrap?: boolean;
  options?: CustomizationOptionConfig[];
}

export interface ProductCustomizationCapabilities {
  isCustomizable?: boolean;
  isPersonalizable?: boolean;
  allowGiftWrap?: boolean;
  customizationConfig?: ProductCustomizationConfig | Record<string, any> | null;
}

export interface CustomizationPriceInput {
  basePrice: number | string;
  variantAdjustment?: number | string | null;
  customization?: Record<string, any> | null;
  engravingText?: string | null;
  giftWrap?: boolean | null;
  product?: ProductCustomizationCapabilities | null;
}

function getSelectedEntries(customization?: Record<string, any> | null): Array<[string, any]> {
  if (!customization || typeof customization !== 'object' || Array.isArray(customization)) return [];
  return Object.entries(customization).filter(
    ([, v]) => v !== undefined && v !== null && v !== '' && v !== false
  );
}

/**
 * Validates and normalizes product-level customisation input against product configuration.
 * - Products with customisation disabled reject non-empty customisation fields.
 * - Products with structured `customizationConfig.options` validate required options, lengths, and choices.
 * - Legacy customisable products (`isCustomizable`/`isPersonalizable`) continue working seamlessly.
 */
export function validateAndNormalizeCustomization(params: {
  product: ProductCustomizationCapabilities;
  customization?: Record<string, any> | null;
  engravingText?: string | null;
  giftWrap?: boolean | null;
}): {
  customization: Record<string, any> | null;
  engravingText: string | null;
  giftWrap: boolean;
} {
  const { product, customization, engravingText, giftWrap } = params;
  const config = (product.customizationConfig || null) as ProductCustomizationConfig | null;
  const hasStructuredConfig = Boolean(config && config.enabled && Array.isArray(config.options));
  const customEnabled = Boolean(product.isCustomizable || product.isPersonalizable || hasStructuredConfig);
  const cleanedEntries = getSelectedEntries(customization);
  const trimmedEngraving =
    typeof engravingText === 'string' && engravingText.trim() !== '' ? engravingText.trim() : null;

  if (!customEnabled) {
    if (cleanedEntries.length > 0 || trimmedEngraving) {
      throw new AppError(
        'Optional customisation is not enabled for this product.',
        HTTP_STATUS.BAD_REQUEST,
        'CUSTOMIZATION_NOT_SUPPORTED'
      );
    }
    return {
      customization: null,
      engravingText: null,
      giftWrap: Boolean(giftWrap && product.allowGiftWrap !== false),
    };
  }

  if (hasStructuredConfig && config?.options) {
    const normalized: Record<string, any> = {};
    const optionMap = new Map(config.options.map((o) => [o.id, o]));
    const displayDetails: Array<{ label: string; value: string; price: number }> = [];

    for (const opt of config.options) {
      const rawVal = customization ? customization[opt.id] : undefined;

      if (opt.type === 'checkbox') {
        const checked = Boolean(rawVal === true || rawVal === 'true' || rawVal === 'yes');
        if (opt.required && !checked) {
          throw new AppError(
            `Please confirm required customisation option: "${opt.label}".`,
            HTTP_STATUS.BAD_REQUEST,
            'MISSING_CUSTOMIZATION'
          );
        }
        if (checked) {
          normalized[opt.id] = true;
          displayDetails.push({
            label: opt.label,
            value: 'Yes',
            price: Number(opt.price || 0),
          });
        }
      } else if (opt.type === 'select') {
        const strVal = typeof rawVal === 'string' ? rawVal.trim() : '';
        if (opt.required && !strVal) {
          throw new AppError(
            `Please select an option for "${opt.label}".`,
            HTTP_STATUS.BAD_REQUEST,
            'MISSING_CUSTOMIZATION'
          );
        }
        if (strVal) {
          const choice = opt.choices?.find(
            (c) => c.value === strVal || c.label.toLowerCase() === strVal.toLowerCase()
          );
          if (opt.choices && opt.choices.length > 0 && !choice) {
            throw new AppError(
              `Invalid selection "${strVal}" for "${opt.label}".`,
              HTTP_STATUS.BAD_REQUEST,
              'INVALID_CUSTOMIZATION'
            );
          }
          normalized[opt.id] = choice ? choice.value : strVal;
          displayDetails.push({
            label: opt.label,
            value: choice ? choice.label : strVal,
            price: choice ? Number(choice.price ?? opt.price ?? 0) : Number(opt.price || 0),
          });
        }
      } else {
        const strVal = typeof rawVal === 'string' ? rawVal.trim() : '';
        if (opt.required && !strVal) {
          throw new AppError(
            `Please fill in required customisation field: "${opt.label}".`,
            HTTP_STATUS.BAD_REQUEST,
            'MISSING_CUSTOMIZATION'
          );
        }
        if (strVal) {
          const maxLen = opt.maxLength || 250;
          if (strVal.length > maxLen) {
            throw new AppError(
              `"${opt.label}" cannot exceed ${maxLen} characters.`,
              HTTP_STATUS.BAD_REQUEST,
              'INVALID_CUSTOMIZATION'
            );
          }
          normalized[opt.id] = strVal;
          displayDetails.push({
            label: opt.label,
            value: strVal,
            price: Number(opt.price || 0),
          });
        }
      }
    }

    // Preserve legacy keys if passed alongside structured options
    if (customization?.hoopFinish) normalized.hoopFinish = customization.hoopFinish;
    if (customization?.engravingFont) normalized.engravingFont = customization.engravingFont;
    if (customization?.giftMessage) normalized.giftMessage = customization.giftMessage;
    if (displayDetails.length > 0) normalized._selectedOptions = displayDetails;

    // Ignore unknown keys outside config + legacy keys
    for (const [k, v] of cleanedEntries) {
      if (optionMap.has(k) || ['hoopFinish', 'engravingFont', 'giftMessage'].includes(k)) {
        continue;
      }
      // Keep simple descriptive keys? Only keep known keys so client can't inject prices
    }

    return {
      customization: Object.keys(normalized).length > 0 ? normalized : null,
      engravingText: trimmedEngraving,
      giftWrap: Boolean(giftWrap && (config?.allowGiftWrap ?? product.allowGiftWrap !== false)),
    };
  }

  // Legacy customisation validation
  const legacyCleaned: Record<string, any> = {};
  for (const [k, v] of cleanedEntries) {
    legacyCleaned[k] = v;
  }

  return {
    customization: Object.keys(legacyCleaned).length > 0 ? legacyCleaned : null,
    engravingText: trimmedEngraving,
    giftWrap: Boolean(giftWrap && product.allowGiftWrap !== false),
  };
}

/**
 * Authoritative Backend Customization & Option Pricing Engine
 * Calculates item unit prices incorporating base price, variant adjustments,
 * dynamic product `customizationConfig` options, and legacy add-ons.
 */
export function calculateCustomizedUnitPrice(input: CustomizationPriceInput): number {
  let unitPrice = Number(input.basePrice) || 0;

  // 1. Variant Price Adjustment
  if (input.variantAdjustment) {
    unitPrice += Number(input.variantAdjustment);
  }

  const product = input.product;
  const config = (product?.customizationConfig || null) as ProductCustomizationConfig | null;
  const hasStructuredConfig = Boolean(config && config.enabled && Array.isArray(config.options));
  const customAllowed = !product || Boolean(product.isCustomizable || product.isPersonalizable || hasStructuredConfig);

  if (customAllowed) {
    if (hasStructuredConfig && config?.options) {
      const cust = input.customization || {};
      for (const opt of config.options) {
        const val = cust[opt.id];
        if (val === undefined || val === null || val === '' || val === false) continue;

        if (opt.type === 'select' && Array.isArray(opt.choices) && opt.choices.length > 0) {
          const choice = opt.choices.find(
            (c) => c.value === val || c.label.toLowerCase() === String(val).toLowerCase()
          );
          unitPrice += Number(choice?.price ?? opt.price ?? 0);
        } else {
          unitPrice += Number(opt.price || 0);
        }
      }

      // Allow legacy engraving / hoopFinish only if not represented in structured options
      if (input.customization?.hoopFinish === 'walnut' && !config.options.some((o) => o.id === 'hoopFinish')) {
        unitPrice += 500;
      }
      if (
        input.engravingText &&
        typeof input.engravingText === 'string' &&
        input.engravingText.trim().length > 0
      ) {
        unitPrice += 500;
      }
    } else {
      // Legacy Customization Add-On Pricing Rules
      if (input.customization && input.customization.hoopFinish === 'walnut') {
        unitPrice += 500;
      }
      if (
        input.engravingText &&
        typeof input.engravingText === 'string' &&
        input.engravingText.trim().length > 0
      ) {
        unitPrice += 500;
      }
    }
  }

  // Gift Wrap (only if allowed)
  const giftAllowed = !product || product.allowGiftWrap !== false;
  if (giftAllowed && input.giftWrap === true) {
    unitPrice += 300;
  }

  return Number(unitPrice.toFixed(2));
}
