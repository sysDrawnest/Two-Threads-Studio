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
  description?: string;
  type: 'text' | 'textarea' | 'select' | 'checkbox' | 'number' | 'radio';
  required?: boolean;
  price?: number;
  maxLength?: number;
  placeholder?: string;
  choices?: CustomizationChoiceConfig[];
  sortOrder?: number;
  isActive?: boolean;
}

export interface SpecialRequestConfig {
  enabled: boolean;
  heading?: string;
  description?: string;
  placeholder?: string;
  required?: boolean;
  maxLength?: number;
}

export interface ProductCustomizationConfig {
  enabled?: boolean;
  allowGiftWrap?: boolean;
  options?: CustomizationOptionConfig[];
  specialRequest?: SpecialRequestConfig;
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
  const hasSpecialRequestConfig = Boolean(config?.specialRequest?.enabled);
  const customEnabled = Boolean(
    product.isCustomizable || product.isPersonalizable || hasStructuredConfig || hasSpecialRequestConfig
  );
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

  if (hasStructuredConfig || hasSpecialRequestConfig) {
    const normalized: Record<string, any> = {};
    const activeOptions = (config?.options || []).filter((o) => o.isActive !== false);
    const optionMap = new Map(activeOptions.map((o) => [o.id, o]));
    const displayDetails: Array<{ label: string; value: string; price: number }> = [];

    if (hasStructuredConfig) {
      for (const opt of activeOptions) {
        const rawVal = customization ? customization[opt.id] : undefined;
        const safeOptPrice = Math.max(0, Number(opt.price || 0));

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
              price: safeOptPrice,
            });
          }
        } else if (opt.type === 'select' || opt.type === 'radio') {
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
            const safeChoicePrice = Math.max(
              0,
              choice ? Number(choice.price ?? safeOptPrice) : safeOptPrice
            );
            normalized[opt.id] = choice ? choice.value : strVal;
            displayDetails.push({
              label: opt.label,
              value: choice ? choice.label : strVal,
              price: safeChoicePrice,
            });
          }
        } else if (opt.type === 'number') {
          const strVal = rawVal !== undefined && rawVal !== null ? String(rawVal).trim() : '';
          if (opt.required && !strVal) {
            throw new AppError(
              `Please enter a value for "${opt.label}".`,
              HTTP_STATUS.BAD_REQUEST,
              'MISSING_CUSTOMIZATION'
            );
          }
          if (strVal) {
            const num = Number(strVal);
            if (Number.isNaN(num) || !Number.isFinite(num) || num < 0) {
              throw new AppError(
                `Please enter a valid positive number for "${opt.label}".`,
                HTTP_STATUS.BAD_REQUEST,
                'INVALID_CUSTOMIZATION'
              );
            }
            normalized[opt.id] = strVal;
            displayDetails.push({
              label: opt.label,
              value: strVal,
              price: safeOptPrice,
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
            const maxLen = opt.maxLength || 500;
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
              price: safeOptPrice,
            });
          }
        }
      }
    }

    // Independent Special Customer Request (never adds automatic charge)
    if (hasSpecialRequestConfig && config?.specialRequest) {
      const sr = config.specialRequest;
      const rawMsg = typeof customization?.specialRequest === 'string' ? customization.specialRequest.trim() : '';
      if (sr.required && !rawMsg) {
        throw new AppError(
          `Please complete "${sr.heading || 'Special Request'}".`,
          HTTP_STATUS.BAD_REQUEST,
          'MISSING_CUSTOMIZATION'
        );
      }
      if (rawMsg) {
        const maxLen = sr.maxLength || 500;
        if (rawMsg.length > maxLen) {
          throw new AppError(
            `"${sr.heading || 'Special Request'}" cannot exceed ${maxLen} characters.`,
            HTTP_STATUS.BAD_REQUEST,
            'INVALID_CUSTOMIZATION'
          );
        }
        normalized.specialRequest = rawMsg;
      }
    }

    // Preserve legacy keys if passed alongside structured options
    if (customization?.hoopFinish) normalized.hoopFinish = customization.hoopFinish;
    if (customization?.engravingFont) normalized.engravingFont = customization.engravingFont;
    if (customization?.giftMessage) normalized.giftMessage = customization.giftMessage;
    if (displayDetails.length > 0) normalized._selectedOptions = displayDetails;

    // Ignore unknown keys outside config + legacy keys
    for (const [k] of cleanedEntries) {
      if (optionMap.has(k) || ['specialRequest', 'hoopFinish', 'engravingFont', 'giftMessage'].includes(k)) {
        continue;
      }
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
        if (opt.isActive === false) continue;
        const val = cust[opt.id];
        if (val === undefined || val === null || val === '' || val === false) continue;

        if ((opt.type === 'select' || opt.type === 'radio') && Array.isArray(opt.choices) && opt.choices.length > 0) {
          const choice = opt.choices.find(
            (c) => c.value === val || c.label.toLowerCase() === String(val).toLowerCase()
          );
          unitPrice += Math.max(0, Number(choice?.price ?? opt.price ?? 0));
        } else {
          unitPrice += Math.max(0, Number(opt.price || 0));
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
