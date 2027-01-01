import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
  Truck,
  RotateCcw,
  Package
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { getCartItemKey } from '../utils/cartItems';
import { getCartItemPricing } from '../utils/productPricing';
import { useLocationContext } from '../context/LocationContext';
import CouponSection from '../components/cart/CouponSection';
import CartQuantityInput from '../components/cart/CartQuantityInput';

export default function Cart() {
  const {
    cart,
    removeFromCart,
    clearCart,
    updateQuantity,
    cartTotal,
    cartCount,
    cartDeliveryCharge,
    deliveryQuote,
    deliveryQuoteLoading,
    couponCode,
    couponDiscount,
    cartStockError,
    cartPricingLoading,
    cartPricingError
  } = useCart();
  const { location } = useLocationContext();

  const navigate = useNavigate();

  const finalShipping = Math.max(0, Number(cartDeliveryCharge) || 0);
  const isLocationUnserviceable = Boolean(location?.pincode && (location?.serviceable === false || deliveryQuote?.serviceable === false));
  const finalTotal = Math.max(0, cartTotal + finalShipping - couponDiscount);
  const hasUnpricedItems = cart.some(item => item.price === null || item.price === undefined || !Number.isFinite(Number(item.price)));

  if (cart.length === 0) {
    return (
      <div className="bg-white min-h-[70vh] py-12 sm:py-16 flex items-center">
        <div className="site-container max-w-xl mx-auto text-center bg-white p-6 sm:p-12 rounded-2xl border border-[#e2e3e1] shadow-2xs">
          <div className="w-14 h-14 sm:w-16 sm:h-16 bg-neutral-100 rounded-full flex items-center justify-center mx-auto mb-4 text-neutral-400">
            <ShoppingBag className="w-7 h-7 sm:w-8 sm:h-8" />
          </div>
          <h2 className="font-['Manrope'] font-bold text-xl sm:text-2xl text-black">Your Cart is Empty</h2>
          <p className="font-['Inter'] text-xs sm:text-sm text-neutral-500 mt-2 mb-6 leading-relaxed">
            Explore our professional marble polishing powders, tile adhesives, and diamond accessories.
          </p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 bg-[#328F1B] text-white font-semibold text-xs sm:text-sm px-6 py-3 rounded-lg hover:bg-[#287515] transition-colors shadow-xs"
          >
            <span>Explore All Products</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white min-h-screen py-6 sm:py-12">
      <div className="site-container">
        
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className="font-['Manrope'] font-bold text-xl sm:text-3xl text-black tracking-tight">
            Shopping Cart ({cartCount} {cartCount === 1 ? 'item' : 'items'})
          </h1>
          <p className="font-['Inter'] text-xs sm:text-sm text-neutral-500 mt-1">
            Delivery charges are calculated dynamically based on your selected products.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          
          {/* Cart Items List (8 cols on lg, full width on mobile) */}
          <div className="lg:col-span-8 space-y-4">
            {/* Clear Cart Action above products */}
            <div className="flex items-center justify-between gap-3">
              <span className="font-['Manrope'] text-sm sm:text-base font-semibold text-black">
                Products ({cart.length})
              </span>
              <button
                type="button"
                onClick={clearCart}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs font-semibold transition-colors cursor-pointer"
                title="Remove all products from cart"
                aria-label="Clear cart"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>
            <div className="bg-white rounded-2xl border border-[#e2e3e1] shadow-2xs divide-y divide-neutral-100 overflow-hidden">
              {cart.map(item => {
                const itemKey = getCartItemKey(item);
                const itemPricing = getCartItemPricing(item);
                return (
                <div key={itemKey} className="p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                  
                  {/* Thumbnail & Product Info */}
                  <div className="flex items-center gap-3.5 min-w-0">
                    <Link
                      to={`/product/${item.id}`}
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-neutral-50 border border-neutral-200 p-1.5 flex-shrink-0 flex items-center justify-center overflow-hidden"
                    >
                      {item.image ? (
                        <img src={item.image} alt={item.name} className="w-full h-full object-contain" />
                      ) : (
                        <Package className="w-7 h-7 text-neutral-300" aria-label="No product image" />
                      )}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] uppercase font-bold text-neutral-400 block tracking-wider truncate">
                        {item.brand}
                      </span>
                      <Link
                        to={`/product/${item.id}`}
                        className="font-['Manrope'] font-semibold text-xs sm:text-sm text-black hover:underline line-clamp-2 leading-snug"
                      >
                        {item.name}
                      </Link>
                      <div className="flex items-center gap-2 mt-1 text-xs text-neutral-500 flex-wrap">
                        {itemPricing.unitPrice == null ? (
                          <span className="font-bold text-black">Price unavailable</span>
                        ) : (
                          <>
                            {itemPricing.bestPriceApplied && (
                              <span className="text-neutral-400 line-through">
                                ₹{itemPricing.basePrice.toLocaleString('en-IN')}
                              </span>
                            )}
                            <span className="font-bold text-black">
                              ₹{itemPricing.unitPrice.toLocaleString('en-IN')}
                            </span>
                            {itemPricing.bestPriceApplied && itemPricing.appliedTier && (
                              <span className="text-[10px] font-semibold text-[#167333] bg-[#E8F7EE] px-1.5 py-0.5 rounded">
                                Best price • {itemPricing.appliedTier.units}+ units
                              </span>
                            )}
                          </>
                        )}
                        {item.size && <span>• {item.size}</span>}
                      </div>
                    </div>
                  </div>

                  {/* Quantity & Item Subtotal Row */}
                  <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-neutral-100">
                    <div className="flex items-center border border-neutral-300 focus-within:border-[#167333] rounded-lg overflow-hidden bg-white">
                      <button
                        onClick={() => updateQuantity(itemKey, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        className="p-1.5 sm:p-2 text-neutral-500 hover:text-black hover:bg-neutral-100 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <CartQuantityInput
                        value={item.quantity}
                        onChange={nextQty => updateQuantity(itemKey, nextQty)}
                        ariaLabel={`Quantity for ${item.name}`}
                        className="w-11 sm:w-14 py-1.5 px-1 text-center bg-transparent text-xs sm:text-sm font-bold text-black focus:outline-none"
                      />
                      <button
                        onClick={() => updateQuantity(itemKey, item.quantity + 1)}
                        disabled={!Number.isSafeInteger(item.stock) || item.quantity >= item.stock}
                        className="p-1.5 sm:p-2 text-neutral-500 hover:text-black hover:bg-neutral-100 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <span className="font-['Manrope'] font-bold text-sm sm:text-base text-black block">
                        {itemPricing.lineTotal == null ? 'Price unavailable' : `₹${itemPricing.lineTotal.toLocaleString('en-IN')}`}
                      </span>
                    </div>

                    <button
                      onClick={() => removeFromCart(itemKey)}
                      className="p-2 text-neutral-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Remove Item"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                </div>
                );
              })}
            </div>

            {/* Trust Features Bar */}
            <div className="grid grid-cols-3 gap-2 sm:gap-4 p-4 bg-white rounded-2xl border border-[#e2e3e1] text-center text-[10px] sm:text-xs text-neutral-600">
              <div className="flex flex-col items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span className="font-bold text-neutral-900">100% Genuine</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <Truck className="w-4 h-4 text-neutral-800" />
                <span className="font-bold text-neutral-900">Express Delivery</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <RotateCcw className="w-4 h-4 text-amber-700" />
                <span className="font-bold text-neutral-900">7-Day Return</span>
              </div>
            </div>
          </div>

          {/* Cart Summary & Checkout Sidebar (4 cols on lg, full width on mobile) */}
          <div className="lg:col-span-4 bg-white p-5 sm:p-6 rounded-2xl border border-[#e2e3e1] shadow-2xs space-y-5">
            <h3 className="font-['Manrope'] font-bold text-base sm:text-lg text-black pb-3 border-b border-neutral-100">
              Order Summary
            </h3>

            {/* Coupon Code Section */}
            <CouponSection redirectPath="/cart" />

            {/* Calculations Breakdown */}
            <div className="space-y-2.5 text-xs sm:text-sm text-neutral-600 pt-3 border-t border-neutral-100">
              <div className="flex justify-between">
                <span>Items Subtotal:</span>
                <span className="font-semibold text-black">₹{cartTotal.toLocaleString('en-IN')}</span>
              </div>

              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Coupon Discount:</span>
                  <span className="font-semibold">-₹{couponDiscount.toLocaleString('en-IN')}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span>Delivery Charge:</span>
                <span className="font-semibold text-black">
                  {!location?.pincode ? (
                    <span className="text-neutral-500 font-medium">Select location</span>
                  ) : deliveryQuoteLoading ? (
                    <span className="text-neutral-500 font-medium">Calculating...</span>
                  ) : isLocationUnserviceable ? (
                    <span className="text-rose-600 font-bold">Unavailable</span>
                  ) : finalShipping === 0 ? (
                    <span className="text-emerald-700 font-bold uppercase text-[11px]">FREE</span>
                  ) : (
                    `₹${finalShipping.toLocaleString('en-IN')}`
                  )}
                </span>
              </div>
              {deliveryQuote?.serviceable && deliveryQuote?.amountForFreeDelivery > 0 && (
                <p className="text-[11px] text-emerald-700 font-medium">
                  Add ₹{Number(deliveryQuote.amountForFreeDelivery).toLocaleString('en-IN')} more across eligible products for FREE delivery
                </p>
              )}
              {deliveryQuote?.serviceable && deliveryQuote?.freeDeliveryEligible === false && finalShipping > 0 && (
                <p className="text-[11px] text-neutral-500 font-medium">
                  Free delivery applies only when every cart item is enabled for free delivery and meets its product threshold.
                </p>
              )}

              <div className="flex justify-between pt-3 border-t border-neutral-200 text-base font-bold text-black">
                <span>Total Amount:</span>
                <span className="font-['Manrope'] text-lg sm:text-xl">
                  ₹{finalTotal.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Checkout Action */}
            <div className="pt-2">
              {cartPricingLoading && (
                <p className="mb-3 text-xs text-neutral-700 bg-neutral-50 border border-neutral-200 rounded-xl p-3">
                  Refreshing current product prices…
                </p>
              )}
              {cartPricingError && (
                <p className="mb-3 text-xs text-rose-900 bg-rose-50 border border-rose-200 rounded-xl p-3">
                  {cartPricingError}
                </p>
              )}
              {hasUnpricedItems && (
                <p className="mb-3 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-3">
                  Remove products without a current price before checkout.
                </p>
              )}
              {cartStockError && (
                <p role="alert" className="mb-3 text-xs text-rose-900 bg-rose-50 border border-rose-200 rounded-xl p-3">
                  {cartStockError}
                </p>
              )}
              {isLocationUnserviceable && (
                <p role="alert" className="mb-3 text-xs text-rose-900 bg-rose-50 border border-rose-200 rounded-xl p-3">
                  Delivery is unavailable at pincode {location.pincode}. Please change your delivery location before checkout.
                </p>
              )}
              <button
                onClick={() => navigate('/checkout')}
                disabled={hasUnpricedItems || Boolean(cartStockError) || isLocationUnserviceable || deliveryQuoteLoading}
                className="w-full bg-[#328F1B] hover:bg-[#287515] text-white font-bold text-sm py-3.5 px-4 rounded-lg flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
