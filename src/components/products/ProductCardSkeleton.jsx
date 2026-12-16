import React from 'react';

const ProductCardSkeleton = () => {
  return (
    <div
      className="bg-white rounded-2xl border border-[#E5E7EB] p-3 sm:p-4 flex flex-col justify-between space-y-3"
      aria-hidden="true"
    >
      {/* Product Image Placeholder */}
      <div className="skeleton-shimmer w-full aspect-square rounded-xl" />

      {/* Title (2 lines) */}
      <div className="space-y-1.5">
        <div className="skeleton-shimmer h-4 w-full rounded" />
        <div className="skeleton-shimmer h-4 w-3/4 rounded" />
      </div>

      {/* Price, Original Price & Discount */}
      <div className="flex items-center gap-2">
        <div className="skeleton-shimmer h-5 w-16 rounded" />
        <div className="skeleton-shimmer h-3.5 w-12 rounded" />
        <div className="skeleton-shimmer h-4 w-10 rounded" />
      </div>

      {/* Stock Availability */}
      <div className="skeleton-shimmer h-3.5 w-24 rounded" />

      {/* Add to Cart Button */}
      <div className="skeleton-shimmer h-9 w-full rounded-xl" />
    </div>
  );
};

export default ProductCardSkeleton;
