import React, { useState, useEffect } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import {
  Star,
  ShoppingBag,
  ShoppingCart,
  Heart,
  Truck,
  ShieldCheck,
  RotateCcw,
  Plus,
  Minus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Info,
  Clock,
  Sparkles,
  Award,
  MessageCircle,
  Check,
  Package
} from 'lucide-react';
import { fetchProductById, fetchProducts, getCachedProductPreview, resolveImageUrl } from '../services/api';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useLocationContext } from '../context/LocationContext';
import ProductCard from '../components/products/ProductCard';
import ProductDetailSkeleton from '../components/products/ProductDetailSkeleton';
import { DEFAULT_SEO, applyDocumentSeo, buildProductSeoMeta } from '../utils/seo';
import BestPriceModal from '../components/products/BestPriceModal';
import {
  getConfiguredBestPrice,
  getDefaultDisplayVariant,
  getProductPricing,
  getVariantPricing,
  getVariantEffectiveStock
} from '../utils/productPricing';
import { getProductFreeDeliveryThreshold } from '../utils/deliveryQuote';

const normalizeAttrVal = value => String(value || '').trim().toLowerCase();
const isColourAttrName = name => ['colour', 'color', 'shade'].includes(normalizeAttrVal(name));

const resolveVariantImgValue = img => {
  if (!img) return '';
  if (typeof img === 'string') return resolveImageUrl(img);
  if (typeof img === 'object' && img.data) {
    return img.data.startsWith('data:')
      ? resolveImageUrl(img.data)
      : `data:${img.contentType || 'image/webp'};base64,${img.data}`;
  }
  return '';
};

const getBaseProductImage = prod => {
  const raw = prod?.primaryImage || prod?.image || (Array.isArray(prod?.productImages) ? prod.productImages[0] : '') || '';
  return raw ? resolveImageUrl(raw) : '';
};

const findOptionImageForSelection = (prod, attrsSelection) => {
  if (!Array.isArray(prod?.attributes)) return '';
  const colourAttr = prod.attributes.find(a => isColourAttrName(a.name) && attrsSelection?.[a.name]);
  const attrsToCheck = colourAttr ? [colourAttr, ...prod.attributes] : prod.attributes;
  for (const attr of attrsToCheck) {
    const selectedVal = attrsSelection?.[attr.name];
    if (!selectedVal) continue;
    const matchedOpt = (attr.options || []).find(
      o => normalizeAttrVal(o.label || o.value) === normalizeAttrVal(selectedVal) && o.image
    );
    if (matchedOpt?.image) return resolveImageUrl(matchedOpt.image);
  }
  return '';
};

const getActiveProductVariants = prod =>
  Array.isArray(prod?.variants)
    ? prod.variants.filter(
        v =>
          v &&
          v.isActive !== false &&
          (v.name || v.size || v.weight || v.colorName || (Array.isArray(v.attributes) && v.attributes.length > 0))
      )
    : [];

const findVariantMatchingAttrs = (variants, attributesList, attrsSelection, requireAll = true) => {
  const relevantAttrs = (attributesList || []).filter(a => Boolean(attrsSelection?.[a.name]));
  if (requireAll && relevantAttrs.length !== (attributesList || []).length) return null;
  if (relevantAttrs.length === 0) return null;

  return variants.find(v => {
    if (!Array.isArray(v.attributes) || v.attributes.length === 0) return false;
    return relevantAttrs.every(a => {
      const va = v.attributes.find(item => normalizeAttrVal(item.name) === normalizeAttrVal(a.name));
      return va && normalizeAttrVal(va.value) === normalizeAttrVal(attrsSelection[a.name]);
    });
  }) || null;
};

const buildInitialVariantState = prod => {
  const activeVariants = getActiveProductVariants(prod);
  const defaultVariant = getDefaultDisplayVariant(prod) || activeVariants[0] || null;
  const initialAttrs = {};

  if (Array.isArray(prod?.attributes) && prod.attributes.length > 0) {
    for (const attr of prod.attributes) {
      const opts = Array.isArray(attr.options) ? attr.options : [];
      const fromVariant = Array.isArray(defaultVariant?.attributes)
        ? defaultVariant.attributes.find(item => normalizeAttrVal(item.name) === normalizeAttrVal(attr.name))
        : null;
      if (fromVariant) {
        const matchedOpt = opts.find(o => normalizeAttrVal(o.label || o.value) === normalizeAttrVal(fromVariant.value));
        initialAttrs[attr.name] = matchedOpt ? (matchedOpt.label || matchedOpt.value) : fromVariant.value;
      } else if (opts.length === 1) {
        initialAttrs[attr.name] = opts[0].label || opts[0].value || '';
      }
    }
  }

  const matchedVariant = Array.isArray(prod?.attributes) && prod.attributes.length > 0
    ? (findVariantMatchingAttrs(activeVariants, prod.attributes, initialAttrs, true) || defaultVariant)
    : defaultVariant;

  const initialImg =
    resolveVariantImgValue(matchedVariant?.image) ||
    findOptionImageForSelection(prod, initialAttrs) ||
    getBaseProductImage(prod);

  return { initialAttrs, matchedVariant, initialImg };
};

const SHADE_NAME_HEX_MAP = [
  ['bright white', '#F5F6F7'],
  ['white', '#F3F4F6'],
  ['platinum', '#6D7375'],
  ['silk', '#E8E3D9'],
  ['almond', '#DFCBB2'],
  ['mocha', '#7A5C48'],
  ['midnight black', '#1C1E21'],
  ['raven', '#26282A'],
  ['black', '#1F2937'],
  ['burgandy', '#6B2737'],
  ['burgundy', '#6B2737'],
  ['silver shadow', '#A7ACB0'],
  ['silver', '#B8BDC2'],
  ['sable', '#5C493E'],
  ['slate gray', '#6C7378'],
  ['slate grey', '#6C7378'],
  ['smoke gray', '#8C9296'],
  ['smoke grey', '#8C9296'],
  ['grey', '#8B9094'],
  ['gray', '#8B9094'],
  ['marble beige', '#D8C7AF'],
  ['beige', '#D8C7AF'],
  ['sauterne', '#D2BC8D'],
  ['ivory', '#EFEAD8'],
  ['cream', '#F2EAD3'],
  ['brown', '#6F4E37'],
  ['terracotta', '#A6543E']
];

const resolveShadeHex = (label, explicitHex) => {
  const cleanHex = explicitHex && /^#[0-9a-fA-F]{3,8}$/.test(String(explicitHex).trim())
    ? String(explicitHex).trim()
    : null;
  const lower = String(label || '').trim().toLowerCase();
  const isDefaultBlack = cleanHex && (cleanHex.toLowerCase() === '#000000' || cleanHex.toLowerCase() === '#000');
  const labelIsBlack = lower.includes('black') || lower.includes('raven');

  if (cleanHex && (!isDefaultBlack || labelIsBlack)) {
    return cleanHex;
  }
  if (lower) {
    for (const [key, hex] of SHADE_NAME_HEX_MAP) {
      if (lower.includes(key)) return hex;
    }
  }
  return cleanHex;
};

const isLightHex = hex => {
  const clean = String(hex || '').replace('#', '');
  if (clean.length !== 6 && clean.length !== 3) return false;
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.68;
};

export default function ProductDetail() {
  const { id } = useParams();
  const routeLocation = useLocation();
  const { addToCart, setIsCartOpen } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { location: deliveryLocation, setIsLocationModalOpen } = useLocationContext();

  const initialPreview = routeLocation.state?.productPreview || getCachedProductPreview(id);
  const [product, setProduct] = useState(initialPreview);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(!initialPreview);
  const [loadError, setLoadError] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [addedNotice, setAddedNotice] = useState(false);
  const [expandedAccordions, setExpandedAccordions] = useState({});
  const [selectedImage, setSelectedImage] = useState(
    initialPreview ? (initialPreview.primaryImage || initialPreview.image || '') : ''
  );
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [selectedAttributes, setSelectedAttributes] = useState({});
  const [variantError, setVariantError] = useState('');
  const [bestPriceModalOpen, setBestPriceModalOpen] = useState(false);
  const [selectedShade, setSelectedShade] = useState(null);

  useEffect(() => {
    let active = true;
    const preview = routeLocation.state?.productPreview || getCachedProductPreview(id);
    setProduct(preview || null);
    setRelatedProducts([]);
    setSelectedImage(preview ? (preview.primaryImage || preview.image || '') : '');
    setSelectedVariant(null);
    setSelectedAttributes({});
    setVariantError('');
    setSelectedShade(null);
    setExpandedAccordions({});
    setLoading(!preview);
    setLoadError('');
    if (preview) {
      window.scrollTo(0, 0);
    }

    fetchProductById(id)
      .then(found => {
        if (!active) return;
        setProduct(found);
        const { initialAttrs, matchedVariant, initialImg } = buildInitialVariantState(found);
        setSelectedAttributes(initialAttrs);
        setSelectedVariant(matchedVariant);
        if (initialImg) {
          setSelectedImage(initialImg);
        }
        setLoading(false);
        if (!preview) {
          window.scrollTo(0, 0);
        }

        // Load related products in the background without blocking the main product view
        if (found.category) {
          fetchProducts({ category: found.category, limit: 5, fields: 'card' })
            .then(related => {
              if (active) {
                setRelatedProducts((related.products || [])
                  .filter(item => String(item._id || item.id || item.slug) !== String(found._id || found.id || found.slug))
                  .slice(0, 4));
              }
            })
            .catch(() => {});
        }
      })
      .catch(error => {
        if (active) {
          if (!preview) {
            setLoadError(error.message || 'Unable to load this product');
          }
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (!product?.name) return undefined;
    applyDocumentSeo(buildProductSeoMeta(product));
    return () => {
      applyDocumentSeo(DEFAULT_SEO);
    };
  }, [product]);

  if (loading) {
    return <ProductDetailSkeleton />;
  }

  if (!product) {
    return (
      <div className="site-container py-20 text-center">
        <h2 className="font-['Manrope'] font-bold text-2xl text-black">Product Not Found</h2>
        <p className="text-sm text-neutral-500 mt-2">{loadError || 'The product you are looking for does not exist or has been moved.'}</p>
        <Link
          to="/products"
          className="mt-6 inline-block bg-black text-[#ffdf9c] font-semibold text-xs px-5 py-2.5 rounded-md"
        >
          Browse Catalog
        </Link>
      </div>
    );
  }

  const productId = product.id || product._id || product.slug;
  const isWishlisted = isInWishlist(productId);

  const { originalPrice, discountPrice, effectivePrice, discountPercent, hasPrice } = getProductPricing(product);
  const configuredBestPrice = getConfiguredBestPrice(product);
  const productFreeDeliveryThreshold = getProductFreeDeliveryThreshold(product);

  const variantsList = getActiveProductVariants(product);
  const hasVariants = variantsList.length > 0;
  const hasColorVariants = variantsList.some(v => Boolean(v.colorHex || v.colorName));

  const partialMatchedVariant = !selectedVariant && Array.isArray(product?.attributes) && product.attributes.length > 0
    ? findVariantMatchingAttrs(variantsList, product.attributes, selectedAttributes, false)
    : null;
  const pricingVariant = selectedVariant || partialMatchedVariant;
  const variantPricing = getVariantPricing(pricingVariant);

  const displayedPrice = variantPricing.hasPrice ? variantPricing.effectivePrice : effectivePrice;
  const displayedRegularPrice = variantPricing.hasPrice
    ? (variantPricing.originalPrice > variantPricing.effectivePrice
        ? variantPricing.originalPrice
        : variantPricing.effectivePrice)
    : (hasPrice && originalPrice != null ? originalPrice : effectivePrice);
  const displayedHasDiscount = variantPricing.hasPrice
    ? (variantPricing.discountPrice != null && variantPricing.originalPrice > variantPricing.effectivePrice)
    : (discountPrice != null && originalPrice != null && discountPrice < originalPrice);
  const displayedDiscountPercent = variantPricing.hasPrice
    ? variantPricing.discountPercent
    : discountPercent;
  const displayedHasPrice = variantPricing.hasPrice || hasPrice;

  const availableStock = getVariantEffectiveStock(pricingVariant, product);
  const unavailable = availableStock === 0;
  const canPurchase = displayedHasPrice && availableStock !== null && !unavailable;
  const availability = unavailable
    ? 'Out of Stock'
    : availableStock !== null
      ? `${availableStock} in stock`
      : 'Stock not listed';

  const resolveVariantImageSrc = resolveVariantImgValue;

  const getVariantLabel = v => {
    if (!v) return '';
    if (v.price != null && Number.isFinite(Number(v.price)) && Number(v.price) > 0) {
      return `${v.name} – ₹${Number(v.price).toLocaleString('en-IN')}`;
    }
    return [v.name, v.size || v.weight].filter(Boolean).join(' – ');
  };

  const clearSelectedVariant = () => {
    setSelectedVariant(null);
    setVariantError('');
    setSelectedShade(null);
    setSelectedImage(getBaseProductImage(product));
    if (product.stock != null && Number.isSafeInteger(Number(product.stock)) && quantity > Number(product.stock)) {
      setQuantity(Math.max(1, Number(product.stock)));
    }
  };

  const handleAddToCart = () => {
    if (hasVariants && !selectedVariant) {
      setVariantError('Please select a product variant before continuing.');
      return;
    }
    setVariantError('');
    const variantLabel = selectedVariant
      ? [selectedVariant.name, selectedVariant.size || selectedVariant.weight].filter(Boolean).join(' – ')
      : product.size;
    addToCart(
      {
        ...product,
        price: displayedPrice,
        stock: availableStock,
        image: resolveVariantImageSrc(selectedVariant?.image) || product.image,
        size: variantLabel || product.size,
        variantId: selectedVariant?._id ? String(selectedVariant._id) : '',
        variantName: selectedVariant?.name || '',
        variantSku: selectedVariant?.sku || '',
        selectedVariant
      },
      quantity
    );
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 2000);
  };

  const handleBuyNow = () => {
    if (hasVariants && !selectedVariant) {
      setVariantError('Please select a product variant before continuing.');
      return;
    }
    setVariantError('');
    const variantLabel = selectedVariant
      ? [selectedVariant.name, selectedVariant.size || selectedVariant.weight].filter(Boolean).join(' – ')
      : product.size;
    addToCart(
      {
        ...product,
        price: displayedPrice,
        stock: availableStock,
        image: resolveVariantImageSrc(selectedVariant?.image) || product.image,
        size: variantLabel || product.size,
        variantId: selectedVariant?._id ? String(selectedVariant._id) : '',
        variantName: selectedVariant?.name || '',
        variantSku: selectedVariant?.sku || '',
        selectedVariant
      },
      quantity
    );
    setIsCartOpen(true);
  };

  return (
    <div className="bg-white min-h-screen py-4 sm:py-8 lg:py-10">
      <div className="site-container">

        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-2 text-sm text-[#777777] font-body mb-5 sm:mb-6 select-none flex-wrap">
          <Link to="/" className="hover:text-[#2F941B] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-4 h-4 text-[#CCCCCC]" />
          <Link to="/products" className="hover:text-[#2F941B] transition-colors">
            Catalog
          </Link>
          <ChevronRight className="w-4 h-4 text-[#CCCCCC]" />
          <Link
            to={`/products?category=${encodeURIComponent(product.category)}`}
            className="hover:text-[#2F941B] transition-colors truncate max-w-[200px] sm:max-w-[280px]"
          >
            {product.categoryName || product.category}
          </Link>
          <ChevronRight className="w-4 h-4 text-[#CCCCCC]" />
          <span className="text-[#222222] font-semibold truncate max-w-[200px] sm:max-w-[300px]">
            {product.name}
          </span>
        </nav>

        {/* Product Details Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 bg-white">

          {/* Left Column: Product Image Gallery */}
          <div className="lg:col-span-6 space-y-4">
            {(() => {
              const galleryImages = Array.from(
                new Set([
                  product.primaryImage,
                  product.image,
                  ...(Array.isArray(product.additionalImages) ? product.additionalImages : []),
                  ...(Array.isArray(product.productImages) ? product.productImages : [])
                ].filter(Boolean))
              );

              const currentImg = selectedImage || product.image || galleryImages[0] || '';
              const currentIndex = galleryImages.indexOf(currentImg);

              const handlePrevImage = e => {
                e.stopPropagation();
                setSelectedShade(null);
                if (galleryImages.length <= 1) return;
                const nextIndex = currentIndex <= 0 ? galleryImages.length - 1 : currentIndex - 1;
                setSelectedImage(galleryImages[nextIndex]);
              };

              const handleNextImage = e => {
                e.stopPropagation();
                setSelectedShade(null);
                if (galleryImages.length <= 1) return;
                const nextIndex = currentIndex >= galleryImages.length - 1 ? 0 : currentIndex + 1;
                setSelectedImage(galleryImages[nextIndex]);
              };

              return (
                <>
                  {/* Primary Main Display Image (or Selected Shade Swatch Preview) */}
                  <div
                    className={`relative aspect-square w-full rounded-2xl flex items-center justify-center overflow-hidden group ${
                      selectedShade ? '' : 'bg-[#FAFAFA] p-6 sm:p-10'
                    }`}
                    style={selectedShade ? { backgroundColor: selectedShade.hex } : undefined}
                  >
                    {selectedShade ? (
                      <>
                        <span
                          className={`absolute bottom-5 right-6 font-sans font-medium text-[26px] sm:text-[36px] tracking-tight select-none ${
                            isLightHex(selectedShade.hex) ? 'text-[#111827]' : 'text-white'
                          }`}
                        >
                          {selectedShade.label}
                        </span>
                      </>
                    ) : currentImg ? (
                      <img
                        key={currentImg}
                        src={currentImg}
                        alt={product.name}
                        className="w-full h-full max-h-[340px] sm:max-h-[420px] object-contain transition-all duration-300 hover:scale-105"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.parentElement.innerHTML = '<span class=\"flex items-center justify-center w-full h-full\"><svg class=\"w-16 h-16 text-neutral-300\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><path d=\"m7.5 4.27 9 5.15\"/><path d=\"M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z\"/><path d=\"m3.3 7 8.7 5 8.7-5\"/><path d=\"M12 22V12\"/></svg></span>';
                        }}
                      />
                    ) : (
                      <Package className="w-16 h-16 text-neutral-300" aria-label="No product image" />
                    )}

                    {/* Left Navigation Arrow */}
                    {galleryImages.length > 1 && (
                      <button
                        type="button"
                        onClick={handlePrevImage}
                        aria-label="Previous product image"
                        className="absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white/95 hover:bg-white text-neutral-800 hover:text-black border border-neutral-200 shadow-md flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer z-10"
                      >
                        <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />
                      </button>
                    )}

                    {/* Right Navigation Arrow */}
                    {galleryImages.length > 1 && (
                      <button
                        type="button"
                        onClick={handleNextImage}
                        aria-label="Next product image"
                        className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white/95 hover:bg-white text-neutral-800 hover:text-black border border-neutral-200 shadow-md flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer z-10"
                      >
                        <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />
                      </button>
                    )}

                    <button
                      onClick={() => toggleWishlist(product)}
                      className={`absolute top-3.5 right-3.5 p-2.5 rounded-full border shadow-xs transition-colors cursor-pointer z-10 ${isWishlisted
                        ? 'bg-rose-50 text-rose-600 border-rose-200'
                        : 'bg-white text-neutral-500 border-neutral-200 hover:text-black'
                        }`}
                      title="Wishlist"
                      aria-label="Save to Wishlist"
                    >
                      <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-rose-600' : ''}`} />
                    </button>
                  </div>

                  {/* Product Images Below Main Display (always visible when multiple images OR when a shade/variant/colour image is selected) */}
                  {(galleryImages.length > 1 ||
                    ((selectedShade || selectedVariant || (selectedImage && !galleryImages.includes(selectedImage))) &&
                      galleryImages.length > 0)) && (
                    <div className="pt-2 flex items-center gap-2">
                      {galleryImages.length > 1 && (
                        <button
                          type="button"
                          onClick={handlePrevImage}
                          aria-label="Previous product image"
                          className="w-8 h-8 flex-shrink-0 flex items-center justify-center text-[#111827] hover:bg-[#F3F4F6] rounded-full transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                      )}
                      <div className="flex-1 flex items-center gap-3 overflow-x-auto py-1 no-scrollbar">
                        {galleryImages.map((imgSrc, idx) => {
                          const isSelected = currentImg === imgSrc;
                          const singleBelowSelection =
                            (selectedShade || selectedVariant || (selectedImage && !galleryImages.includes(selectedImage))) &&
                            galleryImages.length === 1;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                setSelectedShade(null);
                                setSelectedImage(imgSrc);
                              }}
                              className={`relative flex-shrink-0 rounded-xl bg-[#FAFAFA] p-2 overflow-hidden transition-all duration-200 cursor-pointer ${
                                singleBelowSelection
                                  ? 'w-32 h-32 sm:w-44 sm:h-44 border border-[#E5E7EB] hover:border-[#111827]'
                                  : `w-16 h-16 sm:w-20 sm:h-20 ${
                                      !selectedShade && isSelected
                                        ? 'border-2 border-[#111827] bg-white'
                                        : 'border border-[#E5E7EB] bg-white hover:border-[#9CA3AF]'
                                    }`
                              }`}
                              aria-label={`View product image ${idx + 1}`}
                            >
                              <img
                                src={imgSrc}
                                alt={`${product.name} view ${idx + 1}`}
                                className="w-full h-full object-contain"
                              />
                            </button>
                          );
                        })}
                      </div>
                      {galleryImages.length > 1 && (
                        <button
                          type="button"
                          onClick={handleNextImage}
                          aria-label="Next product image"
                          className="w-8 h-8 flex-shrink-0 flex items-center justify-center text-[#111827] hover:bg-[#F3F4F6] rounded-full transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  )}
                </>
              );
            })()}
          </div>

          {/* Right Column: Product Information & Purchase CTAs */}
          <div className="lg:col-span-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3 sm:space-y-4">

              {/* Brand, Stock, SKU */}
              <div className="flex items-center gap-2 text-xs text-neutral-500 font-medium flex-wrap">
                {product.brand && (
                  <span className="bg-neutral-100 text-neutral-800 px-2.5 py-1 rounded font-bold uppercase tracking-wider text-[10px]">
                    {product.brand}
                  </span>
                )}
                {product.brand && <span>•</span>}
                <span
                  className={`text-[13px] sm:text-[14px] font-semibold ${
                    availableStock > 0
                      ? (availableStock <= 5 || String(availability).toLowerCase().includes('left')
                          ? 'text-orange-600'
                          : 'text-[#16803C]')
                      : 'text-[#888888] font-normal'
                  }`}
                >
                  {availability}
                </span>
                {product.sku && (
                  <>
                    <span>•</span>
                    <span className="font-mono text-[#888888]">SKU: {product.sku}</span>
                  </>
                )}
              </div>

              {/* Title */}
              <h1 className="font-['Inter',sans-serif] font-bold text-[24px] sm:text-[36px] text-[#171717] tracking-[-0.02em] leading-[1.3] break-words">
                {product.name}
              </h1>

              {product.rating != null && (
                <div className="flex items-center gap-2">
                  <div className="flex text-amber-500">
                    {[...Array(Math.round(product.rating))].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-500 text-amber-500" />
                    ))}
                  </div>
                  <span className="text-xs font-semibold text-neutral-700">{Number(product.rating).toFixed(1)}</span>
                  {product.reviewsCount != null && (
                    <span className="text-xs text-neutral-400">({product.reviewsCount} customer reviews)</span>
                  )}
                </div>
              )}

              {/* Price & Tax details */}
              <div className="space-y-2 pt-1">
                <div className="flex items-baseline gap-2.5 flex-wrap font-['Inter',sans-serif]">
                  {displayedHasPrice ? (
                    <>
                      <span className="font-bold text-[26px] sm:text-[28px] text-[#111827] leading-none">
                        ₹{Number(displayedPrice).toLocaleString('en-IN')}
                      </span>
                      {displayedHasDiscount && displayedRegularPrice != null && Number(displayedRegularPrice) > Number(displayedPrice) && (
                        <span className="text-[15px] sm:text-[17px] font-normal text-[#6B7280] line-through leading-none">
                          ₹{Number(displayedRegularPrice).toLocaleString('en-IN')}
                        </span>
                      )}
                      <span className="text-[12px] sm:text-[13px] font-normal text-[#6B7280] leading-none">
                        (Incl. GST)
                      </span>
                      {displayedDiscountPercent ? (
                        <span className="text-[13px] font-semibold text-[#1D4ED8] leading-none">
                          {displayedDiscountPercent}% OFF
                        </span>
                      ) : null}
                    </>
                  ) : (
                    <span className="font-bold text-[26px] sm:text-[28px] text-[#111827] leading-none">Price unavailable</span>
                  )}
                </div>
                {displayedHasPrice && configuredBestPrice != null && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setBestPriceModalOpen(true)}
                      className="inline-flex items-center gap-1.5 bg-[#FFE500] hover:bg-[#F5DC00] text-[#111827] text-[12px] font-bold px-2.5 py-1 rounded cursor-pointer transition-colors"
                    >
                      <span>
                        ₹{Number(configuredBestPrice).toLocaleString('en-IN')} Best price
                      </span>
                      <span className="text-[11px] tracking-tighter">&raquo;</span>
                    </button>
                  </div>
                )}
                {displayedHasPrice && displayedHasDiscount && configuredBestPrice == null && displayedPrice != null && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setBestPriceModalOpen(true)}
                      className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#167333] hover:underline cursor-pointer"
                    >
                      <span>Get bulk prices</span>
                      <span className="tracking-tighter">&raquo;</span>
                    </button>
                  </div>
                )}
                <p className="text-[12px] sm:text-[13px] text-[#6B7280] font-['Inter'] font-normal">
                  Price inclusive of all taxes.{' '}
                  {productFreeDeliveryThreshold != null
                    ? (productFreeDeliveryThreshold > 0
                        ? `Free delivery is available for this product on product value above ₹${Number(productFreeDeliveryThreshold).toLocaleString('en-IN')} when all cart items are eligible.`
                        : 'Free delivery is available for this product when all cart items are eligible.')
                    : 'Free delivery is not enabled for this product.'}
                </p>

                {/* Dynamic Pincode Delivery Estimate */}
                <div className="mt-2.5 flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-[#e2e3e1] text-[14px]">
                  <div className="flex items-center gap-2 min-w-0">
                    <Truck
                      className={`w-4 h-4 flex-shrink-0 ${
                        !deliveryLocation?.pincode
                          ? 'text-neutral-500'
                          : deliveryLocation.serviceable
                            ? 'text-[#16803C]'
                            : 'text-rose-600'
                      }`}
                    />
                    <span
                      className={`font-medium truncate ${
                        !deliveryLocation?.pincode || deliveryLocation.serviceable
                          ? 'text-[#171717]'
                          : 'text-rose-700'
                      }`}
                    >
                      {!deliveryLocation?.pincode
                        ? 'Select location to check delivery availability'
                        : deliveryLocation.serviceable
                          ? `${deliveryLocation.estimatedDelivery || 'Available for delivery'} to ${
                              deliveryLocation.city
                                ? `${deliveryLocation.city} (${deliveryLocation.pincode})`
                                : deliveryLocation.pincode
                            }${
                              Number(deliveryLocation.baseDeliveryCharge ?? deliveryLocation.deliveryCharge) > 0
                                ? ` • Delivery ₹${Number(deliveryLocation.baseDeliveryCharge ?? deliveryLocation.deliveryCharge).toLocaleString('en-IN')}${
                                    productFreeDeliveryThreshold != null
                                      ? ` (free above ₹${Number(productFreeDeliveryThreshold).toLocaleString('en-IN')} for this product)`
                                      : ''
                                  }`
                                : productFreeDeliveryThreshold != null
                                  ? ` • Free delivery above ₹${Number(productFreeDeliveryThreshold).toLocaleString('en-IN')} for this product`
                                  : ''
                            }`
                          : `Currently unavailable for delivery at ${
                              deliveryLocation.city
                                ? `${deliveryLocation.city} (${deliveryLocation.pincode})`
                                : deliveryLocation.pincode
                            }`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsLocationModalOpen(true)}
                    className="text-[11px] font-bold text-black hover:underline flex-shrink-0 cursor-pointer"
                  >
                    {deliveryLocation?.pincode ? 'Change' : 'Select'}
                  </button>
                </div>
              </div>

              {/* Independent Attribute Selectors (Multi-Attribute Variations) */}
              {Array.isArray(product?.attributes) && product.attributes.length > 0 ? (
                <div className="space-y-4">
                  {product.attributes.map((attr, attrIdx) => {
                    const attrName = attr.name || `Attribute ${attrIdx + 1}`;
                    const isColour =
                      attrName.trim().toLowerCase() === 'colour' ||
                      attrName.trim().toLowerCase() === 'color' ||
                      attrName.trim().toLowerCase() === 'shade';
                    const selectedVal = selectedAttributes[attrName] || '';
                    return (
                      <div key={attrIdx} className="space-y-2">
                        <label className="block text-[13px] font-medium text-[#4B5563]">
                          {attrName}
                          {selectedVal && (
                            <span className="ml-2 text-[#111827] font-semibold">
                              : {selectedVal}
                            </span>
                          )}
                        </label>
                        <div className="flex flex-wrap items-center gap-2">
                          {(attr.options || []).map((opt, optIdx) => {
                            const val = opt.label || opt.value || '';
                            const isSelected = selectedVal === val;
                            const matchingVariantHex = isColour
                              ? variantsList.find(v => {
                                  if (v.isActive === false) return false;
                                  const vColor = String(v.colorName || '').trim().toLowerCase();
                                  if (vColor && vColor === val.trim().toLowerCase()) return Boolean(v.colorHex);
                                  return Array.isArray(v.attributes) && v.attributes.some(
                                    a => String(a.value || '').trim().toLowerCase() === val.trim().toLowerCase()
                                  ) && Boolean(v.colorHex);
                                })?.colorHex
                              : null;
                            const shadeHex = isColour
                              ? resolveShadeHex(val, opt.colorHex || opt.colorCode || matchingVariantHex)
                              : null;
                            return (
                              <button
                                key={optIdx}
                                type="button"
                                onClick={() => {
                                  const nextAttrs = { ...selectedAttributes, [attrName]: val };
                                  // Auto-fill single-option attributes so users only have to pick multi-option attributes
                                  for (const a of product.attributes) {
                                    if (!nextAttrs[a.name] && Array.isArray(a.options) && a.options.length === 1) {
                                      nextAttrs[a.name] = a.options[0].label || a.options[0].value || '';
                                    }
                                  }
                                  setSelectedAttributes(nextAttrs);
                                  setVariantError('');

                                  const exactMatch = findVariantMatchingAttrs(variantsList, product.attributes, nextAttrs, true);
                                  const partialMatch = !exactMatch
                                    ? findVariantMatchingAttrs(variantsList, product.attributes, nextAttrs, false)
                                    : null;
                                  const matched = exactMatch || null;
                                  setSelectedVariant(matched);

                                  const activeCandidate = matched || partialMatch;
                                  const vImg = activeCandidate ? resolveVariantImageSrc(activeCandidate.image) : '';
                                  const optImg = opt.image ? resolveImageUrl(opt.image) : '';
                                  const selectedOptionImg = findOptionImageForSelection(product, nextAttrs);
                                  const matchingColourVariantImg = !vImg && !optImg && !selectedOptionImg && isColour
                                    ? resolveVariantImageSrc(
                                        variantsList.find(v => {
                                          const vColor = normalizeAttrVal(v.colorName);
                                          if (vColor && vColor === normalizeAttrVal(val)) return Boolean(resolveVariantImageSrc(v.image));
                                          return Array.isArray(v.attributes) && v.attributes.some(
                                            a => normalizeAttrVal(a.value) === normalizeAttrVal(val)
                                          ) && Boolean(resolveVariantImageSrc(v.image));
                                        })?.image
                                      )
                                    : '';
                                  const nextImg = vImg || optImg || selectedOptionImg || matchingColourVariantImg || getBaseProductImage(product);
                                  setSelectedShade(null);
                                  if (nextImg) {
                                    setSelectedImage(nextImg);
                                  }
                                }}
                                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-[12.5px] font-medium border transition-colors cursor-pointer ${isSelected
                                  ? 'border-[#111827] bg-[#111827] text-white'
                                  : 'border-[#D1D5DB] bg-white text-[#111827] hover:border-[#111827]'
                                  }`}
                              >
                                {isColour && shadeHex && (
                                  <span
                                    className="w-3.5 h-3.5 rounded-full border border-neutral-300 shrink-0"
                                    style={{ backgroundColor: shadeHex }}
                                  />
                                )}
                                <span>{val}</span>
                                {isSelected && (
                                  <span
                                    role="button"
                                    tabIndex={0}
                                    aria-label={`Clear ${attrName} selection`}
                                    title={`Clear ${attrName}`}
                                    onClick={e => {
                                      e.stopPropagation();
                                      const nextAttrs = { ...selectedAttributes };
                                      delete nextAttrs[attrName];
                                      setSelectedAttributes(nextAttrs);
                                      setSelectedVariant(null);
                                      setVariantError('');
                                      if (isColour) {
                                        setSelectedShade(null);
                                        const fallbackImg = resolveImageUrl(product.primaryImage || product.image || product.productImages?.[0] || '');
                                        if (fallbackImg) setSelectedImage(fallbackImg);
                                      }
                                    }}
                                    onKeyDown={e => {
                                      if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        const nextAttrs = { ...selectedAttributes };
                                        delete nextAttrs[attrName];
                                        setSelectedAttributes(nextAttrs);
                                        setSelectedVariant(null);
                                        setVariantError('');
                                        if (isColour) {
                                          setSelectedShade(null);
                                          const fallbackImg = resolveImageUrl(product.primaryImage || product.image || product.productImages?.[0] || '');
                                          if (fallbackImg) setSelectedImage(fallbackImg);
                                        }
                                      }
                                    }}
                                    className="ml-0.5 inline-flex items-center justify-center w-4 h-4 rounded-full text-white/80 hover:bg-white/20 hover:text-white font-bold leading-none cursor-pointer"
                                  >
                                    ×
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                  {variantError && (
                    <p className="text-xs font-medium text-red-600">{variantError}</p>
                  )}
                </div>
              ) : (
                <>
                  {/* Color Swatches (shown when variants have colorHex or colorName) */}
                  {hasColorVariants && (
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-neutral-900 uppercase tracking-wide font-['Manrope']">
                        Color
                        {selectedVariant && (selectedVariant.colorName || selectedVariant.name) && (
                          <span className="ml-2 text-neutral-600 font-semibold normal-case">
                            — {selectedVariant.colorName || selectedVariant.name}
                          </span>
                        )}
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        {variantsList
                          .filter(v => Boolean(v.colorHex || v.colorName))
                          .map((variant, idx) => {
                            const isSelected =
                              selectedVariant &&
                              (selectedVariant._id
                                ? selectedVariant._id === variant._id
                                : getVariantLabel(selectedVariant) === getVariantLabel(variant));
                            const label = variant.colorName || variant.name || `Shade ${idx + 1}`;
                            const swatchColor = resolveShadeHex(label, variant.colorHex) || '#e5e7eb';
                            return (
                              <button
                                key={variant._id || `color-${idx}`}
                                type="button"
                                onClick={() => {
                                  setSelectedVariant(variant);
                                  setVariantError('');
                                  const vImg = resolveVariantImageSrc(variant.image);
                                  setSelectedShade(null);
                                  setSelectedImage(vImg || getBaseProductImage(product));
                                  const variantStock = getVariantEffectiveStock(variant, product);
                                  if (variantStock != null && quantity > variantStock) {
                                    setQuantity(Math.max(1, variantStock));
                                  }
                                }}
                                title={label}
                                aria-label={`Select color ${label}`}
                                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-[12.5px] font-medium border transition-colors cursor-pointer ${isSelected
                                  ? 'border-[#111827] bg-[#111827] text-white'
                                  : 'border-[#D1D5DB] bg-white text-[#111827] hover:border-[#111827]'
                                  }`}
                              >
                                <span
                                  className="w-3.5 h-3.5 rounded-full border border-neutral-300 shrink-0"
                                  style={{ backgroundColor: swatchColor }}
                                />
                                <span>{label}</span>
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {/* Select Variant / Packaging */}
                  {hasVariants ? (
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-neutral-900 uppercase tracking-wide font-['Manrope']">
                        Select Variant / Packaging
                        {selectedVariant && (
                          <span className="ml-2 text-neutral-600 font-semibold normal-case">
                            — {getVariantLabel(selectedVariant)}
                          </span>
                        )}
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        {variantsList.map((variant, idx) => {
                          const label = getVariantLabel(variant);
                          const isSelected =
                            selectedVariant &&
                            (selectedVariant._id
                              ? selectedVariant._id === variant._id
                              : getVariantLabel(selectedVariant) === label);
                          return (
                            <button
                              key={variant._id || `${label}-${idx}`}
                              type="button"
                              onClick={() => {
                                setSelectedVariant(variant);
                                setVariantError('');
                                const vImg = resolveVariantImageSrc(variant.image);
                                setSelectedShade(null);
                                setSelectedImage(vImg || getBaseProductImage(product));
                                const variantStock = getVariantEffectiveStock(variant, product);
                                if (variantStock != null && quantity > variantStock) {
                                  setQuantity(Math.max(1, variantStock));
                                }
                              }}
                              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer border ${isSelected
                                ? 'border-black bg-black text-white shadow-xs'
                                : 'border-neutral-300 bg-white text-black hover:border-black hover:bg-neutral-50'
                                }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={clearSelectedVariant}
                          disabled={!selectedVariant}
                          aria-label="Clear selected variant"
                          title="Clear selection"
                          className={`ml-auto w-7 h-7 rounded-full border flex items-center justify-center text-sm font-bold transition-colors ${selectedVariant
                            ? 'border-neutral-300 bg-white text-neutral-700 hover:border-red-500 hover:text-red-600 hover:bg-red-50 cursor-pointer'
                            : 'border-neutral-200 bg-white text-neutral-300 opacity-50 cursor-not-allowed'
                            }`}
                        >
                          ×
                        </button>
                      </div>
                      {variantError && (
                        <p className="text-xs font-semibold text-rose-600 mt-1" role="alert">
                          {variantError}
                        </p>
                      )}
                    </div>
                  ) : product.size ? (
                    <div>
                      <label className="block text-xs font-bold text-neutral-800 mb-1.5 uppercase tracking-wide">
                        Package Size: <span className="text-black font-semibold">{product.size}</span>
                      </label>
                      <div className="inline-block px-3 py-1.5 rounded-lg border-2 border-black bg-neutral-50 text-xs font-bold text-black">
                        {product.size}
                      </div>
                    </div>
                  ) : null}
                </>
              )}

              {/* Short Description */}
              {product.shortDescription && (
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed font-['Inter']">
                  {product.shortDescription}
                </p>
              )}

              {/* Product Highlights (Top 5 Key Features) */}
              {((Array.isArray(product.keyFeatures) && product.keyFeatures.length > 0) ||
                (Array.isArray(product.features) && product.features.length > 0)) && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-700 block">Product Highlights</span>
                  <ul className="space-y-1">
                    {(product.keyFeatures?.length ? product.keyFeatures : product.features).slice(0, 5).map((feat, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-neutral-700">
                        <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 flex-shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Purchase controls are shown only when the catalog has a confirmed price. */}
              <div className="space-y-3 pt-2">
                {canPurchase ? (
                  <>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-neutral-700">Quantity:</span>
                      <div className="flex items-center border border-neutral-300 rounded-lg overflow-hidden bg-white">
                        <button
                          onClick={() => setQuantity(q => Math.max(1, q - 1))}
                          disabled={quantity <= 1}
                          className="p-2 hover:bg-neutral-100 transition-colors cursor-pointer text-neutral-600"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-10 text-center font-bold text-xs text-black">{quantity}</span>
                        <button
                          onClick={() => setQuantity(q => Math.min(availableStock, q + 1))}
                          disabled={quantity >= availableStock}
                          className="p-2 hover:bg-neutral-100 transition-colors cursor-pointer text-neutral-600 disabled:opacity-40 disabled:cursor-not-allowed"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <button
                        onClick={handleAddToCart}
                        className="w-full bg-[#2D7A17] hover:bg-[#246312] text-white font-semibold text-[15px] py-3.5 px-6 rounded-full flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-98"
                      >
                        {addedNotice ? (
                          <>
                            <Check className="w-4 h-4 text-white" />
                            <span className="font-semibold">Added to Cart!</span>
                          </>
                        ) : (
                          <span>Add To Cart</span>
                        )}
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-600">
                    {unavailable
                      ? 'This product is currently out of stock.'
                      : !hasPrice
                        ? 'A current price is unavailable for this product.'
                        : 'Stock availability has not been confirmed for this product.'}
                  </p>
                )}
              </div>

              {/* HomeRun-Style Expandable Product Information Accordion */}
              <div className="mt-4 bg-white rounded-xl border border-[#e2e3e1] divide-y divide-neutral-200 overflow-hidden">
                {[
                  {
                    key: 'description',
                    title: 'Full Description & Overview',
                    render: () => {
                      const overview = product.productOverview?.trim();
                      const desc = product.description?.trim();
                      if (!overview && !desc) {
                        return <p className="text-[14px] text-neutral-500">Information not available</p>;
                      }
                      return (
                        <div className="space-y-3 text-[14px] sm:text-[15px] text-neutral-700 leading-relaxed">
                          {overview && <p className="whitespace-pre-line">{overview}</p>}
                          {desc && desc !== overview && <p className="whitespace-pre-line">{desc}</p>}
                        </div>
                      );
                    }
                  },
                  {
                    key: 'applications',
                    title: 'Applications & Uses',
                    render: () => {
                      const appDesc = (product.applicationsInfo?.description || product.applications || '').trim();
                      const appUses = Array.isArray(product.applicationsInfo?.uses)
                        ? product.applicationsInfo.uses.filter(Boolean)
                        : [];
                      const appInstructions = (product.applicationsInfo?.instructions || '').trim();
                      if (!appDesc && appUses.length === 0 && !appInstructions) {
                        return <p className="text-[14px] text-neutral-500">Information not available</p>;
                      }
                      return (
                        <div className="space-y-3.5 text-[14px] sm:text-[15px] text-neutral-700 leading-relaxed">
                          {appDesc && <p className="whitespace-pre-line">{appDesc}</p>}
                          {appUses.length > 0 && (
                            <div>
                              <span className="font-['Manrope'] font-semibold text-xs uppercase tracking-wider text-neutral-500 block mb-1.5">
                                Suitable Applications
                              </span>
                              <ul className="space-y-1.5">
                                {appUses.map((u, idx) => (
                                  <li key={idx} className="flex items-start gap-2">
                                    <Check className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                                    <span>{u}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {appInstructions && (
                            <div>
                              <span className="font-['Manrope'] font-semibold text-xs uppercase tracking-wider text-neutral-500 block mb-1">
                                Usage Instructions
                              </span>
                              <p className="whitespace-pre-line text-neutral-700 bg-neutral-50 p-3 rounded-lg border border-neutral-200">
                                {appInstructions}
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    }
                  },
                  {
                    key: 'features',
                    title: 'Product Features',
                    render: () => {
                      const feats =
                        Array.isArray(product.keyFeatures) && product.keyFeatures.length > 0
                          ? product.keyFeatures
                          : Array.isArray(product.features) && product.features.length > 0
                            ? product.features
                            : [];
                      const cleanFeats = feats.filter(Boolean);
                      if (cleanFeats.length === 0) {
                        return <p className="text-[14px] text-neutral-500">Information not available</p>;
                      }
                      return (
                        <ul className="space-y-2">
                          {cleanFeats.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-2.5 text-[14px] sm:text-[15px] text-neutral-700 leading-relaxed">
                              <Check className="w-4 h-4 text-emerald-600 mt-1 flex-shrink-0" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      );
                    }
                  },
                  {
                    key: 'specs',
                    title: 'Technical Specifications',
                    render: () => {
                      const specs = Array.isArray(product.technicalSpecifications)
                        ? product.technicalSpecifications.filter(s => s && s.name && s.value)
                        : [];
                      if (specs.length === 0) {
                        return <p className="text-[14px] text-neutral-500">Information not available</p>;
                      }
                      return (
                        <div className="overflow-x-auto border border-neutral-200 rounded-lg">
                          <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
                            <thead>
                              <tr className="bg-neutral-100 border-b border-neutral-200">
                                <th className="py-2.5 px-3.5 font-semibold text-neutral-700 w-2/5">Specification</th>
                                <th className="py-2.5 px-3.5 font-semibold text-[#111111]">Details</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-200">
                              {specs.map((spec, idx) => (
                                <tr key={idx} className={idx % 2 === 0 ? 'bg-neutral-50/70' : 'bg-white'}>
                                  <td className="py-2.5 px-3.5 font-medium text-neutral-600 w-2/5">{spec.name}</td>
                                  <td className="py-2.5 px-3.5 font-semibold text-[#111111]">{spec.value}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      );
                    }
                  },
                  {
                    key: 'shipping',
                    title: 'Shipping & Returns Policy',
                    render: () => {
                      const shipping = product.shippingReturns?.shipping?.trim();
                      const delivery = product.shippingReturns?.delivery?.trim();
                      const returns = product.shippingReturns?.returns?.trim();
                      const warranty = product.shippingReturns?.warranty?.trim();
                      if (!shipping && !delivery && !returns && !warranty) {
                        return <p className="text-[14px] text-neutral-500">Information not available</p>;
                      }
                      return (
                        <div className="space-y-2.5 text-[14px] sm:text-[15px] text-neutral-700 leading-relaxed">
                          {shipping && (
                            <div>
                              <span className="font-['Manrope'] font-semibold text-xs uppercase tracking-wider text-neutral-500 block">
                                Shipping &amp; Dispatch
                              </span>
                              <p>{shipping}</p>
                            </div>
                          )}
                          {delivery && (
                            <div>
                              <span className="font-['Manrope'] font-semibold text-xs uppercase tracking-wider text-neutral-500 block">
                                Delivery Timeframes
                              </span>
                              <p>{delivery}</p>
                            </div>
                          )}
                          {returns && (
                            <div>
                              <span className="font-['Manrope'] font-semibold text-xs uppercase tracking-wider text-neutral-500 block">
                                Return Policy
                              </span>
                              <p>{returns}</p>
                            </div>
                          )}
                          {warranty && (
                            <div>
                              <span className="font-['Manrope'] font-semibold text-xs uppercase tracking-wider text-neutral-500 block">
                                Warranty / Guarantee
                              </span>
                              <p>{warranty}</p>
                            </div>
                          )}
                        </div>
                      );
                    }
                  }
                ].map(section => {
                  const isExpanded = Boolean(expandedAccordions[section.key]);
                  return (
                    <div key={section.key} className="bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedAccordions(prev => ({
                            ...prev,
                            [section.key]: !prev[section.key]
                          }))
                        }
                        className="w-full min-h-[50px] sm:min-h-[56px] px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-neutral-50/70 transition-colors cursor-pointer"
                        aria-expanded={isExpanded}
                      >
                        <span className="font-['Inter',sans-serif] font-medium sm:font-semibold text-[14px] sm:text-[15px] text-[#222222] leading-snug truncate">
                          {section.title}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-neutral-500 transition-transform duration-200 flex-shrink-0 ${isExpanded ? 'rotate-180 text-[#222222]' : ''
                            }`}
                        />
                      </button>
                      {isExpanded && (
                        <div className="px-4 sm:px-5 pb-4 pt-2 font-['Inter',sans-serif] text-[14px] leading-[1.55] text-neutral-700 border-t border-[#E5E5E5]/60">
                          {section.render()}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Old tabs removed */ false && (
          <div className="mt-8 sm:mt-12 bg-white rounded-2xl border border-[#e2e3e1] p-5 sm:p-8 shadow-2xs">
            <div className="flex items-center gap-4 sm:gap-6 border-b border-neutral-200 pb-3 overflow-x-auto text-xs sm:text-sm font-semibold select-none">
              <button
                onClick={() => setActiveTab('description')}
                className={`pb-2 border-b-2 whitespace-nowrap cursor-pointer transition-colors ${activeTab === 'description' ? 'border-black text-black' : 'border-transparent text-neutral-400 hover:text-black'
                  }`}
              >
                Full Description
              </button>
              <button
                onClick={() => setActiveTab('applications')}
                className={`pb-2 border-b-2 whitespace-nowrap cursor-pointer transition-colors ${activeTab === 'applications' ? 'border-black text-black' : 'border-transparent text-neutral-400 hover:text-black'
                  }`}
              >
                Applications &amp; Uses
              </button>
              <button
                onClick={() => setActiveTab('features')}
                className={`pb-2 border-b-2 whitespace-nowrap cursor-pointer transition-colors ${activeTab === 'features' ? 'border-black text-black' : 'border-transparent text-neutral-400 hover:text-black'
                  }`}
              >
                Product Features
              </button>
              <button
                onClick={() => setActiveTab('specs')}
                className={`pb-2 border-b-2 whitespace-nowrap cursor-pointer transition-colors ${activeTab === 'specs' ? 'border-black text-black' : 'border-transparent text-neutral-400 hover:text-black'
                  }`}
              >
                Technical Specifications
              </button>
              <button
                onClick={() => setActiveTab('shipping')}
                className={`pb-2 border-b-2 whitespace-nowrap cursor-pointer transition-colors ${activeTab === 'shipping' ? 'border-black text-black' : 'border-transparent text-neutral-400 hover:text-black'
                  }`}
              >
                Shipping &amp; Returns
              </button>
            </div>

            <div className="pt-5 text-xs sm:text-sm text-neutral-600 leading-relaxed font-['Inter']">
              {/* Tab 1: Full Description (Product Overview + Key Features) */}
              {activeTab === 'description' && (
                <div className="space-y-5">
                  <div>
                    <h4 className="font-['Manrope'] font-bold text-sm sm:text-base text-black mb-2">
                      Product Overview
                    </h4>
                    <p className="whitespace-pre-line text-neutral-700 leading-relaxed">
                      {product.productOverview || product.description || product.shortDescription || 'No detailed product overview is available.'}
                    </p>
                  </div>

                  {((Array.isArray(product.keyFeatures) && product.keyFeatures.length > 0) ||
                    (Array.isArray(product.features) && product.features.length > 0)) && (
                      <div className="pt-2 border-t border-neutral-100">
                        <h5 className="font-['Manrope'] font-bold text-xs uppercase tracking-wider text-black mb-2.5">
                          Key Highlights
                        </h5>
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-neutral-700">
                          {(product.keyFeatures?.length ? product.keyFeatures : product.features).map((feat, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <Check className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                </div>
              )}

              {/* Tab 2: Applications & Uses */}
              {activeTab === 'applications' && (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-['Manrope'] font-bold text-sm sm:text-base text-black mb-1.5">
                      Suitable Applications &amp; Uses
                    </h4>
                    <p className="whitespace-pre-line text-neutral-700 leading-relaxed">
                      {product.applicationsInfo?.description || product.applications || 'No application details specified.'}
                    </p>
                  </div>

                  {Array.isArray(product.applicationsInfo?.uses) && product.applicationsInfo.uses.length > 0 && (
                    <div className="pt-2">
                      <h5 className="font-['Manrope'] font-bold text-xs uppercase tracking-wider text-black mb-2">
                        Recommended Substrates &amp; Areas
                      </h5>
                      <ul className="space-y-1.5">
                        {product.applicationsInfo.uses.map((useItem, i) => (
                          <li key={i} className="flex items-start gap-2 text-neutral-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-600 mt-1.5 flex-shrink-0" />
                            <span>{useItem}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {product.applicationsInfo?.instructions && (
                    <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 mt-3">
                      <h5 className="font-['Manrope'] font-bold text-xs uppercase tracking-wider text-black mb-1">
                        Usage &amp; Application Guidelines
                      </h5>
                      <p className="whitespace-pre-line text-neutral-700 text-xs sm:text-[13px] leading-relaxed">
                        {product.applicationsInfo.instructions}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 3: Product Features */}
              {activeTab === 'features' && (
                <div className="space-y-3">
                  <h4 className="font-['Manrope'] font-bold text-sm sm:text-base text-black mb-2">
                    Comprehensive Feature List
                  </h4>
                  {((Array.isArray(product.features) && product.features.length > 0) ||
                    (Array.isArray(product.keyFeatures) && product.keyFeatures.length > 0)) ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {(product.features?.length ? product.features : product.keyFeatures).map((feat, i) => (
                        <div key={i} className="flex items-start gap-2.5 p-2.5 rounded-lg bg-neutral-50 border border-neutral-100">
                          <Check className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                          <span className="text-neutral-800 font-medium">{feat}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-neutral-500 italic">No specific features listed for this product.</p>
                  )}
                </div>
              )}

              {/* Tab 4: Technical Specifications */}
              {activeTab === 'specs' && (
                <div className="space-y-4 max-w-2xl">
                  <h4 className="font-['Manrope'] font-bold text-sm sm:text-base text-black mb-2">
                    Technical Specifications &amp; Attributes
                  </h4>
                  <div className="border border-neutral-200 rounded-xl overflow-hidden shadow-2xs">
                    <table className="w-full text-left text-xs sm:text-[13px]">
                      <tbody className="divide-y divide-neutral-100">
                        <tr className="bg-neutral-50/50">
                          <td className="py-2.5 px-4 font-medium text-neutral-500 w-1/3">Brand</td>
                          <td className="py-2.5 px-4 font-semibold text-black">{product.brand || 'NS Stone Chemicals'}</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4 font-medium text-neutral-500">Category</td>
                          <td className="py-2.5 px-4 font-semibold text-black">{product.categoryName || product.category}</td>
                        </tr>
                        {product.sku && (
                          <tr className="bg-neutral-50/50">
                            <td className="py-2.5 px-4 font-medium text-neutral-500">SKU / Code</td>
                            <td className="py-2.5 px-4 font-mono font-semibold text-black">{product.sku}</td>
                          </tr>
                        )}
                        {(product.size || product.variants?.length > 0) && (
                          <tr>
                            <td className="py-2.5 px-4 font-medium text-neutral-500">Available Packaging</td>
                            <td className="py-2.5 px-4 font-semibold text-black">
                              {product.size || product.variants?.map(v => v.size || v.name).filter(Boolean).join(', ')}
                            </td>
                          </tr>
                        )}
                        {/* Dynamic Technical Specification Rows */}
                        {Array.isArray(product.technicalSpecifications) && product.technicalSpecifications.length > 0 && (
                          product.technicalSpecifications.map((spec, sIdx) => (
                            <tr key={sIdx} className={sIdx % 2 === 0 ? 'bg-neutral-50/50' : ''}>
                              <td className="py-2.5 px-4 font-medium text-neutral-500">{spec.name}</td>
                              <td className="py-2.5 px-4 font-semibold text-black">{spec.value}</td>
                            </tr>
                          ))
                        )}
                        {/* Fallback to legacy specifications map if present and technicalSpecifications is empty */}
                        {(!product.technicalSpecifications || product.technicalSpecifications.length === 0) &&
                          product.specifications &&
                          typeof product.specifications === 'object' &&
                          Object.entries(product.specifications).map(([key, val], idx) => (
                            <tr key={idx} className={idx % 2 === 0 ? 'bg-neutral-50/50' : ''}>
                              <td className="py-2.5 px-4 font-medium text-neutral-500">{key}</td>
                              <td className="py-2.5 px-4 font-semibold text-black">{String(val)}</td>
                            </tr>
                          ))
                        }
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Tab 5: Shipping & Returns */}
              {activeTab === 'shipping' && (
                <div className="space-y-4 max-w-2xl">
                  <h4 className="font-['Manrope'] font-bold text-sm sm:text-base text-black mb-2">
                    Shipping, Delivery &amp; Returns Policy
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-[13px]">
                    <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-1">
                      <span className="font-bold text-black block">Dispatch &amp; Handling</span>
                      <p className="text-neutral-600">
                        {product.shippingReturns?.shipping || 'Orders verified and dispatched within 24–48 hours from authorized regional hub.'}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-1">
                      <span className="font-bold text-black block">Delivery Coverage</span>
                      <p className="text-neutral-600">
                        {product.shippingReturns?.delivery || 'Doorstep delivery across India in 2–5 business days via tracked surface courier.'}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-1">
                      <span className="font-bold text-black block">Return Policy</span>
                      <p className="text-neutral-600">
                        {product.shippingReturns?.returns || '7-Day return policy on unopened, intact containers with original manufacturer seal.'}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-1">
                      <span className="font-bold text-black block">Quality &amp; Authenticity</span>
                      <p className="text-neutral-600">
                        {product.shippingReturns?.warranty || '100% Genuine, authentic materials directly sourced from verified manufacturers.'}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Related Products Grid */}
        {relatedProducts.length > 0 && (
          <div className="mt-12 sm:mt-16">
            <h3 className="font-['Manrope'] font-bold text-lg sm:text-2xl text-black mb-6">
              Related Products in this Category
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-5">
              {relatedProducts.map(p => (
                <ProductCard key={p._id || p.id || p.slug} product={p} />
              ))}
            </div>
          </div>
        )}

        <BestPriceModal
          isOpen={bestPriceModalOpen}
          onClose={() => setBestPriceModalOpen(false)}
          product={product}
          effectivePrice={displayedPrice}
        />

      </div>
    </div>
  );
}
