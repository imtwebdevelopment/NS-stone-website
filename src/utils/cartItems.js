export const buildCartKey = (productId, size = '', variantId = '', variantSku = '', variantName = '') =>
  `${productId ?? ''}::${variantId || variantSku || variantName || size || ''}`;

export const getCartItemKey = item => {
  if (!item) return '';
  if (item.cartKey) return String(item.cartKey);
  return buildCartKey(item.id, item.size, item.variantId, item.variantSku, item.variantName);
};

export const findCartItemIndex = (items, targetKey) => {
  if (!Array.isArray(items) || targetKey === null || targetKey === undefined || targetKey === '') {
    return -1;
  }
  const target = String(targetKey);
  const exactIndex = items.findIndex(item => getCartItemKey(item) === target);
  if (exactIndex !== -1) return exactIndex;

  // Backward compatibility: older callers pass only the product id. Match a
  // single line rather than every line that shares that product id.
  return items.findIndex(item => String(item?.id) === target);
};

export const removeCartItem = (items, targetKey) => {
  if (!Array.isArray(items)) return [];
  const index = findCartItemIndex(items, targetKey);
  if (index === -1) return items;
  return items.filter((_, itemIndex) => itemIndex !== index);
};

export const updateCartItemQuantity = (items, targetKey, quantity) => {
  if (!Array.isArray(items)) return [];
  const index = findCartItemIndex(items, targetKey);
  if (index === -1) return items;
  if (Number(quantity) <= 0) {
    return items.filter((_, itemIndex) => itemIndex !== index);
  }
  return items.map((item, itemIndex) => (
    itemIndex === index ? { ...item, quantity } : item
  ));
};
