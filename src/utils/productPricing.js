const toPositiveNumber = value => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const toStockNumber = value => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
};

const isVariantAvailable = variant =>
  variant &&
  variant.isActive !== false &&
  toPositiveNumber(variant.price) !== null;

/**
 * Variants without their own selling price are attribute-only options
 * (sizes/colours created without per-variant pricing). They follow the
 * product's base stock instead of stale variant stock values.
 */
export const getVariantEffectiveStock = (variant, product) => {
  const productStock = toStockNumber(product?.stock);
  if (!variant) return productStock;
  if (toPositiveNumber(variant.price) === null) return productStock;
  const variantStock = toStockNumber(variant.stock);
  return variantStock !== null ? variantStock : productStock;
};

/**
 * Effective availability across all active variants, or the base product
 * stock when the product has no active variants.
 */
export const getProductAvailableStock = product => {
  const productStock = toStockNumber(product?.stock);
  const activeVariants = Array.isArray(product?.variants)
    ? product.variants.filter(v => v && v.isActive !== false)
    : [];
  if (activeVariants.length === 0) return productStock;
  const stocks = activeVariants
    .map(variant => getVariantEffectiveStock(variant, product))
    .filter(stock => stock !== null);
  if (stocks.length === 0) return productStock;
  return Math.max(...stocks);
};

/**
 * Pick the default display variant for a product that has priced variants.
 * Prefers active in-stock variants with the lowest selling price.
 */
export const getDefaultDisplayVariant = product => {
  const variants = Array.isArray(product?.variants)
    ? product.variants.filter(isVariantAvailable)
    : [];
  if (variants.length === 0) return null;

  const inStockVariants = variants.filter(v =>
    Number.isSafeInteger(Number(v.stock)) && Number(v.stock) > 0
  );
  const pool = inStockVariants.length > 0 ? inStockVariants : variants;

  return pool.reduce((best, current) =>
    Number(current.price) < Number(best.price) ? current : best
  );
};

/**
 * Compute pricing breakdown for an explicitly selected product variant.
 */
export const getVariantPricing = variant => {
  if (!variant) {
    return {
      originalPrice: null,
      discountPrice: null,
      effectivePrice: null,
      discountPercent: null,
      hasPrice: false
    };
  }
  const effectivePrice = toPositiveNumber(variant.price);
  if (effectivePrice === null) {
    return {
      originalPrice: null,
      discountPrice: null,
      effectivePrice: null,
      discountPercent: null,
      hasPrice: false
    };
  }
  const rawOriginal = toPositiveNumber(variant.originalPrice ?? variant.mrp);
  const originalPrice = rawOriginal !== null && rawOriginal > effectivePrice
    ? rawOriginal
    : effectivePrice;
  const discountPrice = originalPrice > effectivePrice ? effectivePrice : null;
  const discountPercent = discountPrice !== null
    ? Math.round(((originalPrice - discountPrice) / originalPrice) * 100)
    : null;

  return {
    originalPrice,
    discountPrice,
    effectivePrice,
    discountPercent,
    hasPrice: true
  };
};

export const getProductPricing = product => {
  const defaultVariant = getDefaultDisplayVariant(product);
  if (defaultVariant) {
    return {
      ...getVariantPricing(defaultVariant),
      defaultVariant
    };
  }

  const rawOriginalPrice = product?.originalPrice ?? product?.price;
  const originalPrice = toPositiveNumber(rawOriginalPrice);

  const parsedDiscountPrice = toPositiveNumber(product?.discountPrice);
  const discountPrice = originalPrice !== null &&
    parsedDiscountPrice !== null &&
    parsedDiscountPrice < originalPrice
    ? parsedDiscountPrice
    : null;

  const calculatedDiscountPercent = discountPrice === null
    ? null
    : Math.round(((originalPrice - discountPrice) / originalPrice) * 100);
  const storedDiscountPercent = Number(product?.discountPercentage);
  const discountPercent = discountPrice === null
    ? null
    : product?.discountPercentage != null &&
      Number.isFinite(storedDiscountPercent) &&
      storedDiscountPercent > 0 &&
      storedDiscountPercent <= 100
      ? storedDiscountPercent
      : calculatedDiscountPercent;

  return {
    originalPrice,
    discountPrice,
    effectivePrice: discountPrice ?? originalPrice,
    discountPercent,
    hasPrice: originalPrice !== null,
    defaultVariant: null
  };
};

export const getConfiguredBestPriceUnits = source => {
  const raw = source?.bestPriceUnits;
  if (raw === null || raw === undefined || raw === '') return null;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
};

const normalizeConfiguredBestPriceTiers = source => {
  const rawTiers = Array.isArray(source?.bestPriceTiers) ? source.bestPriceTiers : [];
  const normalized = rawTiers
    .map(t => ({
      units: Number(t?.units ?? t?.minQty ?? t?.minQuantity),
      price: Number(t?.price ?? t?.bestPrice ?? t?.unitPrice)
    }))
    .filter(t => Number.isSafeInteger(t.units) && t.units > 0 && Number.isFinite(t.price) && t.price > 0)
    .sort((a, b) => a.units - b.units);
  if (normalized.length > 0) return normalized;

  // Backward compatibility for sources saved with the single legacy pair.
  const legacyPrice = toPositiveNumber(source?.bestPrice);
  const legacyUnits = getConfiguredBestPriceUnits(source);
  if (legacyPrice !== null && legacyUnits !== null) {
    return [{ units: legacyUnits, price: legacyPrice }];
  }
  return [];
};

export const getVariantBestPriceTiers = variant => normalizeConfiguredBestPriceTiers(variant);

export const getConfiguredBestPriceTiers = (product, variant = null) => {
  const variantTiers = getVariantBestPriceTiers(variant);
  if (variantTiers.length > 0) return variantTiers;
  return normalizeConfiguredBestPriceTiers(product);
};

export const getConfiguredBestPrice = (product, variant = null) => {
  const tiers = getConfiguredBestPriceTiers(product, variant);
  if (tiers.length > 0) {
    return Math.min(...tiers.map(t => t.price));
  }
  const variantBestPrice = toPositiveNumber(variant?.bestPrice);
  if (variantBestPrice !== null) return variantBestPrice;
  return toPositiveNumber(product?.bestPrice);
};

export const applyVariantBestPriceToItem = (item, variant) => {
  const variantTiers = getVariantBestPriceTiers(variant);
  if (variantTiers.length > 0) {
    return {
      ...item,
      bestPriceTiers: variantTiers,
      bestPrice: null,
      bestPriceUnits: null
    };
  }
  return item;
};

export const getCartItemPricing = (item, quantityOverride) => {
  const basePrice = Number(item?.price);
  const quantity = quantityOverride != null ? Number(quantityOverride) : Number(item?.quantity);
  if (!Number.isFinite(basePrice) || basePrice <= 0) {
    return {
      basePrice: null,
      unitPrice: null,
      lineTotal: null,
      bestPriceApplied: false,
      appliedTier: null
    };
  }
  const qty = Number.isFinite(quantity) && quantity > 0 ? quantity : 0;
  const tiers = getConfiguredBestPriceTiers(item);
  const applicableTiers = tiers.filter(tier => tier.units <= qty);
  const appliedTier = applicableTiers.length > 0
    ? applicableTiers.reduce((best, current) => {
        if (current.price < best.price) return current;
        if (current.price === best.price && current.units < best.units) return current;
        return best;
      })
    : null;
  const candidatePrice = appliedTier && appliedTier.price < basePrice ? appliedTier.price : basePrice;
  const bestPriceApplied = candidatePrice < basePrice;
  return {
    basePrice,
    unitPrice: candidatePrice,
    lineTotal: candidatePrice * qty,
    bestPriceApplied,
    appliedTier: bestPriceApplied ? appliedTier : null
  };
};

export const getProductBulkTiers = (product, effectivePrice, variant = null) => {
  const configuredTiers = getConfiguredBestPriceTiers(product, variant);
  if (configuredTiers.length > 0) {
    return {
      bestPrice: Math.min(...configuredTiers.map(t => t.price)),
      tiers: configuredTiers.map(t => ({ minQty: t.units, price: t.price }))
    };
  }

  const configuredBestPrice = getConfiguredBestPrice(product, variant);
  if (configuredBestPrice !== null) {
    return { bestPrice: configuredBestPrice, tiers: [] };
  }

  const base = Number(effectivePrice);
  if (!Number.isFinite(base) || base <= 0) {
    return { bestPrice: null, tiers: [] };
  }

  const customTiers = Array.isArray(product?.bulkPricing)
    ? product.bulkPricing
    : Array.isArray(product?.priceTiers)
      ? product.priceTiers
      : null;

  if (customTiers && customTiers.length > 0) {
    const normalized = customTiers
      .map(t => ({
        minQty: Number(t.minQty || t.minQuantity || 0),
        price: Number(t.price || t.unitPrice || 0)
      }))
      .filter(t => Number.isFinite(t.minQty) && t.minQty > 0 && Number.isFinite(t.price) && t.price > 0)
      .sort((a, b) => a.minQty - b.minQty);

    if (normalized.length > 0) {
      return { bestPrice: null, tiers: normalized };
    }
  }

  const tier10 = Math.max(1, Math.round(base * 0.97));
  const tier30 = Math.max(1, Math.min(tier10, Math.round(base * 0.95)));
  const tiers = [
    { minQty: 10, price: tier10 },
    { minQty: 30, price: tier30 }
  ];
  return { bestPrice: null, tiers };
};
