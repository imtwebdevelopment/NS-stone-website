import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Star, Check, Package } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useLocationContext } from '../../context/LocationContext';
import { getProductPricing, getProductBulkTiers } from '../../utils/productPricing';
import BestPriceModal from './BestPriceModal';
import ProductOptionsModal from './ProductOptionsModal';

export default function ProductCard({ product }) {
  const { addToCart, setIsCartOpen } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { location } = useLocationContext();
  const [addedAnimation, setAddedAnimation] = useState(false);
  const [bestPriceModalOpen, setBestPriceModalOpen] = useState(false);
  const [optionsModalOpen, setOptionsModalOpen] = useState(false);
  const productId = product.id || product._id || product.slug;
  const isWishlisted = isInWishlist(productId);
  const { originalPrice, effectivePrice, discountPercent, hasPrice, defaultVariant } = getProductPricing(product);
  const { bestPrice } = getProductBulkTiers(product, effectivePrice);
  const isLocationChecked = Boolean(location?.pincode);
  const isDeliverableToLocation = !isLocationChecked || location?.serviceable !== false;

  const activeVariants = Array.isArray(product.variants)
    ? product.variants.filter(v => v && v.isActive !== false)
    : [];
  const hasMultipleOptions = activeVariants.length > 1;
  const defaultVariantStock = defaultVariant && Number.isSafeInteger(Number(defaultVariant.stock)) && Number(defaultVariant.stock) >= 0
    ? Number(defaultVariant.stock)
    : null;
  const variantStocks = activeVariants
    .map(v => v?.stock)
    .filter(s => Number.isSafeInteger(Number(s)) && Number(s) >= 0)
    .map(Number);

  const availableStock = defaultVariantStock !== null
    ? (defaultVariantStock > 0 ? defaultVariantStock : Math.max(0, ...variantStocks))
    : variantStocks.length > 0
      ? Math.max(0, ...variantStocks)
      : (Number.isSafeInteger(product.stock) && product.stock >= 0 ? product.stock : null);
  const unavailable = availableStock === 0;
  const canPurchase = hasPrice && availableStock !== null && !unavailable;
  const availability = unavailable
    ? 'Out of Stock'
    : availableStock !== null
      ? `${availableStock} in stock`
      : 'Stock not listed';

  const buildCartPayload = () => {
    if (!defaultVariant) {
      return { ...product, price: effectivePrice, stock: availableStock };
    }
    const variantLabel = [defaultVariant.name, defaultVariant.size || defaultVariant.weight]
      .filter(Boolean)
      .join(' – ');
    return {
      ...product,
      price: effectivePrice,
      stock: defaultVariantStock ?? availableStock,
      size: variantLabel || product.size,
      variantId: defaultVariant._id ? String(defaultVariant._id) : '',
      variantName: defaultVariant.name || '',
      variantSku: defaultVariant.sku || '',
      selectedVariant: defaultVariant
    };
  };

  const handleAddToCart = e => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(buildCartPayload(), 1);
    setAddedAnimation(true);
    setTimeout(() => setAddedAnimation(false), 900);
  };

  const handleBuyNow = e => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(buildCartPayload(), 1);
    setIsCartOpen(true);
  };

  return (
    <div className="group relative bg-white flex flex-col h-full">
      {/* Image Box matching reference: white rounded-2xl card with light border & top-left blue Save ribbon */}
      <div className="relative w-full aspect-[4/5] rounded-2xl border border-[#E5E7EB] bg-white overflow-hidden">
        {/* Top-left Save Ribbon / Badge */}
        {discountPercent ? (
          <div
            className="absolute top-0 left-3 z-10 bg-[#0071CE] text-white px-2 pt-1.5 pb-2.5 text-center leading-tight pointer-events-none shadow-xs"
            style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%)' }}
          >
            <span className="block text-[9.5px] font-medium">Save</span>
            <span className="block text-[11px] font-bold">{discountPercent}%</span>
          </div>
        ) : product.badge ? (
          <span className="absolute top-2.5 left-2.5 z-10 bg-[#0071CE] text-white text-[10px] font-bold px-2 py-0.5 rounded tracking-wide uppercase pointer-events-none">
            {product.badge}
          </span>
        ) : null}

        {/* Top-right Wishlist Button */}
        <button
          onClick={e => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product);
          }}
          className={`absolute top-2.5 right-2.5 z-10 p-1.5 rounded-full transition-colors cursor-pointer active:scale-90 ${
            isWishlisted
              ? 'bg-rose-50 text-rose-600 border border-rose-200'
              : 'bg-white/90 text-neutral-400 hover:text-rose-600 border border-[#E5E7EB]'
          }`}
          title={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
          aria-label="Save to Wishlist"
        >
          <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isWishlisted ? 'fill-rose-600' : ''}`} />
        </button>

        {/* Product Image Link to PDP */}
        <Link
          to={`/product/${productId}`}
          state={{ productPreview: product }}
          className="w-full h-full p-0.5 flex items-center justify-center bg-white cursor-pointer"
        >
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
              className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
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
      </div>

      {/* Product Details Section below Image Box */}
      <div className="pt-2.5 sm:pt-3 flex-1 flex flex-col justify-between min-w-0">
        <div>
          {/* Price Row (matching reference: bold price + strikethrough MRP + Incl. of taxes) */}
          <div className="flex items-baseline gap-1.5 flex-wrap">
            {hasPrice ? (
              <>
                <span className="font-body text-[17px] sm:text-[21px] font-bold text-[#111827] tracking-tight leading-none">
                  ₹{Number(effectivePrice).toLocaleString('en-IN')}
                </span>
                {originalPrice != null && originalPrice > effectivePrice && (
                  <span className="text-[12px] sm:text-[13px] font-normal text-[#6B7280] line-through">
                    ₹{Number(originalPrice).toLocaleString('en-IN')}
                  </span>
                )}
                <span className="text-[11px] font-normal text-[#6B7280]">
                  (Incl. of taxes)
                </span>
              </>
            ) : (
              <span className="font-body text-[15px] sm:text-[17px] font-bold text-[#111827] tracking-tight leading-none">
                Price unavailable
              </span>
            )}
          </div>

          {/* Best price yellow pill (clickable to open Best Price modal) */}
          {hasPrice && bestPrice != null && (
            <div className="mt-1.5">
              <button
                type="button"
                onClick={e => {
                  e.preventDefault();
                  e.stopPropagation();
                  setBestPriceModalOpen(true);
                }}
                className="inline-flex items-center gap-1 bg-[#FFE500] hover:bg-[#F5DC00] text-[#111827] text-[11px] font-bold px-2 py-0.5 rounded cursor-pointer transition-colors"
              >
                <span>₹{Number(bestPrice).toLocaleString('en-IN')} Best price</span>
                <span className="text-[10px] tracking-tighter">&raquo;</span>
              </button>
            </div>
          )}

          {/* Product Title */}
          <Link to={`/product/${productId}`} state={{ productPreview: product }} className="block mt-1.5">
            <h3 className="font-body font-medium text-[13.5px] sm:text-[15.5px] text-[#111827] leading-[1.35] line-clamp-2 min-h-[38px] sm:min-h-[44px]">
              {product.name}
            </h3>
          </Link>

          {/* Short Description */}
          {product.shortDescription && (
            <p className="text-[11.5px] sm:text-[12.5px] font-normal text-[#6B7280] line-clamp-1 mt-0.5 leading-snug">
              {product.shortDescription}
            </p>
          )}

          {/* Brand, Stock & Rating Pill Tags */}
          <div className="flex items-center gap-1.5 flex-wrap mt-2">
            {product.brand && (
              <span className="bg-[#F3F4F6] text-[#374151] text-[10.5px] sm:text-[11px] font-medium px-2 py-0.5 rounded">
                {product.brand}
              </span>
            )}
            <span
              className={`text-[10.5px] sm:text-[11px] font-medium px-2 py-0.5 rounded ${
                availableStock > 0
                  ? (availableStock <= 5 || String(availability).toLowerCase().includes('left')
                      ? 'bg-orange-50 text-orange-700'
                      : 'bg-[#E8F7EE] text-[#167333]')
                  : 'bg-[#F3F4F6] text-[#6B7280]'
              }`}
            >
              {availability}
            </span>
            {isLocationChecked && !isDeliverableToLocation && (
              <span className="bg-rose-50 text-rose-700 text-[10.5px] sm:text-[11px] font-medium px-2 py-0.5 rounded">
                Unavailable at {location.pincode}
              </span>
            )}
            {product.rating != null && (
              <span className="inline-flex items-center gap-0.5 bg-[#FFFBEB] text-[#92400E] text-[10.5px] sm:text-[11px] font-medium px-1.5 py-0.5 rounded">
                <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                {Number(product.rating).toFixed(1)}{product.reviewsCount != null ? ` (${product.reviewsCount})` : ''}
              </span>
            )}
          </div>
        </div>

        {/* Bottom Single Outlined Add / Options Button (matching reference) */}
        <div className="pt-3 mt-auto">
          {hasMultipleOptions ? (
            <button
              type="button"
              onClick={e => {
                e.preventDefault();
                e.stopPropagation();
                setOptionsModalOpen(true);
              }}
              className="w-full font-body text-[13px] sm:text-[13.5px] font-semibold py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors border border-[#167333] bg-white hover:bg-[#F2FAF4] text-[#167333] cursor-pointer active:scale-98"
            >
              <span>{activeVariants.length} Options</span>
            </button>
          ) : canPurchase ? (
            <button
              onClick={handleAddToCart}
              className={`w-full font-body text-[13px] sm:text-[13.5px] font-semibold py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors border cursor-pointer active:scale-98 ${
                addedAnimation
                  ? 'bg-[#167333] text-white border-[#167333]'
                  : 'bg-white hover:bg-[#F2FAF4] text-[#167333] border-[#167333]'
              }`}
            >
              {addedAnimation ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Added</span>
                </>
              ) : (
                <span>Add</span>
              )}
            </button>
          ) : (
            <button
              type="button"
              disabled
              className="w-full bg-[#F9FAFB] text-[#6B7280] border border-[#E5E7EB] font-body text-xs font-semibold py-2 rounded-lg cursor-not-allowed"
            >
              {unavailable ? 'Out of Stock' : !hasPrice ? 'Price unavailable' : 'Stock not confirmed'}
            </button>
          )}
        </div>
      </div>

      <BestPriceModal
        isOpen={bestPriceModalOpen}
        onClose={() => setBestPriceModalOpen(false)}
        product={product}
        effectivePrice={effectivePrice}
      />

      <ProductOptionsModal
        isOpen={optionsModalOpen}
        onClose={() => setOptionsModalOpen(false)}
        product={product}
      />
    </div>
  );
}
