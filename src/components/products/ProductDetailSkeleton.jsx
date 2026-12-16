import React from 'react';

const SkeletonBox = ({ className = '' }) => (
  <div className={`skeleton-shimmer rounded-lg ${className}`} aria-hidden="true" />
);

const ProductDetailSkeleton = () => {
  return (
    <div className="bg-white min-h-screen py-4 sm:py-8 lg:py-10" role="status" aria-label="Loading product">
      <div className="site-container">
        {/* Breadcrumb skeleton */}
        <div className="flex items-center gap-2 mb-4 sm:mb-6">
          <SkeletonBox className="h-3.5 w-12" />
          <SkeletonBox className="h-3.5 w-14" />
          <SkeletonBox className="h-3.5 w-24" />
          <SkeletonBox className="h-3.5 w-32" />
        </div>

        {/* Main 2-column product section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-start">
          {/* Left: Product Image + Thumbnails */}
          <div className="lg:col-span-6 space-y-3">
            <SkeletonBox className="w-full aspect-square rounded-2xl" />
            <div className="flex items-center gap-2.5 pt-1">
              {[0, 1, 2, 3].map(idx => (
                <SkeletonBox key={idx} className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl flex-shrink-0" />
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-2">
              {[0, 1, 2].map(idx => (
                <SkeletonBox key={idx} className="h-16 rounded-xl" />
              ))}
            </div>
          </div>

          {/* Right: Product Information */}
          <div className="lg:col-span-6 space-y-5">
            {/* Brand + Title */}
            <div className="space-y-2.5">
              <SkeletonBox className="h-4 w-24" />
              <SkeletonBox className="h-8 w-4/5" />
              <SkeletonBox className="h-6 w-3/5" />
            </div>

            {/* Price & Discount */}
            <div className="flex items-center gap-3 pt-1">
              <SkeletonBox className="h-9 w-28" />
              <SkeletonBox className="h-5 w-20" />
              <SkeletonBox className="h-5 w-16" />
            </div>

            {/* Delivery location & time */}
            <SkeletonBox className="h-14 w-full rounded-xl" />

            {/* Variant / Color selection */}
            <div className="space-y-2.5">
              <SkeletonBox className="h-4 w-28" />
              <div className="flex items-center gap-2.5">
                {[0, 1, 2, 3].map(idx => (
                  <SkeletonBox key={idx} className="w-8 h-8 rounded-full" />
                ))}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {[0, 1, 2].map(idx => (
                  <SkeletonBox key={idx} className="h-9 w-24 rounded-lg" />
                ))}
              </div>
            </div>

            {/* Short description */}
            <div className="space-y-2">
              <SkeletonBox className="h-4 w-full" />
              <SkeletonBox className="h-4 w-5/6" />
              <SkeletonBox className="h-4 w-2/3" />
            </div>

            {/* Quantity + Add to Cart & Buy Now */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3">
                <SkeletonBox className="h-11 w-32 rounded-xl" />
                <SkeletonBox className="h-11 flex-1 rounded-xl" />
              </div>
              <SkeletonBox className="h-12 w-full rounded-xl" />
            </div>
          </div>
        </div>

        {/* Below Product Section: Highlights, Description, FAQs, Returns */}
        <div className="mt-10 sm:mt-14 space-y-6">
          <div className="p-5 sm:p-6 rounded-2xl border border-[#E5E7EB] space-y-3">
            <SkeletonBox className="h-5 w-40" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <SkeletonBox className="h-4 w-full" />
              <SkeletonBox className="h-4 w-5/6" />
              <SkeletonBox className="h-4 w-4/5" />
              <SkeletonBox className="h-4 w-full" />
            </div>
          </div>

          <div className="p-5 sm:p-6 rounded-2xl border border-[#E5E7EB] space-y-3">
            <SkeletonBox className="h-5 w-44" />
            <SkeletonBox className="h-4 w-full" />
            <SkeletonBox className="h-4 w-11/12" />
            <SkeletonBox className="h-4 w-3/4" />
          </div>

          <div className="p-5 sm:p-6 rounded-2xl border border-[#E5E7EB] space-y-3">
            <SkeletonBox className="h-5 w-24" />
            <SkeletonBox className="h-10 w-full rounded-xl" />
            <SkeletonBox className="h-10 w-full rounded-xl" />
          </div>

          <div className="p-5 sm:p-6 rounded-2xl border border-[#E5E7EB] space-y-3">
            <SkeletonBox className="h-5 w-52" />
            <SkeletonBox className="h-4 w-full" />
            <SkeletonBox className="h-4 w-4/5" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailSkeleton;
