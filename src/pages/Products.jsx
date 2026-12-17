import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useParams, Link } from 'react-router-dom';
import {
  SlidersHorizontal,
  X,
  RotateCcw,
  Check,
  ChevronDown,
  ChevronRight,
  Package,
  ShieldCheck,
  Truck,
  CreditCard,
  Headphones,
  Search,
  ArrowUpDown
} from 'lucide-react';
import { fetchProducts, fetchProductsByCategory, fetchCategoryFilters, fetchCategories, fetchBrands, resolveImageUrl } from '../services/api';
import ProductCard from '../components/products/ProductCard';
import ProductGridSkeleton from '../components/products/ProductGridSkeleton';
import StaggerContainer from '../components/common/StaggerContainer';
import ScrollReveal from '../components/common/ScrollReveal';

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const routeParams = useParams();
  const [products, setProducts] = useState([]);
  const [dynamicFilters, setDynamicFilters] = useState({ brands: [], attributes: [] });
  const [selectedVariantFilters, setSelectedVariantFilters] = useState({});
  const [openFilterDropdown, setOpenFilterDropdown] = useState(null);
  const [categoriesList, setCategoriesList] = useState([]);
  const [brandsList, setBrandsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  // Filter states initialized from URL params (search params or /categories/:slug route)
  const categoryParam = searchParams.get('category') || routeParams.slug || 'All Categories';
  const subcategoryParam = searchParams.get('subcategory') || '';
  const brandParam = searchParams.get('brand') || 'All Brands';
  const searchParam = searchParams.get('search') || '';
  const sortParam = searchParams.get('sort') || 'featured';
  const inStockParam = searchParams.get('inStock') === 'true';

  // Load Categories & Brands dynamically from API
  useEffect(() => {
    fetchCategories()
      .then(data => {
        if (Array.isArray(data)) setCategoriesList(data);
      })
      .catch(e => setLoadError(e.message || 'Failed to load categories'));

    fetchBrands()
      .then(data => {
        if (Array.isArray(data)) setBrandsList(data);
      })
      .catch(e => console.warn('Failed to load brands list:', e.message));
  }, []);

  // Find active category object if any
  const activeCategoryObj = useMemo(() => {
    if (!categoryParam || categoryParam === 'All Categories' || categoryParam === 'All Products' || categoryParam === 'All') {
      return null;
    }
    const cleanParam = categoryParam.toLowerCase().trim();
    return categoriesList.find(c => {
      const slug = (c.slug || '').toLowerCase().trim();
      const name = (c.name || '').toLowerCase().trim();
      const id = (c._id || c.id || '').toString();
      return (
        cleanParam === slug ||
        cleanParam === name ||
        cleanParam === id ||
        cleanParam.replace(/-/g, ' ') === name ||
        slug.replace(/-/g, ' ') === cleanParam
      );
    }) || null;
  }, [categoryParam, categoriesList]);

  // Display title for current category
  const categoryDisplayName = useMemo(() => {
    if (!categoryParam || categoryParam === 'All Categories' || categoryParam === 'All Products' || categoryParam === 'All') {
      return 'All Categories';
    }
    return activeCategoryObj ? activeCategoryObj.name : categoryParam;
  }, [categoryParam, activeCategoryObj]);

  const categories = useMemo(() => {
    return categoriesList.map(c => ({
      ...c,
      name: c.name,
      slug: c.slug || c.name
    }));
  }, [categoriesList]);

  // Resolve brands dynamically (from brand API or current products fallback)
  const brands = useMemo(() => {
    const list = new Set();
    brandsList.forEach(b => { if (b.name) list.add(b.name); });
    products.forEach(p => { if (p.brand) list.add(p.brand); });
    return ['All Brands', ...Array.from(list).sort()];
  }, [brandsList, products]);

  // Load products based on query params
  useEffect(() => {
    let isCancelled = false;

    const loadProducts = async () => {
      setLoading(true);
      setLoadError('');
      setPage(1);
      try {
        const params = { page: 1, limit: 12, fields: 'card' };
        const isAllSelected = !categoryParam || categoryParam === 'All Categories' || categoryParam === 'All Products' || categoryParam === 'All';
        
        const selectedCategory = !isAllSelected
          ? activeCategoryObj?.slug || categoryParam
          : null;
        if (brandParam && brandParam !== 'All Brands') params.brand = brandParam;
        if (searchParam) params.search = searchParam;
        if (sortParam) params.sort = sortParam;
        if (inStockParam) params.inStock = 'true';
        const activeVariantEntries = Object.entries(selectedVariantFilters).filter(([, vals]) => Array.isArray(vals) && vals.length > 0);
        if (activeVariantEntries.length > 0) {
          params.variantFilters = JSON.stringify(Object.fromEntries(activeVariantEntries));
        }

        const data = selectedCategory
          ? await fetchProductsByCategory(selectedCategory, params)
          : await fetchProducts(params);
        if (!isCancelled) {
          setProducts(data.products || []);
          setTotalProducts(data.total || (data.products || []).length);
        }
      } catch (err) {
        if (!isCancelled) {
          setLoadError(err.message || 'Failed to load products');
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    loadProducts();

    return () => {
      isCancelled = true;
    };
  }, [categoryParam, activeCategoryObj?.slug, brandParam, searchParam, sortParam, inStockParam, selectedVariantFilters]);

  const handleLoadMore = async () => {
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const params = { page: nextPage, limit: 12, fields: 'card' };
      const isAllSelected = !categoryParam || categoryParam === 'All Categories' || categoryParam === 'All Products' || categoryParam === 'All';
      const selectedCategory = !isAllSelected
        ? activeCategoryObj?.slug || categoryParam
        : null;
      if (brandParam && brandParam !== 'All Brands') params.brand = brandParam;
      if (searchParam) params.search = searchParam;
      if (sortParam) params.sort = sortParam;
      if (inStockParam) params.inStock = 'true';
      const activeVariantEntries = Object.entries(selectedVariantFilters).filter(([, vals]) => Array.isArray(vals) && vals.length > 0);
      if (activeVariantEntries.length > 0) {
        params.variantFilters = JSON.stringify(Object.fromEntries(activeVariantEntries));
      }
      const data = selectedCategory
        ? await fetchProductsByCategory(selectedCategory, params)
        : await fetchProducts(params);
      const nextItems = data.products || [];
      setProducts(prev => [...prev, ...nextItems]);
      setPage(nextPage);
    } catch (err) {
      setLoadError(err.message || 'Failed to load more products');
    } finally {
      setLoadingMore(false);
    }
  };

  // Load dynamic category filters from MongoDB product variants
  useEffect(() => {
    let isCancelled = false;
    setSelectedVariantFilters({});
    setOpenFilterDropdown(null);

    const isAllSelected = !categoryParam || categoryParam === 'All Categories' || categoryParam === 'All Products' || categoryParam === 'All';
    const selectedCategory = !isAllSelected ? (activeCategoryObj?.slug || categoryParam) : '';

    fetchCategoryFilters(selectedCategory)
      .then(data => {
        if (!isCancelled && data) {
          setDynamicFilters({
            brands: Array.isArray(data.brands) ? data.brands : [],
            attributes: Array.isArray(data.attributes) ? data.attributes : []
          });
        }
      })
      .catch(() => {
        if (!isCancelled) setDynamicFilters({ brands: [], attributes: [] });
      });

    return () => {
      isCancelled = true;
    };
  }, [categoryParam, activeCategoryObj?.slug]);

  const updateFilters = newParams => {
    const current = Object.fromEntries(searchParams.entries());
    const merged = { ...current, ...newParams };
    Object.keys(merged).forEach(k => {
      if (!merged[k] || merged[k] === 'All Categories' || merged[k] === 'All Brands' || merged[k] === 'false') {
        delete merged[k];
      }
    });
    setSearchParams(merged);
  };

  const handleResetFilters = () => {
    setSearchParams({});
    setIsMobileFilterOpen(false);
  };

  const activeFiltersCount =
    (categoryParam !== 'All Categories' ? 1 : 0) +
    (brandParam !== 'All Brands' ? 1 : 0) +
    (searchParam ? 1 : 0) +
    (inStockParam ? 1 : 0);

  return (
    <div className="bg-white min-h-screen py-4 sm:py-8">
      <div className="site-container">
        
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-1.5 text-xs text-neutral-500 font-sans mb-4 select-none flex-wrap">
          <Link to="/" className="hover:text-black transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
          <Link to="/products" className="hover:text-black transition-colors">
            Catalog
          </Link>
          {categoryDisplayName !== 'All Categories' && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
              <span className="text-black font-semibold truncate max-w-[200px]">
                {categoryDisplayName}
              </span>
            </>
          )}
        </nav>

        {/* Catalog Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between pb-4 sm:pb-6 mb-4 sm:mb-6 border-b border-neutral-200 gap-3">
          <div>
            <h1 className="font-sans font-bold text-xl sm:text-2xl lg:text-3xl text-black tracking-tight">
              {categoryDisplayName !== 'All Categories' ? categoryDisplayName : 'All Stone Care Products'}
            </h1>
            <p className="font-sans text-xs sm:text-sm text-neutral-500 mt-1">
              Showing {products.length} verified products available for direct online purchase.
            </p>
          </div>

          {loadError && (
            <div role="alert" className="mb-4 p-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-sm">
              {loadError}
            </div>
          )}

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
            {/* Sort Select */}
            <div className="relative flex-1 sm:flex-none">
              <select
                value={sortParam}
                onChange={e => updateFilters({ sort: e.target.value })}
                className="w-full sm:w-auto px-3 py-2.5 bg-white border border-neutral-300 rounded-xl text-xs font-semibold text-neutral-800 focus:outline-none focus:border-black cursor-pointer shadow-2xs pr-8"
              >
                <option value="featured">Featured / Best Sellers</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Customer Rating</option>
              </select>
            </div>
          </div>
        </div>



        <div className="flex flex-row items-start gap-2.5 sm:gap-4 lg:gap-6">
          {/* Mobile Vertical Category Sidebar (HomeRun Style) */}
          {categories.length > 0 && (
            <aside className="lg:hidden w-[92px] sm:w-[100px] flex-shrink-0 bg-white border-r border-[#e2e3e1] sticky top-16 self-start max-h-[calc(100vh-72px)] overflow-y-auto scrollbar-hide">
              <div className="divide-y divide-neutral-100">
                {categories.map(cat => {
                  const isSelected = activeCategoryObj?.slug === cat.slug || categoryParam === cat.slug;
                  const imgSrc = cat.image
                    ? resolveImageUrl(cat.image)
                    : cat.imageId
                      ? resolveImageUrl(`/api/images/${cat.imageId}`)
                      : '';
                  return (
                    <button
                      key={cat._id || cat.slug}
                      type="button"
                      onClick={() => updateFilters({ category: cat.slug })}
                      className={`w-full flex flex-col items-center justify-center gap-1.5 px-1.5 py-3 text-center transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#EAF6E9] text-[#16803C] font-semibold border-r-4 border-[#16803C]'
                          : 'bg-white text-[#222222] hover:bg-[#F3F8F2]'
                      }`}
                    >
                      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg bg-white border border-neutral-200/70 overflow-hidden flex items-center justify-center flex-shrink-0 p-1">
                        {imgSrc ? (
                          <img
                            src={imgSrc}
                            alt={cat.name}
                            className="w-full h-full object-contain"
                            loading="lazy"
                          />
                        ) : (
                          <Package className="w-5 h-5 text-neutral-400" />
                        )}
                      </div>
                      <span className="text-[11px] leading-tight line-clamp-2 break-words w-full">
                        {cat.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>
          )}

          {/* Desktop Left Category Sidebar (HomeRun Style) */}
          {categories.length > 0 && (
            <aside className="hidden lg:block w-[300px] flex-shrink-0 bg-white rounded-2xl border border-[#e2e3e1] shadow-2xs overflow-hidden sticky top-24">
              <div className="divide-y divide-neutral-100">
                {categories.map(cat => {
                  const isSelected = activeCategoryObj?.slug === cat.slug || categoryParam === cat.slug;
                  const imgSrc = cat.image
                    ? resolveImageUrl(cat.image)
                    : cat.imageId
                      ? resolveImageUrl(`/api/images/${cat.imageId}`)
                      : '';
                  return (
                    <button
                      key={cat._id || cat.slug}
                      type="button"
                      onClick={() => updateFilters({ category: cat.slug })}
                      className={`w-full flex items-center gap-3.5 px-4 py-3 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#EAF6E9] text-[#16803C] font-semibold border-r-4 border-[#16803C]'
                          : 'bg-white text-[#222222] hover:bg-[#F3F8F2]'
                      }`}
                    >
                      <div className="w-16 h-16 rounded-[10px] bg-white border border-neutral-200/70 overflow-hidden flex items-center justify-center flex-shrink-0 p-1">
                        {imgSrc ? (
                          <img
                            src={imgSrc}
                            alt={cat.name}
                            className="w-full h-full object-contain"
                            loading="lazy"
                          />
                        ) : (
                          <Package className="w-6 h-6 text-neutral-400" />
                        )}
                      </div>
                      <span className="text-[13px] leading-snug line-clamp-2">
                        {cat.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>
          )}

          {/* Main Product Grid */}
          <main className="flex-1 min-w-0">
            {loading ? (
              <ProductGridSkeleton count={8} />
            ) : loadError ? (
              <div className="bg-white rounded-2xl border border-red-200 p-10 sm:p-14 text-center space-y-3">
                <h3 className="font-['Manrope'] font-bold text-lg text-black">Unable to Load Products</h3>
                <p className="text-xs text-neutral-600 max-w-sm mx-auto">{loadError}</p>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="mt-3 inline-flex items-center gap-2 bg-black text-white text-xs font-bold px-5 py-2.5 rounded-xl cursor-pointer hover:bg-neutral-800 transition-colors"
                >
                  Retry
                </button>
              </div>
            ) : products.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#e2e3e1] p-10 sm:p-14 text-center space-y-3">
                <h3 className="font-['Manrope'] font-bold text-lg text-black">No Products Found</h3>
                <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                  Try adjusting your selected filters or clearing the search keyword.
                </p>
                <button
                  onClick={handleResetFilters}
                  className="mt-3 inline-flex items-center gap-2 bg-black text-[#ffdf9c] text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <>
                <div
                  key={`${categoryParam}-${brandParam}-${sortParam}`}
                  className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-4 lg:gap-5"
                >
                  {products.map(product => (
                    <ProductCard key={product.id || product._id || product.sku} product={product} />
                  ))}
                </div>
                {products.length < totalProducts && (
                  <div className="mt-8 flex justify-center">
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={handleLoadMore}
                      className="px-6 py-2.5 rounded-lg bg-white hover:bg-[#F9FAFB] border border-[#D1D5DB] text-sm font-semibold text-[#111827] cursor-pointer transition-colors disabled:opacity-60"
                    >
                      {loadingMore ? 'Loading...' : `Show More Products (${totalProducts - products.length} remaining)`}
                    </button>
                  </div>
                )}
              </>
            )}
          </main>
        </div>

      </div>

      {/* Mobile Filters Slide-in Bottom Sheet / Drawer */}
      {isMobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center lg:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => setIsMobileFilterOpen(false)}
          />

          {/* Bottom Drawer */}
          <div className="relative w-full max-h-[85vh] bg-white rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 shadow-2xl z-10 overflow-y-auto flex flex-col max-w-lg">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100 mb-4 sticky top-0 bg-white z-10">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-amber-700" />
                <h3 className="font-['Manrope'] font-bold text-base text-black">Filter Catalog</h3>
              </div>
              <button
                onClick={() => setIsMobileFilterOpen(false)}
                className="p-1.5 text-neutral-400 hover:text-black rounded-lg hover:bg-neutral-100"
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-5 text-xs font-['Inter'] flex-1">
              {/* Category Options */}
              <div>
                <h4 className="font-bold text-neutral-900 mb-2">Category</h4>
                <div className="space-y-1">
                  {categories.map(c => {
                    const isCatSelected =
                      (c.slug === 'All Categories' && (categoryDisplayName === 'All Categories' || !categoryParam)) ||
                      (c.slug !== 'All Categories' && (categoryParam === c.slug || categoryParam === c.name || activeCategoryObj?.slug === c.slug));

                    return (
                      <button
                        key={c.slug}
                        onClick={() => updateFilters({ category: c.slug })}
                        className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between ${
                          isCatSelected
                            ? 'bg-black text-[#ffdf9c]'
                            : 'bg-neutral-50 text-neutral-700'
                        }`}
                      >
                        <span>{c.name}</span>
                        {isCatSelected && <Check className="w-4 h-4" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Brand Options */}
              <div className="pt-3 border-t border-neutral-100">
                <h4 className="font-bold text-neutral-900 mb-2">Brand</h4>
                <div className="grid grid-cols-2 gap-2">
                  {brands.map(b => (
                    <button
                      key={b}
                      onClick={() => updateFilters({ brand: b })}
                      className={`p-2.5 rounded-xl text-xs font-semibold border text-center ${
                        brandParam === b
                          ? 'bg-black text-[#ffdf9c] border-black'
                          : 'bg-neutral-50 text-neutral-700 border-neutral-200'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>

              {/* Stock */}
              <div className="pt-3 border-t border-neutral-100">
                <label className="flex items-center gap-2 p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inStockParam}
                    onChange={e => updateFilters({ inStock: e.target.checked ? 'true' : 'false' })}
                    className="w-4 h-4 rounded cursor-pointer"
                  />
                  <span>Show In-Stock Products Only</span>
                </label>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="flex items-center gap-2 pt-4 mt-4 border-t border-neutral-100 sticky bottom-0 bg-white">
              <button
                onClick={handleResetFilters}
                className="w-1/3 py-3 border border-neutral-300 rounded-xl font-semibold text-neutral-700 text-xs hover:bg-neutral-100"
              >
                Reset
              </button>
              <button
                onClick={() => setIsMobileFilterOpen(false)}
                className="w-2/3 py-3 bg-black text-[#ffdf9c] rounded-xl font-bold text-xs hover:bg-neutral-800 shadow-xs"
              >
                Apply Filters ({products.length})
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
