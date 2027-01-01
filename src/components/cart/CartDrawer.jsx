import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  ArrowRight,
  Truck,
  Package,
  MapPin,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { getCartItemKey } from '../../utils/cartItems';
import { getCartItemPricing } from '../../utils/productPricing';
import { useAuth } from '../../context/AuthContext';
import { useLocationContext } from '../../context/LocationContext';
import CouponSection from './CouponSection';
import CartQuantityInput from './CartQuantityInput';

export default function CartDrawer() {
  const navigate = useNavigate();
  const {
    isCartOpen,
    setIsCartOpen,
    cartItems,
    removeFromCart,
    clearCart,
    updateQuantity,
    cartCount,
    cartSubtotal,
    cartDeliveryCharge,
    deliveryQuote,
    deliveryQuoteLoading,
    cartStockError,
    cartStockMessage,
    couponCode,
    couponDiscount
  } = useCart();
  const { isAuthenticated } = useAuth();
  const { location, setIsLocationModalOpen } = useLocationContext();

  const [billExpanded, setBillExpanded] = useState(true);

  // Prevent background scrolling while drawer is open
  useEffect(() => {
    if (isCartOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isCartOpen]);

  if (!isCartOpen) return null;

  const deliveryCharge = Math.max(0, Number(cartDeliveryCharge) || 0);
  const isLocationUnserviceable = Boolean(location?.pincode && (location?.serviceable === false || deliveryQuote?.serviceable === false));
  const appliedDiscount = Math.max(0, Number(couponDiscount) || 0);
  const finalTotal = Math.max(0, cartSubtotal - appliedDiscount + deliveryCharge);
  const hasUnpricedItems = cartItems.some(
    item => item.price === null || item.price === undefined || !Number.isFinite(Number(item.price))
  );
  const stockAlert = cartStockError || cartStockMessage;

  const handleCheckoutClick = () => {
    setIsCartOpen(false);
    if (isAuthenticated) {
      navigate('/checkout');
    } else {
      navigate('/login?redirect=/checkout');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex justify-end font-body">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />

      {/* Right-side Slide-in Drawer: 100% width on mobile, ~560px on desktop */}
      <div className="relative z-10 w-full sm:w-[560px] max-w-full bg-white h-full shadow-2xl flex flex-col overflow-hidden">

        {/* Cart Header */}
        <div className="px-4 py-3.5 sm:px-6 sm:py-4 bg-white border-b border-[#E5E7EB] flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#E8F7EE] border border-[#BBF7D0] flex items-center justify-center text-[#167333] flex-shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div className="flex items-baseline gap-2">
              <h2 className="font-headline font-bold text-lg sm:text-[20px] text-[#111827] leading-tight">
                Shopping Cart
              </h2>
              <span className="text-xs sm:text-sm text-[#6B7280] font-medium">
                ({cartCount} {cartCount === 1 ? 'item' : 'items'})
              </span>
            </div>
          </div>
          <button
            onClick={() => setIsCartOpen(false)}
            className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto bg-[#F8FAFC] p-3.5 sm:p-5 space-y-3.5 min-h-0">

          {/* Delivery Location Bar */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <MapPin className="w-4 h-4 text-[#167333] flex-shrink-0" />
              <div className="text-xs sm:text-sm truncate">
                <span className="text-[#6B7280]">Delivery Location: </span>
                <span className="font-bold text-[#111827]">
                  {location?.pincode || 'Select Pincode'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsLocationModalOpen(true)}
              className="text-xs font-bold text-[#167333] hover:text-[#125C29] cursor-pointer flex-shrink-0"
            >
              Change
            </button>
          </div>

          {cartItems.length === 0 ? (
            /* Empty Cart State */
            <div className="bg-white border border-[#E5E5E5] rounded-[10px] text-center py-12 px-4">
              <div className="w-14 h-14 bg-[#F7F7F7] rounded-full flex items-center justify-center mx-auto text-[#999999] mb-3">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <h3 className="font-headline font-bold text-lg text-[#222222]">
                Your Cart Is Empty
              </h3>
              <p className="text-sm text-[#777777] max-w-xs mx-auto mt-1 leading-relaxed">
                Explore our stone care and surface solution products.
              </p>
              <button
                onClick={() => setIsCartOpen(false)}
                className="mt-5 btn-primary px-6 py-2.5 text-sm cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <>
              {/* Delivery Time Information */}
              <div className="bg-white border border-[#E5E5E5] rounded-[10px] p-3.5 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center text-[#2F941B] flex-shrink-0">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#222222]">
                    {location?.serviceable !== false
                      ? (location?.estimatedDelivery || 'Standard delivery in 2–4 days')
                      : 'Delivery unavailable for this pincode'}
                  </p>
                  <p className="text-xs text-[#777777]">
                    Shipment of {cartCount} {cartCount === 1 ? 'item' : 'items'}
                  </p>
                </div>
              </div>

              {/* Stock Alert */}
              {stockAlert && (
                <div className="bg-rose-50 border border-rose-200 text-[#D9304F] text-xs font-semibold px-3.5 py-2.5 rounded-lg">
                  {stockAlert}
                </div>
              )}

              {/* Clear Cart Action above products */}
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs sm:text-sm font-semibold text-[#111827]">
                  Products ({cartItems.length})
                </span>
                <button
                  type="button"
                  onClick={clearCart}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs font-semibold transition-colors cursor-pointer"
                  title="Remove all products from cart"
                  aria-label="Clear cart"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              </div>

              {/* Cart Product Cards */}
              <div className="space-y-3">
                {cartItems.map(item => {
                  const itemKey = getCartItemKey(item);
                  const {
                    basePrice,
                    unitPrice,
                    lineTotal: itemTotal,
                    bestPriceApplied,
                    appliedTier
                  } = getCartItemPricing(item);
                  const maxStock = Number.isFinite(Number(item.stock)) ? Number(item.stock) : 999;

                  return (
                    <div
                      key={itemKey}
                      className="bg-white border border-[#E5E5E5] rounded-[10px] p-3.5 sm:p-4 flex gap-3.5"
                    >
                      {/* Left: Product Image */}
                      <div className="w-20 h-20 sm:w-22 sm:h-22 rounded-lg border border-[#E5E5E5] bg-white p-1.5 flex items-center justify-center flex-shrink-0">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <Package className="w-7 h-7 text-[#CCCCCC]" />
                        )}
                      </div>

                      {/* Middle: Name, Variant, Quantity */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-semibold text-[15px] text-[#222222] leading-snug line-clamp-2">
                              {item.name}
                            </h3>
                            <button
                              type="button"
                              onClick={() => removeFromCart(itemKey)}
                              className="text-[#999999] hover:text-[#D9304F] p-1 transition-colors cursor-pointer flex-shrink-0"
                              title="Remove item"
                              aria-label="Remove item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          {/* Variant / Color / Size / SKU */}
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-xs text-[#777777]">
                            {(item.variantName || item.size) && (
                              <span>Variant: <strong className="text-[#222222]">{item.variantName || item.size}</strong></span>
                            )}
                            {item.color && (
                              <span>Color: <strong className="text-[#222222]">{item.color}</strong></span>
                            )}
                            {item.variantSku && (
                              <span>SKU: {item.variantSku}</span>
                            )}
                          </div>
                        </div>

                        {/* Bottom: Quantity Controls + Item Total */}
                        <div className="flex items-center justify-between gap-2 mt-3">
                          <div className="inline-flex items-center border border-[#E5E5E5] focus-within:border-[#167333] rounded-lg bg-white">
                            <button
                              type="button"
                              onClick={() => updateQuantity(itemKey, item.quantity - 1)}
                              disabled={item.quantity <= 1}
                              className="px-2.5 py-1.5 text-[#222222] hover:bg-[#F7F7F7] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer rounded-l-lg"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <CartQuantityInput
                              value={item.quantity}
                              onChange={nextQty => updateQuantity(itemKey, nextQty)}
                              ariaLabel={`Quantity for ${item.name}`}
                              className="w-12 sm:w-14 px-1 py-1 text-center bg-transparent text-xs sm:text-sm font-bold text-[#222222] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => updateQuantity(itemKey, item.quantity + 1)}
                              disabled={item.quantity >= maxStock}
                              className="px-2.5 py-1.5 text-[#222222] hover:bg-[#F7F7F7] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer rounded-r-lg"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="text-right">
                            <span className="font-bold text-base sm:text-[17px] text-[#222222]">
                              {itemTotal != null && Number.isFinite(itemTotal) ? `₹${itemTotal.toLocaleString('en-IN')}` : '—'}
                            </span>
                            {bestPriceApplied && appliedTier && (
                              <span className="block mt-0.5 text-[10.5px] text-[#6B7280] leading-tight">
                                <span className="line-through">₹{Number(basePrice).toLocaleString('en-IN')}</span>{' '}
                                <span className="font-semibold text-[#167333]">₹{Number(unitPrice).toLocaleString('en-IN')}/unit</span>
                                <span className="block text-[10px] font-semibold text-[#167333]">
                                  Best price • {appliedTier.units}+ units
                                </span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Coupons Section */}
              <div className="bg-white border border-[#E5E5E5] rounded-[10px] p-3.5 sm:p-4">
                <CouponSection
                  onNavigateToLogin={() => setIsCartOpen(false)}
                  redirectPath="/cart"
                />
              </div>

              {/* Expandable Bill Details */}
              <div className="bg-white border border-[#E5E5E5] rounded-[10px] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setBillExpanded(prev => !prev)}
                  className="w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer hover:bg-[#F7F7F7] transition-colors"
                >
                  <span className="font-semibold text-[15px] text-[#222222]">Bill Details</span>
                  {billExpanded ? (
                    <ChevronUp className="w-4 h-4 text-[#777777]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#777777]" />
                  )}
                </button>
                {billExpanded && (
                  <div className="px-4 pb-4 pt-1 border-t border-[#E5E5E5] space-y-2 text-sm">
                    <div className="flex justify-between text-[#666666]">
                      <span>Subtotal (Inclusive of GST)</span>
                      <span className="font-semibold text-[#222222]">₹{cartSubtotal.toLocaleString('en-IN')}</span>
                    </div>
                    {appliedDiscount > 0 && (
                      <div className="flex justify-between text-[#16834A]">
                        <span>Coupon Discount{couponCode ? ` (${couponCode})` : ''}</span>
                        <span className="font-semibold">-₹{appliedDiscount.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#666666]">
                      <span>Delivery Charge</span>
                      <span className="font-semibold text-[#222222]">
                        {!location?.pincode
                          ? 'Select location'
                          : deliveryQuoteLoading
                            ? <span className="text-[#6B7280] font-medium">Calculating...</span>
                            : isLocationUnserviceable
                              ? <span className="text-rose-600">Unavailable</span>
                              : deliveryCharge === 0
                                ? <span className="text-[#167333] font-bold">FREE</span>
                                : `₹${deliveryCharge.toLocaleString('en-IN')}`}
                      </span>
                    </div>
                    {deliveryQuote?.serviceable && deliveryQuote?.amountForFreeDelivery > 0 && (
                      <p className="text-[11px] text-[#167333] font-medium">
                        Add ₹{Number(deliveryQuote.amountForFreeDelivery).toLocaleString('en-IN')} more across eligible products for FREE delivery
                      </p>
                    )}
                    {deliveryQuote?.serviceable && deliveryQuote?.freeDeliveryEligible === false && deliveryCharge > 0 && (
                      <p className="text-[11px] text-[#6B7280] font-medium">
                        Free delivery applies only when every cart item is enabled for free delivery and meets its product threshold.
                      </p>
                    )}
                    <div className="flex justify-between pt-2 border-t border-[#E5E5E5] font-bold text-base text-[#222222]">
                      <span>Grand Total</span>
                      <span>₹{finalTotal.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Fixed Bottom Checkout Section */}
        {cartItems.length > 0 && (
          <div className="bg-white border-t border-[#E5E7EB] p-4 sm:p-5 flex-shrink-0 shadow-[0_-4px_12px_rgba(0,0,0,0.04)]">
            <div className="flex items-center justify-between text-xs text-[#6B7280] mb-1">
              <span>Subtotal: ₹{cartSubtotal.toLocaleString('en-IN')}</span>
              <span>
                Delivery:{' '}
                {!location?.pincode
                  ? 'Select location'
                  : deliveryQuoteLoading
                    ? 'Calculating...'
                    : isLocationUnserviceable
                      ? 'Unavailable'
                      : deliveryCharge === 0
                        ? 'FREE'
                        : `₹${deliveryCharge.toLocaleString('en-IN')}`}
              </span>
            </div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-[#111827]">Total Amount</span>
              <span className="text-lg font-bold text-[#111827]">₹{finalTotal.toLocaleString('en-IN')}</span>
            </div>
            {isLocationUnserviceable && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 mb-2.5">
                Delivery is unavailable at pincode {location.pincode}. Change location to place an order.
              </p>
            )}
            <button
              type="button"
              disabled={hasUnpricedItems || isLocationUnserviceable || deliveryQuoteLoading}
              onClick={handleCheckoutClick}
              className="w-full bg-[#167333] hover:bg-[#125C29] text-white rounded-xl py-3.5 px-4 flex items-center justify-center gap-2 text-[15px] font-bold cursor-pointer transition-colors disabled:opacity-60"
            >
              <span>{isAuthenticated ? 'Proceed to Order' : 'Login to Place Order'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
