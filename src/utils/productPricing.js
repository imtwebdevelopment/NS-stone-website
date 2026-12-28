const toPositiveNumber = value => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const isVariantAvailable = variant =>
  variant &&
  variant.isActive !== false &&
  toPositiveNumber(variant.price) !== null;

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

export const getProductBulkTiers = (product, effectivePrice) => {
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
      const bestPrice = Math.min(...normalized.map(t => t.price));
      return { bestPrice, tiers: normalized };
    }
  }

  const tier10 = Math.max(1, Math.round(base * 0.97));
  const tier30 = Math.max(1, Math.min(tier10, Math.round(base * 0.95)));
  const tiers = [
    { minQty: 10, price: tier10 },
    { minQty: 30, price: tier30 }
  ];
  return { bestPrice: tier30, tiers };
};
