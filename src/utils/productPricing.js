export const getProductPricing = product => {
  const rawOriginalPrice = product.originalPrice ?? product.price;
  const parsedOriginalPrice = Number(rawOriginalPrice);
  const originalPrice = rawOriginalPrice != null &&
    rawOriginalPrice !== '' &&
    Number.isFinite(parsedOriginalPrice) &&
    parsedOriginalPrice > 0
    ? parsedOriginalPrice
    : null;

  const parsedDiscountPrice = Number(product.discountPrice);
  const discountPrice = originalPrice !== null &&
    product.discountPrice != null &&
    product.discountPrice !== '' &&
    Number.isFinite(parsedDiscountPrice) &&
    parsedDiscountPrice > 0 &&
    parsedDiscountPrice < originalPrice
    ? parsedDiscountPrice
    : null;

  const calculatedDiscountPercent = discountPrice === null
    ? null
    : Math.round(((originalPrice - discountPrice) / originalPrice) * 100);
  const storedDiscountPercent = Number(product.discountPercentage);
  const discountPercent = discountPrice === null
    ? null
    : product.discountPercentage != null &&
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
    hasPrice: originalPrice !== null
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
