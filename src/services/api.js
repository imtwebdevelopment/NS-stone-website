import api from './apiClient';

export { API_BASE_URL, resolveImageUrl } from './apiClient';

const responseData = response => response.data;

const apiCache = new Map();
const inFlightRequests = new Map();
const STORAGE_PREFIX = 'ns_stone_cache_v2:';

const readStorageCache = key => {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.data !== undefined) {
      return { data: parsed.data, isFresh: Date.now() < parsed.expiresAt };
    }
    localStorage.removeItem(STORAGE_PREFIX + key);
  } catch {
    return null;
  }
  return null;
};

const writeStorageCache = (key, data, ttlMs) => {
  if (typeof localStorage === 'undefined') return;
  try {
    const serialized = JSON.stringify({ data, expiresAt: Date.now() + ttlMs });
    if (serialized.length <= 2500000) {
      localStorage.setItem(STORAGE_PREFIX + key, serialized);
    }
  } catch {
    // Ignore storage quota errors
  }
};

export const invalidateCatalogCache = () => {
  apiCache.clear();
  if (typeof localStorage !== 'undefined') {
    try {
      Object.keys(localStorage)
        .filter(k => k.startsWith(STORAGE_PREFIX))
        .forEach(k => localStorage.removeItem(k));
    } catch {
      // Ignore storage errors
    }
  }
};

const cachedGet = (key, fetcher, ttlMs = 30000) => {
  const cached = apiCache.get(key);
  if (cached && Date.now() < cached.expiresAt) {
    return Promise.resolve(cached.data);
  }
  const persisted = readStorageCache(key);
  if (persisted !== null) {
    apiCache.set(key, { data: persisted.data, expiresAt: Date.now() + ttlMs });
    if (!persisted.isFresh && !inFlightRequests.has(key)) {
      const bg = fetcher()
        .then(data => {
          apiCache.set(key, { data, expiresAt: Date.now() + ttlMs });
          writeStorageCache(key, data, ttlMs);
          inFlightRequests.delete(key);
          return data;
        })
        .catch(() => {
          inFlightRequests.delete(key);
        });
      inFlightRequests.set(key, bg);
    }
    return Promise.resolve(persisted.data);
  }
  if (inFlightRequests.has(key)) {
    return inFlightRequests.get(key);
  }
  const promise = fetcher()
    .then(data => {
      apiCache.set(key, { data, expiresAt: Date.now() + ttlMs });
      writeStorageCache(key, data, ttlMs);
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
  cachedGet(stableKey('products', params), () => api.get('/products', { params }).then(responseData), 120000);

export const fetchCategoryFilters = (category = '') =>
  cachedGet(`filters:${category || 'all'}`, () => api.get('/products/filters', { params: category ? { category } : {} }).then(responseData), 300000);

export const fetchProductsByCategory = (category, params = {}) =>
  cachedGet(stableKey(`catProducts:${category}`, params), () => api.get(`/products/category/${encodeURIComponent(category)}`, { params }).then(responseData), 120000);

export const fetchFeaturedProducts = () =>
  cachedGet('featuredProducts', () => api.get('/products/featured').then(responseData), 120000);

export const fetchProductById = id =>
  cachedGet(`product:${id}`, () => api.get(`/products/${encodeURIComponent(id)}`).then(responseData), 120000);

export const getCachedProductPreview = id => {
  if (!id) return null;
  const target = String(id).toLowerCase();
  const direct = apiCache.get(`product:${id}`);
  if (direct && Date.now() < direct.expiresAt && direct.data) {
    return direct.data;
  }
  for (const [key, entry] of apiCache.entries()) {
    if (!entry?.data || Date.now() >= entry.expiresAt) continue;
    const list = Array.isArray(entry.data) ? entry.data : entry.data?.products;
    if (!Array.isArray(list)) continue;
    const match = list.find(p =>
      [p?._id, p?.id, p?.slug, p?.sku].some(v => v && String(v).toLowerCase() === target)
    );
    if (match) return match;
  }
  return null;
};

export const fetchCategories = () =>
  cachedGet('categories', () => api.get('/categories').then(responseData), 300000);

export const fetchPriceLists = () =>
  api.get('/price-lists').then(responseData);

export const fetchPriceListBySlug = slug =>
  api.get(`/price-lists/${encodeURIComponent(slug)}`).then(responseData);

export const fetchBrands = (params = {}) =>
  cachedGet(stableKey('brands', params), () => api.get('/brands', { params }).then(responseData), 300000);

export const createOrder = orderData =>
  api.post('/orders', orderData).then(responseData);

export const fetchOrderById = id =>
  api.get(`/orders/${encodeURIComponent(id)}`).then(responseData);

export const fetchMyOrders = () =>
  api.get('/orders/myorders').then(responseData);

export const cancelOrderApi = (id, reason) =>
  api.put(`/orders/${encodeURIComponent(id)}/cancel`, { reason }).then(responseData);

export const trackOrderApi = (orderNumber, phone) =>
  api.post('/orders/track', { orderNumber, phone }).then(responseData);

export const validateCouponApi = (code, cartTotal) =>
  api.post('/coupons/validate', { code, cartTotal }).then(responseData);

export const sendContactMessage = contactData =>
  api.post('/contact', contactData).then(responseData);

export const checkPincodeApi = pincode =>
  api.get(`/pincodes/check/${encodeURIComponent(pincode)}`).then(responseData);
