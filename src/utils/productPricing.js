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

export const getConfiguredBestPrice = product => toPositiveNumber(product?.bestPrice);

export const getConfiguredBestPriceUnits = product => {
  const raw = product?.bestPriceUnits;
  if (raw === null || raw === undefined || raw === '') return null;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
};

export const getProductBulkTiers = (product, effectivePrice) => {
  const configuredBestPrice = getConfiguredBestPrice(product);
  const configuredUnits = getConfiguredBestPriceUnits(product);
  if (configuredBestPrice !== null) {
    return {
      bestPrice: configuredBestPrice,
      tiers: configuredUnits !== null
        ? [{ minQty: configuredUnits, price: configuredBestPrice }]
        : []
    };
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
