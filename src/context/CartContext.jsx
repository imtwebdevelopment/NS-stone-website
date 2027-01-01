import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { resolveImageUrl } from '../services/apiClient';
import { fetchProductById, fetchDeliveryQuoteApi, fetchActiveCouponsApi, validateCouponApi } from '../services/api';
import { applyVariantBestPriceToItem, getCartItemPricing, getProductPricing } from '../utils/productPricing';
import { buildDeliveryQuoteItems } from '../utils/deliveryQuote';
import {
  buildCartKey,
  findCartItemIndex,
  getCartItemKey,
  removeCartItem,
  updateCartItemQuantity
} from '../utils/cartItems';
import { useLocationContext } from './LocationContext';
import { useAuth } from './AuthContext';

const DEFAULT_CART_CONTEXT = {
  cartItems: [],
  cart: [],
  cartCount: 0,
  cartSubtotal: 0,
  cartTotal: 0,
  cartDeliveryCharge: 0,
  deliveryQuote: null,
  deliveryQuoteLoading: false,
  cartPricingLoading: false,
  cartPricingError: '',
  cartStockError: '',
  cartStockMessage: '',
  couponCode: '',
  couponDiscount: 0,
  appliedCoupon: null,
  availableCoupons: [],
  couponsLoading: false,
  refreshCoupons: async () => {},
  isCartOpen: false,
  setIsCartOpen: () => {},
  addToCart: () => false,
  removeFromCart: () => {},
  updateQuantity: () => {},
  clearCart: () => {},
  applyCoupon: async () => ({ success: false, message: 'Cart is unavailable' }),
  removeCoupon: () => {}
};

const CartContext = createContext(DEFAULT_CART_CONTEXT);

export const CartProvider = ({ children }) => {
  const { location } = useLocationContext();
  const { isAuthenticated } = useAuth();
  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem('ns_stone_cart');
      const items = saved ? JSON.parse(saved) : [];
      return Array.isArray(items)
        ? items.map(item => {
            const id = item.id || item._id || item.productId || item.slug || '';
            const normalized = { ...item, id };
            return {
              ...normalized,
              cartKey: getCartItemKey(normalized),
              price: null,
              image: resolveImageUrl(item.image)
            };
          })
        : [];
    } catch (e) {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [couponsLoading, setCouponsLoading] = useState(false);
  const [cartPricingLoading, setCartPricingLoading] = useState(false);
  const [cartPricingError, setCartPricingError] = useState('');
  const [cartStockMessage, setCartStockMessage] = useState('');
  const [deliveryQuote, setDeliveryQuote] = useState(null);
  const [deliveryQuoteLoading, setDeliveryQuoteLoading] = useState(false);
  const quoteRequestIdRef = useRef(0);

  useEffect(() => {
    if (cartItems.length === 0) return undefined;
    let isCancelled = false;

    const refreshSavedCartPrices = async () => {
      setCartPricingLoading(true);
      const results = await Promise.all(cartItems.map(async item => {
        try {
          const product = await fetchProductById(item.id);
          const pricing = getProductPricing(product);
          if (!pricing.hasPrice) {
            return { id: item.id, error: new Error(`No current price is available for ${item.name}`) };
          }
          return { id: item.id, product, price: pricing.effectivePrice };
        } catch (error) {
          return { id: item.id, error };
        }
      }));

      if (isCancelled) return;
      const resultsById = new Map(results.map(result => [String(result.id), result]));
      setCartItems(currentItems => currentItems.map(item => {
        const result = resultsById.get(String(item.id));
        if (!result) return item;
        if (result.error) return { ...item, price: null, stock: null };
        const hasVariant = Boolean(item.variantId || item.variantSku || item.variantName || item.size);
        const variants = Array.isArray(result.product.variants) ? result.product.variants : [];
        const norm = v => String(v || '').trim().toLowerCase();
        const matchedVariant = hasVariant && variants.length > 0
          ? variants.find(v =>
              (item.variantId && v._id && String(v._id) === String(item.variantId)) ||
              (item.variantSku && v.sku && norm(v.sku) === norm(item.variantSku)) ||
              (item.variantName && v.name && norm(v.name) === norm(item.variantName)) ||
              (item.size && (norm(v.size) === norm(item.size) || norm(v.name) === norm(item.size)))
            ) || null
          : null;

        const effectiveStock = matchedVariant
          ? matchedVariant.stock
          : (item.variantId ? 0 : result.product.stock);
        const effectivePrice = matchedVariant && Number.isFinite(Number(matchedVariant.price)) && Number(matchedVariant.price) > 0
          ? Number(matchedVariant.price)
          : result.price;

        const vImg = matchedVariant?.image;
        const resolvedVariantImg = typeof vImg === 'string'
          ? resolveImageUrl(vImg)
          : (vImg && typeof vImg === 'object' && vImg.data)
            ? (vImg.data.startsWith('data:') ? vImg.data : `data:${vImg.contentType || 'image/webp'};base64,${vImg.data}`)
            : '';

        return applyVariantBestPriceToItem({
          ...item,
          ...result.product,
          id: item.id,
          quantity: item.quantity,
          price: effectivePrice,
          deliveryCharge: Math.max(0, Number(result.product.deliveryCharge) || 0),
          freeDeliveryEnabled: result.product.freeDeliveryEnabled === true,
          freeDeliveryMinOrder: result.product.freeDeliveryMinOrder ?? null,
          stock: effectiveStock,
          size: item.size || matchedVariant?.size || result.product.size || '',
          variantId: item.variantId || (matchedVariant?._id ? String(matchedVariant._id) : ''),
          variantName: item.variantName || matchedVariant?.name || '',
          variantSku: item.variantSku || matchedVariant?.sku || '',
          image: resolvedVariantImg || resolveImageUrl(result.product.image)
        }, matchedVariant);
      }));

      const failures = results.filter(result => result.error);
      setCartPricingError(failures.length > 0
        ? failures.map(result => result.error.message || 'Unable to refresh a cart product').join(' ')
        : '');
      setCartPricingLoading(false);
    };

    refreshSavedCartPrices();
    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      const compactCart = cartItems.map(item => ({
        id: item.id,
        name: item.name,
        slug: item.slug,
        brand: item.brand,
        price: item.price,
        deliveryCharge: Math.max(0, Number(item.deliveryCharge) || 0),
        freeDeliveryEnabled: item.freeDeliveryEnabled === true,
        freeDeliveryMinOrder: item.freeDeliveryMinOrder ?? null,
        stock: item.stock,
        quantity: item.quantity,
        size: item.size,
        variantId: item.variantId || '',
        variantName: item.variantName || '',
        variantSku: item.variantSku || '',
        bestPriceTiers: Array.isArray(item.bestPriceTiers) ? item.bestPriceTiers : [],
        bestPrice: item.bestPrice ?? null,
        bestPriceUnits: item.bestPriceUnits ?? null,
        cartKey: getCartItemKey(item),
        image: typeof item.image === 'string' && item.image.length < 50000 ? item.image : ''
      }));
      localStorage.setItem('ns_stone_cart', JSON.stringify(compactCart));
    } catch (e) {
      console.error('Failed to save cart to localStorage', e);
    }
  }, [cartItems]);

  const addToCart = (product, quantity = 1, options = {}) => {
    const shouldOpenDrawer = options?.openDrawer !== false;
    const id = product.id || product._id || product.slug;
    const variantSize = product.size || '';
    const cartKey = buildCartKey(id, variantSize, product.variantId, product.variantSku, product.variantName);
    const cartProduct = { ...product, id, size: variantSize, cartKey };
    const stock = product.stock;
    const existingQuantity = cartItems
      .filter(item => item.id === id)
      .reduce((sum, item) => sum + item.quantity, 0);
    if (!Number.isSafeInteger(stock) || stock < 0) {
      setCartStockMessage(`Stock availability for ${product.name} could not be confirmed. Refresh the product and try again.`);
      if (shouldOpenDrawer) setIsCartOpen(true);
      return false;
    }
    if (existingQuantity + quantity > stock) {
      setCartStockMessage(`Only ${stock} units are currently available for ${product.name}.`);
      if (shouldOpenDrawer) setIsCartOpen(true);
      return false;
    }
    setCartStockMessage('');
    setCartItems(prev => {
      const existing = prev.find(item => getCartItemKey(item) === cartKey);
      if (existing) {
        return prev.map(item =>
          getCartItemKey(item) === cartKey
            ? { ...item, ...cartProduct, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { ...cartProduct, quantity }];
    });
    if (shouldOpenDrawer) setIsCartOpen(true);
    return true;
  };

  const removeFromCart = targetKey => {
    setCartStockMessage('');
    setCartItems(prev => removeCartItem(prev, targetKey));
  };

  const updateQuantity = (targetKey, quantity) => {
    const nextQuantity = Number(quantity);
    if (!Number.isSafeInteger(nextQuantity) || nextQuantity < 0) {
      return false;
    }
    const itemIndex = findCartItemIndex(cartItems, targetKey);
    const item = itemIndex === -1 ? null : cartItems[itemIndex];
    if (!item) return false;
    if (nextQuantity > 0 &&
      (!Number.isSafeInteger(item.stock) || nextQuantity > item.stock)) {
      const availableStock = Number.isSafeInteger(item.stock) ? item.stock : 0;
      setCartStockMessage(`Only ${availableStock} units are currently available for ${item.name}.`);
      return false;
    }
    setCartStockMessage('');
    setCartItems(prev => updateCartItemQuantity(prev, targetKey, nextQuantity));
    return true;
  };

  const clearCart = () => {
    setCartItems([]);
    setCouponCode('');
    setAppliedCoupon(null);
    setCartStockMessage('');
  };

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const cartStockError = cartItems.reduce((message, item) => {
    if (message) return message;
    if (!Number.isSafeInteger(item.stock) || item.stock < 0) {
      return `Stock availability for ${item.name} could not be confirmed. Refresh the product before checkout.`;
    }
    if (item.stock === 0) {
      return `${item.name} is Out of Stock.`;
    }
    if (item.quantity > item.stock) {
      return `Only ${item.stock} units are currently available for ${item.name}.`;
    }
    return '';
  }, '') || cartStockMessage;
  const cartSubtotal = cartItems.reduce((sum, item) => {
    const { lineTotal } = getCartItemPricing(item);
    return sum + (Number.isFinite(lineTotal) ? lineTotal : 0);
  }, 0);
  const deliveryQuoteItems = buildDeliveryQuoteItems(cartItems);
  const deliveryQuoteItemsKey = JSON.stringify(deliveryQuoteItems);

  // Fetch location-based delivery quote whenever selected pincode, product subtotal, or product rules change
  useEffect(() => {
    const cleanPin = String(location?.pincode || '').trim();
    const reqId = ++quoteRequestIdRef.current;

    // Immediately invalidate previous quote so stale charges are never shown
    setDeliveryQuote(null);

    if (cartItems.length === 0 || !/^[1-9][0-9]{5}$/.test(cleanPin)) {
      setDeliveryQuoteLoading(false);
      return;
    }

    let cancelled = false;
    setDeliveryQuoteLoading(true);
    fetchDeliveryQuoteApi(cleanPin, cartSubtotal, deliveryQuoteItems)
      .then(quote => {
        if (!cancelled && reqId === quoteRequestIdRef.current && String(quote?.pincode || '').trim() === cleanPin) {
          setDeliveryQuote(quote);
        }
      })
      .catch(() => {
        if (!cancelled && reqId === quoteRequestIdRef.current) {
          setDeliveryQuote(null);
        }
      })
      .finally(() => {
        if (!cancelled && reqId === quoteRequestIdRef.current) {
          setDeliveryQuoteLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [location?.pincode, cartSubtotal, deliveryQuoteItemsKey]);

  const refreshCoupons = async () => {
    setCouponsLoading(true);
    try {
      const list = await fetchActiveCouponsApi();
      setAvailableCoupons(Array.isArray(list) ? list : []);
    } catch {
      setAvailableCoupons([]);
    } finally {
      setCouponsLoading(false);
    }
  };

  useEffect(() => {
    refreshCoupons();
  }, []);

  // Automatically clear any applied coupon if the user logs out
  useEffect(() => {
    if (!isAuthenticated && (couponCode || appliedCoupon)) {
      setCouponCode('');
      setAppliedCoupon(null);
    }
  }, [isAuthenticated, couponCode, appliedCoupon]);

  // Automatically remove applied coupon if cart subtotal drops below its minimum requirement
  useEffect(() => {
    if (appliedCoupon && cartSubtotal < (Number(appliedCoupon.minOrderAmount) || 0)) {
      setCouponCode('');
      setAppliedCoupon(null);
    }
  }, [appliedCoupon, cartSubtotal]);

  const couponDiscount = (() => {
    if (!isAuthenticated || !appliedCoupon || cartSubtotal <= 0) return 0;
    if (cartSubtotal < (Number(appliedCoupon.minOrderAmount) || 0)) return 0;
    let discount = 0;
    if (appliedCoupon.discountType === 'percentage') {
      discount = Math.round((cartSubtotal * (Number(appliedCoupon.discountValue) || 0)) / 100);
      if (appliedCoupon.maxDiscount != null && Number(appliedCoupon.maxDiscount) > 0) {
        discount = Math.min(discount, Number(appliedCoupon.maxDiscount));
      }
    } else {
      discount = Number(appliedCoupon.discountValue) || 0;
    }
    return Math.max(0, Math.min(discount, cartSubtotal));
  })();

  const applyCoupon = async code => {
    if (!isAuthenticated) {
      return {
        success: false,
        requiresAuth: true,
        message: 'Please log in or register to apply a coupon.'
      };
    }

    const normalized = String(code || '').trim().toUpperCase();
    if (!normalized) {
      return { success: false, message: 'Please enter or select a coupon code.' };
    }

    try {
      const res = await validateCouponApi(normalized, cartSubtotal);
      if (res?.valid && res?.coupon) {
        setCouponCode(res.code || normalized);
        setAppliedCoupon(res.coupon);
        return {
          success: true,
          discount: res.discount || 0,
          message: res.message || `Coupon ${normalized} applied!`
        };
      }
      return { success: false, message: res?.message || 'Invalid coupon code.' };
    } catch (error) {
      const msg = error?.response?.data?.message || error?.message || 'Could not apply coupon.';
      return {
        success: false,
        requiresAuth: error?.response?.status === 401,
        message: msg
      };
    }
  };

  const removeCoupon = () => {
    setCouponCode('');
    setAppliedCoupon(null);
  };

  const activeDeliveryQuote =
    deliveryQuote && String(deliveryQuote.pincode || '').trim() === String(location?.pincode || '').trim()
      ? deliveryQuote
      : null;

  const cartDeliveryCharge =
    cartItems.length === 0
      ? 0
      : activeDeliveryQuote && activeDeliveryQuote.serviceable
        ? Math.max(0, Number(activeDeliveryQuote.deliveryCharge) || 0)
        : 0;

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cart: cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartCount,
        cartSubtotal,
        cartTotal: cartSubtotal,
        cartDeliveryCharge,
        deliveryQuote: activeDeliveryQuote,
        deliveryQuoteLoading,
        cartPricingLoading,
        cartPricingError,
        cartStockError,
        couponCode,
        couponDiscount,
        appliedCoupon,
        availableCoupons,
        couponsLoading,
        refreshCoupons,
        applyCoupon,
        removeCoupon,
        isCartOpen,
        setIsCartOpen
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext) || DEFAULT_CART_CONTEXT;
