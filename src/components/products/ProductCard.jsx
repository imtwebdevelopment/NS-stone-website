import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, ShoppingCart, Star, Check, Package } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { getProductPricing } from '../../utils/productPricing';

export default function ProductCard({ product }) {
  const { addToCart, setIsCartOpen } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const [addedAnimation, setAddedAnimation] = useState(false);
  const productId = product.id || product._id || product.slug;
  const isWishlisted = isInWishlist(productId);
  const { originalPrice, effectivePrice, discountPercent, hasPrice } = getProductPricing(product);

  const availableStock = Number.isSafeInteger(product.stock) && product.stock >= 0
    ? product.stock
    : null;
  const unavailable = availableStock === 0;
  const canPurchase = hasPrice && availableStock !== null && !unavailable;
  const availability = unavailable
    ? 'Out of Stock'
    : availableStock !== null
      ? `${availableStock} in stock`
      : 'Stock not listed';

  const handleAddToCart = e => {
    e.preventDefault();
    e.stopPropagation();
    addToCart({ ...product, price: effectivePrice }, 1);
    setAddedAnimation(true);
    setTimeout(() => setAddedAnimation(false), 900);
  };

  const handleBuyNow = e => {
    e.preventDefault();
    e.stopPropagation();
    addToCart({ ...product, price: effectivePrice }, 1);
    setIsCartOpen(true);
  };

  return (
    <div className="group relative bg-white rounded-[10px] border border-[#E5E5E5] shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] hover:border-[#CCCCCC] transition-all duration-200 flex flex-col h-full overflow-hidden">

      {/* Top Badges & Wishlist Overlay */}
      <div className="absolute top-2 left-2 right-2 sm:top-2.5 sm:left-2.5 sm:right-2.5 flex items-center justify-between z-10 pointer-events-none">
        {discountPercent ? (
          <span className="bg-[#FFD000] text-[#222222] text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded tracking-wide uppercase">
            {discountPercent}% OFF
          </span>
        ) : product.badge ? (
          <span className="bg-[#2F941B] text-white text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded tracking-wider uppercase">
            {product.badge}
          </span>
        ) : (
          <span />
        )}

        <button
          onClick={e => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product);
          }}
          className={`pointer-events-auto p-1.5 rounded-full backdrop-blur-xs transition-all duration-200 shadow-2xs cursor-pointer active:scale-90 ${isWishlisted
            ? 'bg-rose-50 text-rose-600 hover:bg-rose-100 scale-105'
            : 'bg-white/90 text-neutral-400 hover:text-rose-600 hover:bg-white border border-neutral-200 hover:scale-105'
            }`}
          title={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
          aria-label="Save to Wishlist"
        >
          <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform ${isWishlisted ? 'fill-rose-600 scale-105' : ''}`} />
        </button>
      </div>

      {/* Product Image Link to PDP */}
      <Link
        to={`/product/${productId}`}
        className="relative w-full aspect-square p-3 sm:p-5 flex items-center justify-center bg-white overflow-hidden border-b border-neutral-100 cursor-pointer"
      >
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full max-h-[140px] xs:max-h-[160px] sm:max-h-[200px] object-contain transition-transform duration-500 ease-out group-hover:scale-106"
            loading="lazy"
            onError={(e) => {
              e.target.style.display = 'none';
              e.target.parentElement.innerHTML = '<span class=\"flex items-center justify-center w-full h-full\"><svg class=\"w-12 h-12 text-neutral-300\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><path d=\"m7.5 4.27 9 5.15\"/><path d=\"M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z\"/><path d=\"m3.3 7 8.7 5 8.7-5\"/><path d=\"M12 22V12\"/></svg></span>';
            }}
          />
        ) : (
          <Package className="w-12 h-12 text-neutral-300" aria-label="No product image" />
        )}
      </Link>

      {/* Product Details Section */}
      <div className="p-2 sm:p-4 flex-1 flex flex-col justify-between bg-white min-w-0">
        <div className="space-y-1">
          {/* Metadata Row: Brand & Stock Status */}
          <div className="flex items-center gap-1 font-body text-[11px] sm:text-[12px] text-[#888888] flex-wrap">
            {product.brand && <span className="text-[#171717] font-semibold tracking-wide">{product.brand}</span>}
            {product.brand && <span>•</span>}
            <span
              className={
                availableStock > 0
                  ? (availableStock <= 5 || String(availability).toLowerCase().includes('left')
                      ? 'text-orange-600 font-semibold'
                      : 'text-[#16803C] font-semibold')
                  : 'text-[#888888] font-normal'
              }
            >
              {availability}
            </span>
          </div>

          {/* Product Title with PDP Link */}
          <Link to={`/product/${productId}`}>
            <h3 className="font-body font-semibold text-[12px] sm:text-[17px] text-[#171717] leading-[1.35] line-clamp-2 min-h-[33px] sm:min-h-[48px] group-hover:text-[#16803C] transition-colors">
              {product.name}
            </h3>
          </Link>

          {/* Short Description */}
          {product.shortDescription && (
            <p className="text-xs sm:text-[13.5px] font-normal text-[#555555] line-clamp-1 font-['Inter'] leading-[1.5]">
              {product.shortDescription}
            </p>
          )}

          {/* Ratings & Customer Reviews */}
          {product.rating != null && (
            <div className="flex items-center gap-1 pt-0.5">
              <div className="flex text-amber-500">
                {[...Array(Math.round(product.rating))].map((_, i) => (
                  <Star key={i} className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 fill-amber-500 text-amber-500" />
                ))}
              </div>
              <span className="font-['Inter'] text-[9px] sm:text-[10px] text-neutral-500 font-medium">
                {Number(product.rating).toFixed(1)}{product.reviewsCount != null ? ` (${product.reviewsCount})` : ''}
              </span>
            </div>
          )}
        </div>

        {/* Pricing & Customer Purchase Actions */}
        <div className="pt-2.5 sm:pt-3 mt-2 sm:mt-3 border-t border-[#E5E5E5] flex flex-col justify-end">
          <div className="flex items-baseline gap-1.5 sm:gap-2 flex-wrap">
            {hasPrice ? (
              <>
                <span className="font-body text-[15px] sm:text-[24px] font-bold text-[#111111] tracking-tight leading-none">
                  ₹{Number(effectivePrice).toLocaleString('en-IN')}
                </span>
                {originalPrice != null && originalPrice > effectivePrice && (
                  <span className="text-[11px] sm:text-[13.5px] font-normal text-[#888888] line-through">
                    ₹{Number(originalPrice).toLocaleString('en-IN')}
                  </span>
                )}
                {discountPercent && (
                  <span className="text-[10.5px] sm:text-[12.5px] font-semibold text-[#16803C] bg-emerald-50 px-1.5 py-0.5 rounded">
                    {discountPercent}% OFF
                  </span>
                )}
              </>
            ) : (
              <span className="font-body text-[19px] sm:text-[24px] font-bold text-[#111111] tracking-tight leading-none">
                Price unavailable
              </span>
            )}
          </div>
          <p className="font-body text-[11px] sm:text-[12px] font-normal text-[#888888] mt-1">
            Incl. of taxes
          </p>

          {canPurchase ? (
            <div className="grid grid-cols-2 gap-1 sm:gap-2 mt-2">
              <button
                onClick={handleAddToCart}
                className={`w-full font-body text-[11px] sm:text-[13px] font-semibold py-1.5 sm:py-2 px-1 rounded-lg flex items-center justify-center gap-1 transition-all duration-150 border cursor-pointer active:scale-95 ${addedAnimation
                  ? 'bg-[#16834A] text-white border-[#16834A]'
                  : 'bg-[#328F1B] hover:bg-[#287515] text-white border-[#328F1B]'
                  }`}
              >
                {addedAnimation ? (
                  <>
                    <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    <span className="truncate">Added</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-3 h-3 sm:w-3.5 sm:h-3.5 flex-shrink-0" />
                    <span className="truncate">Add</span>
                  </>
                )}
              </button>

              <button
                onClick={handleBuyNow}
                className="w-full bg-white hover:bg-[#F7F7F7] text-[#222222] border border-[#E5E5E5] hover:border-[#CCCCCC] font-body text-[11px] sm:text-[13px] font-semibold py-1.5 sm:py-2 px-1 rounded-lg flex items-center justify-center gap-1 transition-all duration-150 cursor-pointer active:scale-95"
              >
                <ShoppingCart className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#2F941B] flex-shrink-0" />
                <span>Buy</span>
              </button>
            </div>
          ) : (
            <button type="button" disabled className="mt-2.5 w-full bg-[#F7F7F7] text-[#777777] border border-[#E5E5E5] font-body text-xs font-semibold py-2 rounded-lg cursor-not-allowed">
              {unavailable ? 'Out of Stock' : !hasPrice ? 'Price unavailable' : 'Stock not confirmed'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
