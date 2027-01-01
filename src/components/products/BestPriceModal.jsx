import React, { useEffect } from 'react';
import { X, Package } from 'lucide-react';
import { getProductBulkTiers } from '../../utils/productPricing';

export default function BestPriceModal({ isOpen, onClose, product, variant = null, effectivePrice }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = e => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !product) return null;

  const { bestPrice: configuredBestPrice, tiers } = getProductBulkTiers(product, effectivePrice, variant);
  const highlightedPrice = configuredBestPrice ?? effectivePrice;
  const displayImg = product.primaryImage || product.image || product.productImages?.[0] || '';
  const variantLabel = variant?.name || [variant?.size, variant?.weight].filter(Boolean).join(' / ');

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[1px] flex flex-col items-center justify-center p-4"
      onClick={e => {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Best Price Details"
    >
      <button
        type="button"
        onClick={e => {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }}
        aria-label="Close best price modal"
        className="mb-3 w-10 h-10 rounded-full bg-[#1F2937]/90 hover:bg-[#111827] text-white flex items-center justify-center shadow-lg cursor-pointer transition-colors"
      >
        <X className="w-5 h-5" />
      </button>

      <div
        className="w-full max-w-[440px] bg-white rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4"
        onClick={e => {
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        {/* Product Header */}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-lg border border-[#E5E7EB] bg-white p-1 flex-shrink-0 flex items-center justify-center overflow-hidden">
            {displayImg ? (
              <img src={displayImg} alt={product.name} className="w-full h-full object-contain" />
            ) : (
              <Package className="w-5 h-5 text-neutral-300" />
            )}
          </div>
          <div className="min-w-0">
            <h3 className="text-[14px] sm:text-[15px] font-medium text-[#111827] leading-snug line-clamp-2">
              {product.name}{variantLabel ? ` – ${variantLabel}` : ''}
            </h3>
            <p className="text-[12.5px] text-[#6B7280] mt-0.5">
              Price inclusive of all taxes
            </p>
          </div>
        </div>

        {/* Highlighted Best Price (admin-configured best price or selling price) */}
        {highlightedPrice != null && (
          <div className="flex items-center gap-2.5">
            <span className="bg-[#FFE500] text-[#111827] font-bold text-[19px] sm:text-[21px] px-2 py-0.5 rounded leading-tight">
              ₹{Number(highlightedPrice).toLocaleString('en-IN')}/Unit
            </span>
            <span className="text-[15px] font-medium text-[#111827]">Best Price</span>
          </div>
        )}

        {/* Tiered Quantity Pricing */}
        {tiers.length > 0 && (
          <div className="space-y-2">
            <p className="text-[12px] font-semibold uppercase tracking-wide text-[#6B7280]">
              Bulk order savings
            </p>
            <div className="rounded-xl border border-[#E5E7EB] divide-y divide-[#E5E7EB] overflow-hidden">
              {tiers.map(tier => (
                <div
                  key={tier.minQty}
                  className="px-4 py-3.5 flex items-center justify-between text-[13.5px] sm:text-[14px] text-[#111827] bg-white"
                >
                  <span className="font-normal">Order {tier.minQty}+ units</span>
                  <span className="font-medium">
                    ₹{Number(tier.price).toLocaleString('en-IN')}/Unit
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
