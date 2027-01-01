import api from './apiClient';

export { API_BASE_URL, resolveImageUrl } from './apiClient';

const responseData = response => response.data;

const apiCache = new Map();
const inFlightRequests = new Map();
const STORAGE_PREFIX = 'ns_stone_cache_v1:';

const readStorageCache = key => {
  if (typeof sessionStorage === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Date.now() < parsed.expiresAt) {
      return parsed.data;
    }
    sessionStorage.removeItem(STORAGE_PREFIX + key);
  } catch {
    return null;
  }
  return null;
};

const writeStorageCache = (key, data, ttlMs) => {
  if (typeof sessionStorage === 'undefined') return;
  try {
    const serialized = JSON.stringify({ data, expiresAt: Date.now() + ttlMs });
    // Skip storing oversized base64-heavy payloads (> 750 KB) to avoid quota issues
    if (serialized.length <= 750000) {
      sessionStorage.setItem(STORAGE_PREFIX + key, serialized);
    }
  } catch {
    // Ignore storage quota errors
  }
};

export const invalidateCatalogCache = () => {
  apiCache.clear();
  if (typeof sessionStorage !== 'undefined') {
    try {
      Object.keys(sessionStorage)
        .filter(k => k.startsWith(STORAGE_PREFIX))
        .forEach(k => sessionStorage.removeItem(k));
    } catch {
      // Ignore storage errors
    }
  }
};

const cachedGet = (key, fetcher, ttlMs = 30000, { persist = true } = {}) => {
  const cached = apiCache.get(key);
  if (cached && Date.now() < cached.expiresAt) {
    return Promise.resolve(cached.data);
  }
  if (persist) {
    const persisted = readStorageCache(key);
    if (persisted !== null) {
      apiCache.set(key, { data: persisted, expiresAt: Date.now() + ttlMs });
      return Promise.resolve(persisted);
    }
  }
  if (inFlightRequests.has(key)) {
    return inFlightRequests.get(key);
  }
  const promise = fetcher()
    .then(data => {
      apiCache.set(key, { data, expiresAt: Date.now() + ttlMs });
      if (persist) writeStorageCache(key, data, ttlMs);
      inFlightRequests.delete(key);
      return data;
    })
    .catch(err => {
      inFlightRequests.delete(key);
      throw err;
    });
  inFlightRequests.set(key, promise);
  return promise;
};

const stableKey = (prefix, params = {}) => {
  const sorted = Object.keys(params)
    .sort()
    .reduce((acc, k) => {
      if (params[k] !== undefined && params[k] !== '') acc[k] = params[k];
      return acc;
    }, {});
  return `${prefix}:${JSON.stringify(sorted)}`;
};

export const loginUserApi = (email, password) =>
  api.post('/auth/login', { email, password }).then(responseData);

export const registerUserApi = (name, email, phone, password) =>
  api.post('/auth/register', { name, email, phone, password }).then(responseData);

export const updateProfileApi = profileData =>
  api.put('/auth/profile', profileData).then(responseData);

export const submitEnquiryApi = enquiryData =>
  api.post('/enquiries', enquiryData).then(responseData);

export const fetchProducts = (params = {}) =>
  cachedGet(stableKey('products', params), () => api.get('/products', { params }).then(responseData), 15000);

export const fetchCategoryFilters = (filters = {}) => {
  const rawParams = typeof filters === 'string'
    ? (filters ? { category: filters } : {})
    : (filters && typeof filters === 'object' ? filters : {});
  const params = {};
  if (rawParams.category) params.category = rawParams.category;
  if (rawParams.subcategory) params.subcategory = rawParams.subcategory;
  if (rawParams.brand && rawParams.brand !== 'All Brands') params.brand = rawParams.brand;
  if (rawParams.search) params.search = rawParams.search;
  if (rawParams.inStock === true || rawParams.inStock === 'true') params.inStock = 'true';
  return api.get('/products/filters', { params }).then(responseData);
};

export const fetchProductsByCategory = (category, params = {}) =>
  cachedGet(stableKey(`catProducts:${category}`, params), () => api.get(`/products/category/${encodeURIComponent(category)}`, { params }).then(responseData), 15000);

export const fetchFeaturedProducts = () =>
  cachedGet('featuredProducts', () => api.get('/products/featured').then(responseData), 15000);

export const fetchProductById = id => {
  const key = `product:${id}`;
  if (inFlightRequests.has(key)) {
    return inFlightRequests.get(key);
  }
  const promise = api.get(`/products/${encodeURIComponent(id)}`)
    .then(responseData)
    .then(data => {
      apiCache.set(key, { data, expiresAt: Date.now() + 5000 });
      inFlightRequests.delete(key);
      return data;
    })
    .catch(err => {
      inFlightRequests.delete(key);
      throw err;
    });
  inFlightRequests.set(key, promise);
  return promise;
};

export const getCachedProductPreview = id => {
  if (!id) return null;
  const target = String(id).toLowerCase();
  const direct = apiCache.get(`product:${id}`);
  if (direct && Date.now() < direct.expiresAt && direct.data) {
    return direct.data;
  }
  for (const [key, entry] of apiCache.entries()) {
    if (key.includes('"summary"') || !entry?.data || Date.now() >= entry.expiresAt) continue;
    const list = Array.isArray(entry.data) ? entry.data : entry.data?.products;
    if (!Array.isArray(list)) continue;
    const match = list.find(p =>
      [p?._id, p?.id, p?.slug, p?.sku].some(v => v && String(v).toLowerCase() === target)
    );
    if (match && (match.price != null || match.originalPrice != null || match.image || match.primaryImage)) {
      return match;
    }
  }
  return null;
};

// Categories carry admin-managed subcategories, so keep them fresh instead of
// persisting them in sessionStorage where newly added subcategories stay hidden.
export const fetchCategories = () =>
  cachedGet('categories', () => api.get('/categories').then(responseData), 1000, { persist: false });

export const fetchPriceLists = () =>
  api.get('/price-lists').then(responseData);

export const fetchPriceListBySlug = slug =>
  api.get(`/price-lists/${encodeURIComponent(slug)}`).then(responseData);

export const fetchBrands = (params = {}) =>
  cachedGet(stableKey('brands', params), () => api.get('/brands', { params }).then(responseData), 300000);

export const createOrder = async orderData => {
  const res = await api.post('/orders', orderData).then(responseData);
  invalidateCatalogCache();
  return res;
};

export const fetchOrderById = id =>
  api.get(`/orders/${encodeURIComponent(id)}`).then(responseData);

export const fetchMyOrders = () =>
  api.get('/orders/myorders').then(responseData);

export const cancelOrderApi = async (id, reason) => {
  const res = await api.put(`/orders/${encodeURIComponent(id)}/cancel`, { reason }).then(responseData);
  invalidateCatalogCache();
  return res;
};

export const trackOrderApi = (orderNumber, phone) =>
  api.post('/orders/track', { orderNumber, phone }).then(responseData);

export const fetchActiveCouponsApi = () =>
  api.get('/coupons').then(responseData);

export const validateCouponApi = (code, cartTotal) =>
  api.post('/coupons/validate', { code, cartTotal }).then(responseData);

export const sendContactMessage = contactData =>
  api.post('/contact', contactData).then(responseData);

export const checkPincodeApi = (pincode, subtotal = 0) =>
  api.get(`/pincodes/check/${encodeURIComponent(pincode)}`, {
    params: subtotal > 0 ? { subtotal } : undefined
  }).then(responseData);

export const fetchDeliveryQuoteApi = (pincode, subtotal = 0, items = []) =>
  api.post('/pincodes/quote', {
    pincode,
    subtotal,
    ...(Array.isArray(items) && items.length > 0 ? { items } : {})
  }).then(responseData);
