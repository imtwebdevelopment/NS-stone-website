import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ArrowRight, Layers, RefreshCw } from 'lucide-react';
import { fetchCategories, fetchProducts } from '../services/api';

const SQUARE_COLORS = [
  'bg-emerald-50 text-[#2F941B] border-emerald-200',
  'bg-amber-50 text-amber-700 border-amber-200',
  'bg-blue-50 text-blue-700 border-blue-200',
  'bg-purple-50 text-purple-700 border-purple-200',
  'bg-rose-50 text-rose-700 border-rose-200',
  'bg-teal-50 text-teal-700 border-teal-200'
];

export default function ShopByCategory() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [catsData, prodsData] = await Promise.all([
        fetchCategories(),
        fetchProducts({ limit: 1000 })
      ]);
      const activeCats = Array.isArray(catsData)
        ? catsData.filter(c => c.isActive !== false)
        : [];
      const prodsList = Array.isArray(prodsData)
        ? prodsData
        : (prodsData?.products || []);
      const activeProds = prodsList.filter(p => p.isActive !== false);

      setCategories(activeCats);
      setProducts(activeProds);
    } catch (err) {
      setError(err.message || 'Failed to load categories.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const getProductCount = cat => {
    const catSlug = (cat.slug || '').toLowerCase().trim();
    const catName = (cat.name || '').toLowerCase().trim();
    const catId = String(cat._id || cat.id || '');

    return products.filter(p => {
      const pCat = (p.category || '').toLowerCase().trim();
      const pCatName = (p.categoryName || '').toLowerCase().trim();
      const pCatRef = String(p.categoryRef?._id || p.categoryRef || '');
      return (
        (catSlug && pCat === catSlug) ||
        (catName && (pCat === catName || pCatName === catName)) ||
        (catId && pCatRef === catId)
      );
    }).length;
  };

  const categoriesWithCounts = categories
    .map(cat => ({ ...cat, productCount: getProductCount(cat) }))
    .filter(cat => cat.productCount > 0);

  return (
    <div className="bg-white min-h-screen py-8 sm:py-12 font-body">
      <div className="site-container">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-[#777777] mb-5 select-none">
          <Link to="/" className="hover:text-[#2F941B] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-4 h-4 text-[#CCCCCC]" />
          <span className="text-[#222222] font-bold">Shop by Category</span>
        </nav>

        {/* Page Header */}
        <div className="border-b border-[#E5E5E5] pb-5 mb-8">
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#222222]">
            Shop by Category
          </h1>
          <p className="text-sm sm:text-base text-[#666666] mt-2 max-w-2xl">
            Explore our complete range of stone care chemicals, marble &amp; granite polishing materials, tile adhesives, and professional tools.
          </p>
        </div>

        {/* Loading Skeleton */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="border border-[#E5E5E5] rounded-[10px] p-6 space-y-3">
                <div className="w-11 h-11 rounded-lg skeleton-shimmer" />
                <div className="h-5 w-2/3 rounded skeleton-shimmer" />
                <div className="h-4 w-full rounded skeleton-shimmer" />
                <div className="h-4 w-1/3 rounded skeleton-shimmer" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="border border-[#E5E5E5] rounded-[10px] p-8 text-center bg-[#F7F7F7]">
            <p className="text-[#D9304F] font-semibold text-sm mb-3">{error}</p>
            <button
              onClick={loadData}
              className="btn-primary px-4 py-2 inline-flex items-center gap-2 text-sm cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && categoriesWithCounts.length === 0 && (
          <div className="border border-[#E5E5E5] rounded-[10px] p-10 text-center bg-[#F7F7F7]">
            <Layers className="w-10 h-10 text-[#999999] mx-auto mb-3" />
            <p className="text-[#222222] font-semibold text-base">No categories available</p>
            <p className="text-[#666666] text-sm mt-1">
              Categories with active products will appear here automatically.
            </p>
          </div>
        )}

        {/* 3-Column Category Grid */}
        {!loading && !error && categoriesWithCounts.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {categoriesWithCounts.map((cat, idx) => {
              const targetSlug = cat.slug || cat.name;
              const initials = (cat.name || 'C')
                .split(' ')
                .slice(0, 2)
                .map(w => w[0])
                .join('')
                .toUpperCase();
              const colorClass = SQUARE_COLORS[idx % SQUARE_COLORS.length];

              return (
                <div
                  key={cat._id || cat.slug || cat.name}
                  className="bg-white border border-[#E5E5E5] rounded-[10px] p-6 flex flex-col justify-between hover:border-[#2F941B] hover:shadow-[0_4px_12px_rgba(0,0,0,0.06)] transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div className={`w-11 h-11 rounded-lg border flex items-center justify-center font-headline font-bold text-sm ${colorClass}`}>
                        {initials}
                      </div>
                      <span className="text-xs font-semibold text-[#2F941B] bg-emerald-50 px-2.5 py-1 rounded-full">
                        {cat.productCount} {cat.productCount === 1 ? 'Product' : 'Products'}
                      </span>
                    </div>

                    <h2 className="font-headline text-lg font-bold text-[#222222] mb-2">
                      {cat.name}
                    </h2>

                    <p className="text-sm text-[#666666] leading-relaxed line-clamp-2 mb-5">
                      {cat.description || `Explore genuine ${cat.name.toLowerCase()} from trusted brands.`}
                    </p>
                  </div>

                  <Link
                    to={`/products?category=${encodeURIComponent(targetSlug)}`}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2F941B] hover:text-[#167333] transition-colors"
                  >
                    <span>Browse</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
