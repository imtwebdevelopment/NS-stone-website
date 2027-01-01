import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { X, Plus, Minus, Package } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { getCartItemKey } from '../../utils/cartItems';
import { fetchProductById } from '../../services/api';
import { resolveImageUrl } from '../../services/apiClient';
import {
  applyVariantBestPriceToItem,
  getConfiguredBestPrice,
  getProductPricing,
  getVariantEffectiveStock
} from '../../utils/productPricing';

const resolveVariantImage = (variant, fallbackImage) => {
  const img = variant?.image;
  if (typeof img === 'string' && img.trim()) return resolveImageUrl(img);
  if (img && typeof img === 'object' && img.data) {
    return img.data.startsWith('data:')
      ? img.data
      : `data:${img.contentType || 'image/webp'};base64,${img.data}`;
  }
  return fallbackImage ? resolveImageUrl(fallbackImage) : '';
};

const getVariantDisplayLabel = variant => {
  if (!variant) return 'Standard';
  if (variant.name && variant.name.trim()) return variant.name.trim();
  const parts = [
    variant.size,
    variant.weight,
    variant.colorName || variant.color,
    variant.unit
  ].filter(Boolean);
  if (parts.length > 0) return parts.join(' • ');
  if (Array.isArray(variant.attributes) && variant.attributes.length > 0) {
    return variant.attributes.map(a => a.value).filter(Boolean).join(' • ');
  }
  return 'Option';
};

// Build attribute map for a variant (explicit attributes + fallback fields)
const getVariantAttrMap = variant => {
  const map = {};
  if (Array.isArray(variant?.attributes)) {
    variant.attributes.forEach(attr => {
      const k = String(attr?.name || '').trim();
      const v = String(attr?.value || '').trim();
      if (k && v) map[k] = v;
    });
  }
  if (Object.keys(map).length === 0) {
    if (variant?.size) map['Size'] = String(variant.size).trim();
    if (variant?.weight) map['Weight'] = String(variant.weight).trim();
    if (variant?.colorName || variant?.color) map['Colour'] = String(variant.colorName || variant.color).trim();
  }
  return map;
};

export default function ProductOptionsModal({ isOpen, onClose, product }) {
  const { cartItems, addToCart, updateQuantity } = useCart();
  const [fullProduct, setFullProduct] = useState(product);
  const [selectedFilters, setSelectedFilters] = useState({});
  const [hasInteracted, setHasInteracted] = useState(false);

  const productId = product?.id || product?._id || product?.slug;

  useEffect(() => {
    setFullProduct(product);
  }, [product]);

  // Fetch full product details on open so variant images & latest stock/prices are available
  useEffect(() => {
    if (!isOpen || !productId) return;
    setHasInteracted(false);
    let cancelled = false;
    fetchProductById(productId)
      .then(data => {
        if (!cancelled && data) setFullProduct(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen, productId]);

  // Lock body scroll & handle Escape key
  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = e => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const activeVariants = useMemo(() => {
    const list = Array.isArray(fullProduct?.variants) ? fullProduct.variants : [];
    return list.filter(v => v && v.isActive !== false);
  }, [fullProduct]);

  // Collect attribute groups that actually have > 1 distinct value
  const attributeGroups = useMemo(() => {
    const groupMap = new Map();
    activeVariants.forEach(variant => {
      const attrMap = getVariantAttrMap(variant);
      Object.entries(attrMap).forEach(([k, v]) => {
        if (!groupMap.has(k)) groupMap.set(k, new Set());
        groupMap.get(k).add(v);
      });
    });

    const groups = [];
    groupMap.forEach((valuesSet, name) => {
      const values = Array.from(valuesSet);
      if (values.length > 0) {
        groups.push({ name, values });
      }
    });
    return groups;
  }, [activeVariants]);

  // Filter pill groups: if there are >= 2 attribute groups, show earlier groups as pills
  // and display the last group's variants as rows with image + price + Add button.
  const filterGroups = useMemo(
    () => (attributeGroups.length >= 2 ? attributeGroups.slice(0, -1) : []),
    [attributeGroups]
  );
  const rowGroupName = attributeGroups.length >= 2
    ? attributeGroups[attributeGroups.length - 1].name
    : '';

  // Initialize default pill selection when modal opens or groups change
  useEffect(() => {
    if (!isOpen) return;
    if (filterGroups.length === 0) {
      setSelectedFilters({});
      return;
    }
    const next = {};
    filterGroups.forEach(group => {
      next[group.name] = group.values[0];
    });
    setSelectedFilters(next);
  }, [isOpen, productId, filterGroups.length]);

  const visibleVariants = useMemo(() => {
    if (filterGroups.length === 0) return activeVariants;
    return activeVariants.filter(variant => {
      const attrMap = getVariantAttrMap(variant);
      return filterGroups.every(group => {
        const chosen = selectedFilters[group.name];
        if (!chosen) return true;
        return !attrMap[group.name] || attrMap[group.name] === chosen;
      });
    });
  }, [activeVariants, filterGroups, selectedFilters]);

  if (!isOpen || !product) return null;

  const basePricing = getProductPricing(fullProduct || product);
  const fallbackImage = fullProduct?.image || product?.image || '';

  const getCartEntry = variant => {
    const vId = variant?._id ? String(variant._id) : '';
    const vSku = variant?.sku || '';
    const vName = variant?.name || '';
    const vLabel = [variant?.name, variant?.size || variant?.weight].filter(Boolean).join(' – ');
    return cartItems.find(item =>
      String(item.id) === String(productId) && (
        (vId && item.variantId && String(item.variantId) === vId) ||
        (vSku && item.variantSku && item.variantSku === vSku) ||
        (vName && item.variantName && item.variantName === vName) ||
        (vLabel && item.size && item.size === vLabel)
      )
    );
  };

  const getVariantPrices = variant => {
    const rawPrice = variant?.price != null && Number.isFinite(Number(variant.price)) && Number(variant.price) > 0
      ? Number(variant.price)
      : basePricing.effectivePrice;
    const rawMrp = variant?.mrp ?? variant?.originalPrice ?? basePricing.originalPrice;
    const mrp = rawMrp != null && Number.isFinite(Number(rawMrp)) && Number(rawMrp) > rawPrice
      ? Number(rawMrp)
      : null;
    return { price: rawPrice, mrp };
  };

  const handleAddVariant = variant => {
    const { price } = getVariantPrices(variant);
    const vStock = getVariantEffectiveStock(variant, fullProduct || product);

    const variantLabel = [variant?.name, variant?.size || variant?.weight]
      .filter(Boolean)
      .join(' – ');

    const payload = applyVariantBestPriceToItem({
      ...(fullProduct || product),
      id: productId,
      price,
      stock: vStock,
      size: variantLabel || fullProduct?.size || '',
      variantId: variant?._id ? String(variant._id) : '',
      variantName: variant?.name || '',
      variantSku: variant?.sku || '',
      color: variant?.colorName || variant?.color || '',
      image: resolveVariantImage(variant, fallbackImage),
      selectedVariant: variant
    }, variant);

    const ok = addToCart(payload, 1, { openDrawer: false });
    if (ok) setHasInteracted(true);
  };

  const handleUpdateVariantQty = (cartEntry, nextQty) => {
    const key = getCartItemKey(cartEntry);
    updateQuantity(key, nextQty);
    setHasInteracted(true);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center sm:p-4 bg-black/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Select options for ${product.name}`}
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full sm:max-w-[500px] max-h-[88dvh] bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 shrink-0">
          <div className="w-10 h-1 rounded-full bg-neutral-300" />
        </div>

        {/* Header */}
        <div className="px-5 pt-3.5 sm:pt-5 pb-3.5 border-b border-neutral-100 flex items-start justify-between gap-3 shrink-0">
          <h2 className="font-body font-bold text-[16px] sm:text-[18px] text-[#111827] leading-snug line-clamp-2">
            {fullProduct?.name || product.name}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close options"
            className="p-1 -mr-1 rounded-lg text-neutral-400 hover:text-neutral-800 hover:bg-neutral-100 cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="px-5 py-4 overflow-y-auto flex-1 space-y-4">
          {/* Attribute Filter Pills (when product has 2+ attribute dimensions) */}
          {filterGroups.map(group => (
            <div key={group.name}>
              <p className="text-[13px] font-semibold text-[#374151] mb-2">
                {group.name}
              </p>
              <div className="flex flex-wrap gap-2">
                {group.values.map(val => {
                  const active = selectedFilters[group.name] === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setSelectedFilters(prev => ({ ...prev, [group.name]: val }))}
                      className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FFF8DC] border-[#EAB308] text-[#111827] font-semibold'
                          : 'bg-white border-neutral-200 text-[#374151] hover:border-neutral-300'
                      }`}
                    >
                      {val}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Variant Option Rows */}
          <div>
            {rowGroupName && (
              <p className="text-[13px] font-semibold text-[#374151] mb-2">
                {rowGroupName}
              </p>
            )}

            <div className="space-y-2.5">
              {visibleVariants.map((variant, idx) => {
                const { price, mrp } = getVariantPrices(variant);
                const variantBestPrice = getConfiguredBestPrice(fullProduct || product, variant);
                const thumb = resolveVariantImage(variant, fallbackImage);
                const attrMap = getVariantAttrMap(variant);
                const label = rowGroupName && attrMap[rowGroupName]
                  ? attrMap[rowGroupName]
                  : getVariantDisplayLabel(variant);
                const vStock = getVariantEffectiveStock(variant, fullProduct || product);
                const outOfStock = vStock === 0;
                const canAdd = Number.isFinite(price) && price > 0 && vStock !== null && !outOfStock;
                const cartEntry = getCartEntry(variant);
                const qtyInCart = cartEntry?.quantity || 0;

                return (
                  <div
                    key={String(variant._id || variant.sku || `${label}-${idx}`)}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-neutral-200 bg-white"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-lg bg-neutral-50 border border-neutral-100 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                        {thumb ? (
                          <img src={thumb} alt={label} className="w-full h-full object-contain" />
                        ) : (
                          <Package className="w-5 h-5 text-neutral-300" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {variant?.colorHex && (
                            <span
                              className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                              style={{ backgroundColor: variant.colorHex }}
                            />
                          )}
                          <p className="text-[14px] font-medium text-[#111827] truncate">
                            {label}
                          </p>
                        </div>

                        <div className="flex items-baseline gap-1.5 mt-0.5 flex-wrap">
                          {mrp && (
                            <span className="text-[12px] text-neutral-400 line-through">
                              ₹{mrp.toLocaleString('en-IN')}
                            </span>
                          )}
                          <span className="text-[14px] font-bold text-[#111827]">
                            {Number.isFinite(price) && price > 0
                              ? `₹${price.toLocaleString('en-IN')}`
                              : 'Unavailable'}
                          </span>
                          {outOfStock && (
                            <span className="text-[10.5px] font-semibold text-rose-600 ml-1">
                              Out of Stock
                            </span>
                          )}
                        </div>
                        {variantBestPrice != null && (
                          <span className="inline-flex items-center mt-1 bg-[#FFE500] text-[#111827] text-[10.5px] font-bold px-1.5 py-0.5 rounded">
                            ₹{Number(variantBestPrice).toLocaleString('en-IN')} Best price
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Right Action: Add button or Quantity Stepper */}
                    <div className="shrink-0">
                      {!canAdd ? (
                        <button
                          type="button"
                          disabled
                          className="w-[100px] sm:w-[120px] py-2 rounded-lg border border-neutral-200 bg-neutral-50 text-neutral-400 text-[13px] font-semibold cursor-not-allowed"
                        >
                          {outOfStock ? 'Out of Stock' : 'Unavailable'}
                        </button>
                      ) : qtyInCart > 0 ? (
                        <div className="w-[100px] sm:w-[120px] flex items-center justify-between border border-[#167333] rounded-lg bg-[#F2FAF4] overflow-hidden">
                          <button
                            type="button"
                            onClick={() => handleUpdateVariantQty(cartEntry, qtyInCart - 1)}
                            aria-label="Decrease quantity"
                            className="px-2.5 py-2 text-[#167333] hover:bg-[#DCFCE7] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-[13px] font-bold text-[#167333]">
                            {qtyInCart}
                          </span>
                          <button
                            type="button"
                            disabled={qtyInCart >= vStock}
                            onClick={() => handleUpdateVariantQty(cartEntry, qtyInCart + 1)}
                            aria-label="Increase quantity"
                            className="px-2.5 py-2 text-[#167333] hover:bg-[#DCFCE7] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAddVariant(variant)}
                          className="w-[100px] sm:w-[120px] py-2 rounded-lg border border-[#167333] bg-white hover:bg-[#F2FAF4] text-[#167333] text-[13.5px] font-semibold cursor-pointer transition-colors"
                        >
                          Add
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {visibleVariants.length === 0 && (
                <p className="text-center text-sm text-neutral-500 py-6">
                  No options match the selected combination.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Footer Confirm Button */}
        <div className="px-5 py-3.5 border-t border-neutral-100 bg-white shrink-0">
          <button
            type="button"
            onClick={onClose}
            className={`w-full py-3 rounded-xl text-[15px] font-bold transition-colors cursor-pointer ${
              hasInteracted
                ? 'bg-[#167333] hover:bg-[#125C29] text-white'
                : 'bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#6B7280]'
            }`}
          >
            Confirm
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
