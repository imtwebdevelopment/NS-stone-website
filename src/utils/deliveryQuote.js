import { getCartItemPricing } from './productPricing.js';

export const getProductFreeDeliveryThreshold = product => {
  if (product?.freeDeliveryEnabled !== true) return null;
  const rawThreshold = product?.freeDeliveryMinOrder ?? product?.freeDeliveryThreshold;
  if (rawThreshold === null || rawThreshold === undefined || rawThreshold === '') return null;
  const threshold = Number(rawThreshold);
  return Number.isFinite(threshold) && threshold >= 0 ? threshold : null;
};

export const buildDeliveryQuoteItems = items => (Array.isArray(items) ? items : [])
  .map(item => {
    if (!item || typeof item !== 'object') return null;
    const productId = String(item.id || item._id || item.productId || item.slug || '').trim();
    const quantity = Number(item.quantity);
    if (!productId || !Number.isFinite(quantity) || quantity <= 0) return null;
    const { lineTotal } = getCartItemPricing(item);
    return {
      productId,
      quantity,
      lineTotal: Number.isFinite(lineTotal) ? lineTotal : 0,
      freeDeliveryEnabled: item.freeDeliveryEnabled === true,
      freeDeliveryMinOrder: item.freeDeliveryMinOrder ?? item.freeDeliveryThreshold ?? null
    };
  })
  .filter(Boolean);
