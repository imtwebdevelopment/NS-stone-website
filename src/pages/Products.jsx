import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useParams, Link } from 'react-router-dom';
import {
  SlidersHorizontal,
  X,
  RotateCcw,
  Check,
  ChevronDown,
  ChevronUp,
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
import { DEFAULT_SEO, applyDocumentSeo, generateSeoKeywords, normalizeSeoKeywords } from '../utils/seo';

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const routeParams = useParams();
  const [products, setProducts] = useState([]);
  const [dynamicFilters, setDynamicFilters] = useState({
    brands: [],
    brandCounts: {},
    attributes: [],
    attributeCounts: {},
    categoryCounts: {}
  });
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

  // Subcategories defined inside the active category (only shown when present)
  const activeSubcategories = useMemo(() => {
    if (!activeCategoryObj || !Array.isArray(activeCategoryObj.subcategories)) return [];
    return activeCategoryObj.subcategories
      .map(sub =>
        typeof sub === 'string'
          ? { name: sub.trim(), image: '' }
          : { name: String(sub?.name || '').trim(), image: sub?.image || '' }
      )
      .filter(sub => sub.name);
  }, [activeCategoryObj]);

  const showSubcategorySidebar = Boolean(activeCategoryObj && activeSubcategories.length > 0);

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

  // Resolve brands dynamically: scoped to selected category when a category is active
  const isAllCategories =
    !categoryParam ||
    categoryParam === 'All Categories' ||
    categoryParam === 'All Products' ||
    categoryParam === 'All';

  useEffect(() => {
    const productKeywords = products
      .slice(0, 8)
      .map(p => p.seoKeywords || generateSeoKeywords({
        name: p.name,
        brand: p.brandName || p.brand,
        categoryName: p.categoryName || categoryDisplayName,
        category: p.category
      }))
      .filter(Boolean)
      .join(', ');

    const heading = searchParam
      ? `Search results for "${searchParam}"`
      : isAllCategories
        ? 'All Construction & Stone Care Chemicals'
        : categoryDisplayName;

    applyDocumentSeo({
      title: `${heading} | NS Stone Chemicals`,
      description: `Browse ${heading} at NS Stone Chemicals${brandParam && brandParam !== 'All Brands' ? ` from ${brandParam}` : ''}. Genuine construction & stone care products across India.`,
      keywords: normalizeSeoKeywords([
        searchParam,
        isAllCategories ? '' : categoryDisplayName,
        brandParam && brandParam !== 'All Brands' ? brandParam : '',
        productKeywords,
        DEFAULT_SEO.keywords
      ].filter(Boolean).join(', '))
    });

    return () => {
      applyDocumentSeo(DEFAULT_SEO);
    };
  }, [categoryDisplayName, isAllCategories, brandParam, searchParam, products]);

  const brands = useMemo(() => {
    const list = new Set();
    if (Array.isArray(dynamicFilters.brands) && dynamicFilters.brands.length > 0) {
      dynamicFilters.brands.forEach(b => {
        if (b && String(b).trim()) list.add(String(b).trim());
      });
    } else {
      products.forEach(p => {
        if (p.brand) list.add(p.brand);
      });
    }
    return ['All Brands', ...Array.from(list).sort((a, b) => a.localeCompare(b))];
  }, [dynamicFilters.brands, products]);

  // Load products based on query params
  useEffect(() => {
    let isCancelled = false;

    const loadProducts = async () => {
      setLoading(true);
      setLoadError('');
      setPage(1);
      try {
        const params = { page: 1, limit: 24, fields: 'card' };
        const isAllSelected = !categoryParam || categoryParam === 'All Categories' || categoryParam === 'All Products' || categoryParam === 'All';
        
        const selectedCategory = !isAllSelected
          ? activeCategoryObj?.slug || categoryParam
          : null;
        if (brandParam && brandParam !== 'All Brands') params.brand = brandParam;
        if (subcategoryParam) params.subcategory = subcategoryParam;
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
  }, [categoryParam, activeCategoryObj?.slug, subcategoryParam, brandParam, searchParam, sortParam, inStockParam, selectedVariantFilters]);

  const handleLoadMore = async () => {
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const params = { page: nextPage, limit: 24, fields: 'card' };
      const isAllSelected = !categoryParam || categoryParam === 'All Categories' || categoryParam === 'All Products' || categoryParam === 'All';
      const selectedCategory = !isAllSelected
        ? activeCategoryObj?.slug || categoryParam
        : null;
      if (brandParam && brandParam !== 'All Brands') params.brand = brandParam;
      if (subcategoryParam) params.subcategory = subcategoryParam;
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

  // Load real-time dynamic category filters from MongoDB matching current products
  useEffect(() => {
    let isCancelled = false;
    setOpenFilterDropdown(null);

    const isAllSelected = !categoryParam || categoryParam === 'All Categories' || categoryParam === 'All Products' || categoryParam === 'All';
    const selectedCategory = !isAllSelected ? (activeCategoryObj?.slug || categoryParam) : '';

    fetchCategoryFilters({
      category: selectedCategory,
      subcategory: subcategoryParam,
      brand: brandParam,
      search: searchParam,
      inStock: inStockParam
    })
      .then(data => {
        if (!isCancelled && data) {
          setDynamicFilters({
            brands: Array.isArray(data.brands) ? data.brands : [],
            brandCounts: data.brandCounts && typeof data.brandCounts === 'object' ? data.brandCounts : {},
            attributes: Array.isArray(data.attributes) ? data.attributes : [],
            attributeCounts: data.attributeCounts && typeof data.attributeCounts === 'object' ? data.attributeCounts : {},
            categoryCounts: data.categoryCounts && typeof data.categoryCounts === 'object' ? data.categoryCounts : {}
          });
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setDynamicFilters({
            brands: [],
            brandCounts: {},
            attributes: [],
            attributeCounts: {},
            categoryCounts: {}
          });
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [categoryParam, activeCategoryObj?.slug, subcategoryParam, brandParam, searchParam, inStockParam]);

  // Clear selected attribute filters when category changes
  useEffect(() => {
    setSelectedVariantFilters({});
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
    setSelectedVariantFilters({});
    setOpenFilterDropdown(null);
    setIsMobileFilterOpen(false);
  };

  const variantFilterCount = Object.values(selectedVariantFilters).reduce(
    (sum, vals) => sum + (Array.isArray(vals) ? vals.length : 0),
    0
  );

  const activeFiltersCount =
    (categoryParam !== 'All Categories' ? 1 : 0) +
    (subcategoryParam ? 1 : 0) +
    (brandParam !== 'All Brands' ? 1 : 0) +
    (searchParam ? 1 : 0) +
    (inStockParam ? 1 : 0) +
    variantFilterCount;

  return (
    <div className="bg-white min-h-screen py-4 sm:py-7">
      <div className="site-container">
        <div className="flex flex-row items-start gap-3 sm:gap-4 lg:gap-5">
          {/* Mobile Vertical Sidebar: Subcategories when active category has them, otherwise Categories */}
          {categories.length > 0 && (
            <aside className="lg:hidden w-[96px] sm:w-[106px] flex-shrink-0 bg-white border-r border-[#E5E7EB] sticky top-16 self-start max-h-[calc(100vh-72px)] overflow-y-auto no-scrollbar">
              {showSubcategorySidebar ? (
                <div className="space-y-0.5">
                  {(() => {
                    const parentImg = activeCategoryObj.image
                      ? resolveImageUrl(activeCategoryObj.image)
                      : activeCategoryObj.imageId
                        ? resolveImageUrl(`/api/images/${activeCategoryObj.imageId}`)
                        : '';
                    const isAllSubSelected = !subcategoryParam;
                    return (
                      <button
                        type="button"
                        onClick={() => updateFilters({ subcategory: '', brand: 'All Brands' })}
                        className={`w-full flex flex-col items-center justify-center gap-1.5 px-1.5 py-3 text-center transition-colors cursor-pointer ${
                          isAllSubSelected
                            ? 'bg-[#E6F4EA] text-[#111827] font-semibold border-r-[3px] border-[#167333]'
                            : 'bg-white text-[#374151] hover:bg-[#F9FAFB]'
                        }`}
                      >
                        <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#F3F4F6] overflow-hidden flex items-center justify-center flex-shrink-0 p-1">
                          {parentImg ? (
                            <img src={parentImg} alt={activeCategoryObj.name} className="w-full h-full object-contain" loading="lazy" />
                          ) : (
                            <Package className="w-5 h-5 text-neutral-400" />
                          )}
                        </div>
                        <span className="text-[11.5px] leading-tight line-clamp-2 break-words w-full">
                          {activeCategoryObj.name}
                        </span>
                      </button>
                    );
                  })()}
                  {activeSubcategories.map(sub => {
                    const isSelected = subcategoryParam.toLowerCase().trim() === sub.name.toLowerCase().trim();
                    const subImg = sub.image ? resolveImageUrl(sub.image) : '';
                    return (
                      <button
                        key={sub.name}
                        type="button"
                        onClick={() => updateFilters({ subcategory: sub.name, brand: 'All Brands' })}
                        className={`w-full flex flex-col items-center justify-center gap-1.5 px-1.5 py-3 text-center transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#E6F4EA] text-[#111827] font-semibold border-r-[3px] border-[#167333]'
                            : 'bg-white text-[#374151] hover:bg-[#F9FAFB]'
                        }`}
                      >
                        <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#F3F4F6] overflow-hidden flex items-center justify-center flex-shrink-0 p-1">
                          {subImg ? (
                            <img src={subImg} alt={sub.name} className="w-full h-full object-contain" loading="lazy" />
                          ) : (
                            <Package className="w-5 h-5 text-neutral-400" />
                          )}
                        </div>
                        <span className="text-[11.5px] leading-tight line-clamp-2 break-words w-full">
                          {sub.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-0.5">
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
                        onClick={() => updateFilters({ category: cat.slug, subcategory: '', brand: 'All Brands' })}
                        className={`w-full flex flex-col items-center justify-center gap-1.5 px-1.5 py-3 text-center transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#E6F4EA] text-[#111827] font-semibold border-r-[3px] border-[#167333]'
                            : 'bg-white text-[#374151] hover:bg-[#F9FAFB]'
                        }`}
                      >
                        <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#F3F4F6] overflow-hidden flex items-center justify-center flex-shrink-0 p-1">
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
                        <span className="text-[11.5px] leading-tight line-clamp-2 break-words w-full">
                          {cat.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </aside>
          )}

          {/* Desktop Left Sidebar: Subcategories when active category has them, otherwise Categories */}
          {categories.length > 0 && (
            <aside className="hidden lg:block w-[230px] xl:w-[250px] flex-shrink-0 bg-white border-r border-[#E5E7EB] sticky top-24 self-start max-h-[calc(100vh-110px)] overflow-y-auto no-scrollbar">
              {showSubcategorySidebar ? (
                <div className="space-y-1">
                  {(() => {
                    const parentImg = activeCategoryObj.image
                      ? resolveImageUrl(activeCategoryObj.image)
                      : activeCategoryObj.imageId
                        ? resolveImageUrl(`/api/images/${activeCategoryObj.imageId}`)
                        : '';
                    const isAllSubSelected = !subcategoryParam;
                    return (
                      <button
                        type="button"
                        onClick={() => updateFilters({ subcategory: '', brand: 'All Brands' })}
                        className={`w-full flex items-center gap-3.5 px-4 py-3 text-left transition-colors cursor-pointer ${
                          isAllSubSelected
                            ? 'bg-[#E6F4EA] text-[#111827] font-semibold border-r-[3px] border-[#167333]'
                            : 'bg-white text-[#374151] hover:bg-[#F9FAFB]'
                        }`}
                      >
                        <div className="w-13 h-13 rounded-full bg-[#F3F4F6] overflow-hidden flex items-center justify-center flex-shrink-0 p-1">
                          {parentImg ? (
                            <img src={parentImg} alt={activeCategoryObj.name} className="w-full h-full object-contain" loading="lazy" />
                          ) : (
                            <Package className="w-5 h-5 text-neutral-400" />
                          )}
                        </div>
                        <span className="text-[14.5px] leading-snug line-clamp-2">
                          {activeCategoryObj.name}
                        </span>
                      </button>
                    );
                  })()}
                  {activeSubcategories.map(sub => {
                    const isSelected = subcategoryParam.toLowerCase().trim() === sub.name.toLowerCase().trim();
                    const subImg = sub.image ? resolveImageUrl(sub.image) : '';
                    return (
                      <button
                        key={sub.name}
                        type="button"
                        onClick={() => updateFilters({ subcategory: sub.name, brand: 'All Brands' })}
                        className={`w-full flex items-center gap-3.5 px-4 py-3 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#E6F4EA] text-[#111827] font-semibold border-r-[3px] border-[#167333]'
                            : 'bg-white text-[#374151] hover:bg-[#F9FAFB]'
                        }`}
                      >
                        <div className="w-13 h-13 rounded-full bg-[#F3F4F6] overflow-hidden flex items-center justify-center flex-shrink-0 p-1">
                          {subImg ? (
                            <img src={subImg} alt={sub.name} className="w-full h-full object-contain" loading="lazy" />
                          ) : (
                            <Package className="w-5 h-5 text-neutral-400" />
                          )}
                        </div>
                        <span className="text-[14.5px] leading-snug line-clamp-2">
                          {sub.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-1">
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
                        onClick={() => updateFilters({ category: cat.slug, subcategory: '', brand: 'All Brands' })}
                        className={`w-full flex items-center gap-3.5 px-4 py-3 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#E6F4EA] text-[#111827] font-semibold border-r-[3px] border-[#167333]'
                            : 'bg-white text-[#374151] hover:bg-[#F9FAFB]'
                        }`}
                      >
                        <div className="w-13 h-13 rounded-full bg-[#F3F4F6] overflow-hidden flex items-center justify-center flex-shrink-0 p-1">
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
                        <span className="text-[14.5px] leading-snug line-clamp-2">
                          {cat.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </aside>
          )}

          {/* Main Right Content: Breadcrumb + Title + Filter/Sort Bar + Product Grid */}
          <main className="flex-1 min-w-0">
            {/* Breadcrumb Navigation */}
            <nav className="flex items-center gap-1.5 text-[12.5px] sm:text-[13px] text-[#6B7280] font-sans mb-2 select-none flex-wrap">
              <Link to="/" className="hover:text-[#111827] transition-colors">
                Home
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" />
              <Link to="/products" className="hover:text-[#111827] transition-colors">
                Catalog
              </Link>
              {categoryDisplayName !== 'All Categories' && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" />
                  {subcategoryParam ? (
                    <>
                      <button
                        type="button"
                        onClick={() => updateFilters({ subcategory: '' })}
                        className="hover:text-[#111827] transition-colors truncate max-w-[180px] cursor-pointer"
                      >
                        {categoryDisplayName}
                      </button>
                      <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" />
                      <span className="text-[#111827] font-medium truncate max-w-[200px]">
                        {subcategoryParam}
                      </span>
                    </>
                  ) : (
                    <span className="text-[#111827] font-medium truncate max-w-[220px]">
                      {categoryDisplayName}
                    </span>
                  )}
                </>
              )}
            </nav>

            {/* Page Heading */}
            <h1 className="font-sans font-bold text-[22px] sm:text-[28px] lg:text-[32px] text-[#111827] tracking-tight leading-tight mb-4">
              {subcategoryParam
                ? subcategoryParam
                : categoryDisplayName !== 'All Categories'
                  ? categoryDisplayName
                  : 'All Stone Care Products'}
            </h1>

            {/* Inline Filter & Sort Bar matching reference */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5">
              {/* Left: Filter: Category ⌄ Brand ⌄ Availability ⌄ */}
              <div className="flex items-center gap-3.5 sm:gap-5 flex-wrap">
                <span className="text-[13.5px] text-[#6B7280]">Filter:</span>

                {/* Category Filter Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenFilterDropdown(prev => (prev === 'category' ? null : 'category'))}
                    className={`inline-flex items-center gap-1.5 text-[13.5px] font-medium cursor-pointer transition-colors ${
                      openFilterDropdown === 'category'
                        ? 'px-3 py-1.5 rounded-lg border border-[#111827] bg-white text-[#111827]'
                        : 'text-[#111827] py-1.5'
                    }`}
                  >
                    <span className={openFilterDropdown === 'category' ? 'underline underline-offset-4' : ''}>
                      Category
                    </span>
                    {openFilterDropdown === 'category' ? (
                      <ChevronUp className="w-3.5 h-3.5 text-[#111827]" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-[#4B5563]" />
                    )}
                  </button>
                  {openFilterDropdown === 'category' && (
                    <div className="absolute top-full left-0 mt-1.5 w-64 bg-white rounded-xl border border-[#E5E7EB] shadow-lg z-30 overflow-hidden">
                      <div className="px-4 py-3 border-b border-[#F3F4F6] flex items-center justify-between text-[13px]">
                        <span className="text-[#6B7280]">
                          {categoryDisplayName !== 'All Categories' ? '1 selected' : '0 selected'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            updateFilters({
                              category: 'All Categories',
                              subcategory: '',
                              brand: 'All Brands'
                            });
                            setOpenFilterDropdown(null);
                          }}
                          className="text-[#111827] underline underline-offset-2 font-medium cursor-pointer hover:opacity-75"
                        >
                          Reset
                        </button>
                      </div>
                      <div className="py-1.5 max-h-64 overflow-y-auto">
                        {categories.map(c => {
                          const isChecked =
                            activeCategoryObj?.slug === c.slug || categoryParam === c.slug;
                          const slugKey = String(c.slug || '').trim().toLowerCase();
                          const nameKey = String(c.name || '').trim().toLowerCase();
                          const catCount =
                            dynamicFilters.categoryCounts?.[slugKey] ??
                            dynamicFilters.categoryCounts?.[nameKey] ??
                            c.productCount ??
                            null;
                          return (
                            <button
                              key={c._id || c.slug}
                              type="button"
                              onClick={() => {
                                updateFilters({
                                  category: isChecked ? 'All Categories' : c.slug,
                                  subcategory: '',
                                  brand: 'All Brands'
                                });
                                setOpenFilterDropdown(null);
                              }}
                              className="w-full px-4 py-2.5 flex items-center gap-3 text-left text-[13.5px] text-[#111827] hover:bg-[#F9FAFB] cursor-pointer"
                            >
                              <span
                                className={`w-4 h-4 rounded-[4px] border flex items-center justify-center flex-shrink-0 ${
                                  isChecked
                                    ? 'bg-[#111827] border-[#111827] text-white'
                                    : 'border-[#D1D5DB] bg-white'
                                }`}
                              >
                                {isChecked && <Check className="w-3 h-3 stroke-[2.5]" />}
                              </span>
                              <span className="truncate">
                                {c.name}{catCount != null ? ` (${catCount})` : ''}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Brand Filter Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenFilterDropdown(prev => (prev === 'brand' ? null : 'brand'))}
                    className={`inline-flex items-center gap-1.5 text-[13.5px] font-medium cursor-pointer transition-colors ${
                      openFilterDropdown === 'brand'
                        ? 'px-3 py-1.5 rounded-lg border border-[#111827] bg-white text-[#111827]'
                        : 'text-[#111827] py-1.5'
                    }`}
                  >
                    <span className={openFilterDropdown === 'brand' ? 'underline underline-offset-4' : ''}>
                      {brandParam !== 'All Brands' ? brandParam : 'Brand'}
                    </span>
                    {openFilterDropdown === 'brand' ? (
                      <ChevronUp className="w-3.5 h-3.5 text-[#111827]" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-[#4B5563]" />
                    )}
                  </button>
                  {openFilterDropdown === 'brand' && (
                    <div className="absolute top-full left-0 mt-1.5 w-64 bg-white rounded-xl border border-[#E5E7EB] shadow-lg z-30 overflow-hidden">
                      <div className="px-4 py-3 border-b border-[#F3F4F6] flex items-center justify-between text-[13px]">
                        <span className="text-[#6B7280]">
                          {brandParam !== 'All Brands' ? '1 selected' : '0 selected'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            updateFilters({ brand: 'All Brands' });
                            setOpenFilterDropdown(null);
                          }}
                          className="text-[#111827] underline underline-offset-2 font-medium cursor-pointer hover:opacity-75"
                        >
                          Reset
                        </button>
                      </div>
                      <div className="py-1.5 max-h-64 overflow-y-auto">
                        {brands
                          .filter(b => b !== 'All Brands')
                          .map(b => {
                            const isChecked = brandParam === b;
                            const brandCount =
                              dynamicFilters.brandCounts?.[b] ??
                              products.filter(p => p.brand === b).length;
                            return (
                              <button
                                key={b}
                                type="button"
                                onClick={() => {
                                  updateFilters({ brand: isChecked ? 'All Brands' : b });
                                  setOpenFilterDropdown(null);
                                }}
                                className="w-full px-4 py-2.5 flex items-center gap-3 text-left text-[13.5px] text-[#111827] hover:bg-[#F9FAFB] cursor-pointer"
                              >
                                <span
                                  className={`w-4 h-4 rounded-[4px] border flex items-center justify-center flex-shrink-0 ${
                                    isChecked
                                      ? 'bg-[#111827] border-[#111827] text-white'
                                      : 'border-[#D1D5DB] bg-white'
                                  }`}
                                >
                                  {isChecked && <Check className="w-3 h-3 stroke-[2.5]" />}
                                </span>
                                <span className="truncate">
                                  {b} ({brandCount})
                                </span>
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Dynamic Attribute Filters (if available for category) */}
                {(dynamicFilters.attributes || []).slice(0, 3).map(attr => {
                  const selectedVals = selectedVariantFilters[attr.name] || [];
                  const isOpen = openFilterDropdown === attr.name;
                  return (
                    <div key={attr.name} className="relative hidden sm:block">
                      <button
                        type="button"
                        onClick={() => setOpenFilterDropdown(prev => (prev === attr.name ? null : attr.name))}
                        className={`inline-flex items-center gap-1.5 text-[13.5px] font-medium cursor-pointer transition-colors ${
                          isOpen
                            ? 'px-3 py-1.5 rounded-lg border border-[#111827] bg-white text-[#111827]'
                            : 'text-[#111827] py-1.5'
                        }`}
                      >
                        <span className={isOpen ? 'underline underline-offset-4' : ''}>
                          {selectedVals.length === 1
                            ? `${attr.name}: ${selectedVals[0]}`
                            : selectedVals.length > 1
                              ? `${attr.name} (${selectedVals.length})`
                              : attr.name}
                        </span>
                        {isOpen ? (
                          <ChevronUp className="w-3.5 h-3.5 text-[#111827]" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 text-[#4B5563]" />
                        )}
                      </button>
                      {isOpen && (
                        <div className="absolute top-full left-0 mt-1.5 w-64 bg-white rounded-xl border border-[#E5E7EB] shadow-lg z-30 overflow-hidden">
                          <div className="px-4 py-3 border-b border-[#F3F4F6] flex items-center justify-between text-[13px]">
                            <span className="text-[#6B7280]">
                              {selectedVals.length} selected
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedVariantFilters(prev => ({ ...prev, [attr.name]: [] }));
                                setOpenFilterDropdown(null);
                              }}
                              className="text-[#111827] underline underline-offset-2 font-medium cursor-pointer hover:opacity-75"
                            >
                              Reset
                            </button>
                          </div>
                          <div className="py-1.5 max-h-64 overflow-y-auto">
                            {(attr.values || attr.options || []).map(val => {
                              const label = typeof val === 'string' ? val : val?.label || val?.value || '';
                              if (!label) return null;
                              const isChecked = selectedVals.includes(label);
                              const attrKey = attr.key || String(attr.name || '').trim().toLowerCase();
                              const attrCount = dynamicFilters.attributeCounts?.[attrKey]?.[label];
                              return (
                                <button
                                  key={label}
                                  type="button"
                                  onClick={() => {
                                    setSelectedVariantFilters(prev => {
                                      const current = prev[attr.name] || [];
                                      const next = isChecked ? current.filter(v => v !== label) : [...current, label];
                                      return { ...prev, [attr.name]: next };
                                    });
                                  }}
                                  className="w-full px-4 py-2.5 flex items-center gap-3 text-left text-[13.5px] text-[#111827] hover:bg-[#F9FAFB] cursor-pointer"
                                >
                                  <span
                                    className={`w-4 h-4 rounded-[4px] border flex items-center justify-center flex-shrink-0 ${
                                      isChecked
                                        ? 'bg-[#111827] border-[#111827] text-white'
                                        : 'border-[#D1D5DB] bg-white'
                                    }`}
                                  >
                                    {isChecked && <Check className="w-3 h-3 stroke-[2.5]" />}
                                  </span>
                                  <span className="truncate">
                                    {label}{attrCount != null ? ` (${attrCount})` : ''}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* In-Stock Toggle */}
                <button
                  type="button"
                  onClick={() => updateFilters({ inStock: inStockParam ? 'false' : 'true' })}
                  className={`inline-flex items-center gap-1.5 text-[13.5px] font-medium cursor-pointer transition-colors py-1.5 ${
                    inStockParam ? 'text-[#111827] underline underline-offset-4' : 'text-[#111827]'
                  }`}
                >
                  <span>In Stock</span>
                </button>

                {activeFiltersCount > 0 && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="text-[13.5px] font-medium text-[#111827] underline underline-offset-2 hover:opacity-75 cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              {/* Right: Count + Sort by */}
              <div className="flex items-center gap-3 ml-auto">
                <span className="text-[13.5px] text-[#6B7280]">
                  {totalProducts || products.length} {(totalProducts || products.length) === 1 ? 'product' : 'products'}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[13.5px] text-[#6B7280] hidden sm:inline">Sort by:</span>
                  <select
                    value={sortParam}
                    onChange={e => updateFilters({ sort: e.target.value })}
                    className="px-3 py-1.5 bg-white border border-[#D1D5DB] rounded-lg text-[13.5px] font-medium text-[#111827] focus:outline-none focus:border-[#111827] cursor-pointer"
                  >
                    <option value="featured">Relevance</option>
                    <option value="price-low">Price: Low to High</option>
                    <option value="price-high">Price: High to Low</option>
                    <option value="rating">Customer Rating</option>
                  </select>
                </div>
              </div>
            </div>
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
                  className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4 lg:gap-4"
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
