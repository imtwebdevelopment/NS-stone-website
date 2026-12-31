import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { NavLink, Link, useSearchParams, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Search, ChevronRight, ChevronDown, ArrowLeft, Package } from 'lucide-react';
import { fetchCategories, fetchProducts, fetchCategoryFilters } from '../../services/api';

export default function Navbar() {
  const [categories, setCategories] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [openCategoryId, setOpenCategoryId] = useState(null);
  const [dropdownPos, setDropdownPos] = useState({ top: 130, left: 16 });
  const [brandCache, setBrandCache] = useState({});
  const [categoryBrands, setCategoryBrands] = useState([]);
  const [brandsLoading, setBrandsLoading] = useState(false);
  const [brandsError, setBrandsError] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerSearch, setDrawerSearch] = useState('');
  const [selectedDrawerCategory, setSelectedDrawerCategory] = useState(null);
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const navRef = useRef(null);

  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = e => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const currentCategoryParam = searchParams.get('category') || '';
  const isProductsPage = location.pathname === '/products';
  const isHomePage = location.pathname === '/';

  useEffect(() => {
    Promise.allSettled([
      fetchCategories(),
      fetchProducts({ limit: 500, fields: 'summary' })
    ]).then(([catsRes, prodsRes]) => {
      if (catsRes.status === 'fulfilled') {
        const catsData = catsRes.value;
        if (Array.isArray(catsData) && catsData.length > 0) {
          setCategories(catsData.filter(c => c.isActive !== false));
        }
      } else {
        console.warn('Navbar categories load note:', catsRes.reason);
      }

      if (prodsRes.status === 'fulfilled') {
        const prodsData = prodsRes.value;
        const prodsList = Array.isArray(prodsData)
          ? prodsData
          : (prodsData?.products || []);
        setAllProducts(prodsList.filter(p => p.isActive !== false));
      } else {
        console.warn('Navbar products load note:', prodsRes.reason);
      }
    });
  }, []);

  // Close dropdown on route change
  useEffect(() => {
    setOpenCategoryId(null);
  }, [location.pathname, location.search]);

  // Close dropdown on Escape key or outside click
  useEffect(() => {
    const handleKeyDown = e => {
      if (e.key === 'Escape') setOpenCategoryId(null);
    };
    const handleClickOutside = e => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenCategoryId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const getCategoryProducts = cat => {
    if (!cat) return [];
    const catSlug = (cat.slug || '').toLowerCase().trim();
    const catName = (cat.name || '').toLowerCase().trim();
    const catId = String(cat._id || cat.id || '');

    return allProducts.filter(p => {
      const pCat = (p.category || '').toLowerCase().trim();
      const pCatName = (p.categoryName || '').toLowerCase().trim();
      const pCatRef = String(p.categoryRef?._id || p.categoryRef || '');
      return (
        (catSlug && pCat === catSlug) ||
        (catName && (pCat === catName || pCatName === catName)) ||
        (catId && pCatRef === catId)
      );
    });
  };

  // Prefetch brands for all brand-dropdown categories in parallel on mount
  useEffect(() => {
    if (!categories || categories.length === 0) return;
    let cancelled = false;

    const brandCategories = categories.filter(c => {
      const n = (c.name || '').toLowerCase().trim();
      return n !== 'floor covering materials' && n !== 'other items';
    });

    Promise.allSettled(
      brandCategories.map(async cat => {
        const slug = cat.slug || cat.name;
        if (!slug) return null;
        const data = await fetchCategoryFilters(slug);
        return { slug, brands: Array.isArray(data?.brands) ? data.brands : [] };
      })
    ).then(results => {
      if (cancelled) return;
      const nextCache = {};
      results.forEach(res => {
        if (res.status === 'fulfilled' && res.value) {
          nextCache[res.value.slug] = res.value.brands;
        }
      });
      setBrandCache(prev => ({ ...prev, ...nextCache }));
    });

    return () => {
      cancelled = true;
    };
  }, [categories]);

  useEffect(() => {
    if (!openCategoryId) {
      setCategoryBrands([]);
      setBrandsError('');
      setBrandsLoading(false);
      return;
    }
    const activeCat = categories.find(c => String(c._id || c.id || c.slug) === String(openCategoryId));
    const slug = activeCat?.slug || activeCat?.name;
    if (!slug) return;

    // Serve immediately from cache if available
    if (Object.prototype.hasOwnProperty.call(brandCache, slug)) {
      setCategoryBrands(brandCache[slug]);
      setBrandsError('');
      setBrandsLoading(false);
      return;
    }

    let cancelled = false;
    setBrandsLoading(true);
    setBrandsError('');
    setCategoryBrands([]);

    fetchCategoryFilters(slug)
      .then(data => {
        if (!cancelled) {
          const list = Array.isArray(data?.brands) ? data.brands : [];
          setCategoryBrands(list);
          setBrandCache(prev => ({ ...prev, [slug]: list }));
        }
      })
      .catch(() => {
        if (!cancelled) setBrandsError('Failed to load brands');
      })
      .finally(() => {
        if (!cancelled) setBrandsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [openCategoryId, categories, brandCache]);

  // Helper to determine if a category is currently active
  const isCategoryActive = (cat) => {
    if (!isProductsPage) return false;
    if (!currentCategoryParam) return false;
    const cleanParam = currentCategoryParam.toLowerCase().trim();
    const catSlug = (cat.slug || '').toLowerCase().trim();
    const catName = (cat.name || '').toLowerCase().trim();
    const catId = (cat._id || cat.id || '').toString();

    return (
      cleanParam === catSlug ||
      cleanParam === catName ||
      cleanParam === catId ||
      cleanParam.replace(/-/g, ' ') === catName ||
      catSlug.replace(/-/g, ' ') === cleanParam
    );
  };

  const isAllProductsActive = isProductsPage && (!currentCategoryParam || currentCategoryParam === 'All' || currentCategoryParam === 'All Products' || currentCategoryParam === 'All Categories');

  // Back arrow: go one step back in browser history instead of jumping straight to
  // home. If the user landed on this page directly (no earlier in-app entry), fall
  // back to the home page.
  const handleGoBack = () => {
    const historyIdx = typeof window !== 'undefined' ? window.history.state?.idx : 0;
    if (location.key !== 'default' && (historyIdx ?? 0) > 0) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  return (
    <>
      {/* Mobile & Tablet Quick Category Strip (< 1024px) */}
      <div className="lg:hidden bg-white border-b border-[#E5E7EB] text-[#111827] text-[13px] font-semibold font-body select-none">
        <div className="site-container">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-2.5">
            {!isHomePage && (
              <button
                type="button"
                onClick={handleGoBack}
                aria-label="Go back"
                title="Go back"
                className="w-8 h-8 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] border border-[#E5E7EB] text-[#111827] flex items-center justify-center flex-shrink-0 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSelectedDrawerCategory(null);
                setDrawerSearch('');
                setDrawerOpen(true);
              }}
              className="px-2.5 py-1.5 text-[#111827] font-semibold flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 cursor-pointer"
            >
              <Menu className="w-4 h-4 text-[#222222]" />
              <span>All Categories</span>
            </button>

            {categories.map(cat => {
              const catKey = String(cat._id || cat.slug || cat.name);
              const targetSlug = cat.slug || encodeURIComponent(cat.name);
              const active = isCategoryActive(cat);
              return (
                <Link
                  key={catKey}
                  to={`/products?category=${targetSlug}`}
                  className={`px-3 py-1.5 rounded-full border whitespace-nowrap flex-shrink-0 ${
                    active
                      ? 'bg-[#111827] text-white border-[#111827] font-semibold'
                      : 'bg-white text-[#111827] border-[#E5E7EB]'
                  }`}
                >
                  {cat.name}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Desktop Category Bar (>= 1024px) */}
      <nav
        ref={navRef}
        className="hidden lg:block relative bg-white border-b border-[#E5E7EB] text-[#111827] text-[13px] xl:text-[14px] font-semibold font-body select-none"
      >
        <div className="site-container">
          <div className="flex items-center w-full min-w-0">
            <div
              onScroll={() => { if (openCategoryId) setOpenCategoryId(null); }}
              className="flex flex-nowrap items-center justify-start gap-1.5 xl:gap-2 overflow-x-auto no-scrollbar py-2.5 w-full min-w-0"
            >
              {/* Back Button (shown on subpages) */}
              {!isHomePage && (
                <button
                  type="button"
                  onClick={handleGoBack}
                  aria-label="Go back"
                  title="Go back"
                  className="w-8 h-8 mr-1 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] border border-[#E5E7EB] text-[#111827] flex items-center justify-center flex-shrink-0 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}

              {/* All Categories Hamburger Button */}
              <button
                type="button"
                onClick={() => {
                  setSelectedDrawerCategory(null);
                  setDrawerSearch('');
                  setDrawerOpen(true);
                }}
                className="px-2 py-3 xl:px-2.5 xl:py-3.5 text-[#111827] font-semibold flex items-center gap-2 whitespace-nowrap flex-shrink-0 cursor-pointer"
              >
                <Menu className="w-4 h-4 text-[#111827]" />
                <span>All Categories</span>
              </button>

            {/* Existing Horizontal Dynamic Categories */}
            {categories.map(cat => {
              const catKey = String(cat._id || cat.slug || cat.name);
              const active = isCategoryActive(cat);
              const targetSlug = cat.slug || encodeURIComponent(cat.name);
              const isOpen = openCategoryId === catKey;
              const catProducts = isOpen ? getCategoryProducts(cat).slice(0, 6) : [];

              return (
                <div key={catKey} className="relative flex-shrink-0">
                  <button
                    type="button"
                    onClick={e => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const dropdownWidth = 340;
                      const clampedLeft = Math.max(12, Math.min(rect.left, window.innerWidth - dropdownWidth - 12));
                      setDropdownPos({ top: rect.bottom + 4, left: clampedLeft });
                      setOpenCategoryId(prev => (prev === catKey ? null : catKey));
                    }}
                    className={`px-2 py-3 xl:px-2.5 xl:py-3.5 border-b-2 flex items-center gap-1 whitespace-nowrap cursor-pointer focus:outline-none ${active || isOpen
                      ? 'border-[#111827] text-[#111827] font-bold bg-white'
                      : 'border-transparent text-[#111827]'
                      }`}
                  >
                    <span>{cat.name}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 ${isOpen ? 'rotate-180 text-[#111827]' : 'text-[#555555]'}`}
                    />
                  </button>

                  {isOpen && (() => {
                    const normalizedCatName = (cat.name || '').toLowerCase().trim();
                    const isProductDropdownCategory =
                      normalizedCatName === 'floor covering materials' ||
                      normalizedCatName === 'other items';
                    const topProducts = catProducts.slice(0, 5);

                    return (
                      <div
                        style={{ top: `${dropdownPos.top}px`, left: `${dropdownPos.left}px` }}
                        className="fixed w-[340px] max-w-[calc(100vw-24px)] max-h-[400px] flex flex-col bg-white border border-[#E5E7EB] rounded-xl shadow-lg z-50 overflow-hidden"
                      >
                        {isProductDropdownCategory ? (
                          topProducts.length > 0 ? (
                            <div className="flex-1 overflow-y-auto divide-y divide-[#F1F5F9] py-1">
                              {topProducts.map(prod => {
                                const prodId = prod._id || prod.id || prod.slug;
                                return (
                                  <Link
                                    key={String(prodId)}
                                    to={`/products/${prodId}`}
                                    onClick={() => setOpenCategoryId(null)}
                                    className="group min-h-[48px] flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-[#F3F4F6]"
                                  >
                                    <span className="text-[13px] font-medium text-[#111827] leading-snug">
                                      {prod.name}
                                    </span>
                                    <ChevronRight className="w-3.5 h-3.5 text-[#4B5563] opacity-0 group-hover:opacity-100 shrink-0" />
                                  </Link>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="px-4 py-5 text-center text-[13px] text-[#777777]">
                              No products available
                            </div>
                          )
                        ) : brandsLoading ? (
                          <div className="px-4 py-5 text-center text-[13px] text-[#777777]">
                            Loading brands...
                          </div>
                        ) : brandsError ? (
                          <div className="px-4 py-5 text-center text-[13px] text-rose-600">
                            {brandsError}
                          </div>
                        ) : categoryBrands.length > 0 ? (
                          <div className="flex-1 overflow-y-auto divide-y divide-[#F1F5F9] py-1">
                            {categoryBrands.map(brandName => (
                              <Link
                                key={brandName}
                                to={`/products?category=${encodeURIComponent(targetSlug)}&brand=${encodeURIComponent(brandName)}`}
                                onClick={() => setOpenCategoryId(null)}
                                className="group min-h-[48px] flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-[#F3F4F6]"
                              >
                                <span className="text-[13px] font-medium text-[#111827] leading-snug">
                                  {brandName}
                                </span>
                                <ChevronRight className="w-3.5 h-3.5 text-[#4B5563] opacity-0 group-hover:opacity-100 shrink-0" />
                              </Link>
                            ))}
                          </div>
                        ) : (
                          <div className="px-4 py-5 text-center text-[13px] text-[#777777]">
                            No brands available
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              );
            })}

          </div>
        </div>

        {/* HomeRun-Style All Categories Left Drawer (Portaled to body above all headers) */}
        {drawerOpen && createPortal(
          <div className="fixed inset-0 z-[9999] flex h-[100dvh] w-screen">
            <div
              className="fixed inset-0 bg-black/50 transition-opacity"
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="All Categories"
              className="relative z-10 w-[92vw] sm:w-[440px] max-w-full h-[100dvh] bg-white shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 pt-5 pb-3 bg-white shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  {selectedDrawerCategory && (
                    <button
                      type="button"
                      onClick={() => setSelectedDrawerCategory(null)}
                      className="p-1.5 -ml-1.5 rounded-lg text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F4F6] cursor-pointer transition-colors"
                      aria-label="Back to All Categories"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                  )}
                  <h2 className="text-[20px] font-bold text-[#111827] tracking-tight truncate">
                    {selectedDrawerCategory ? selectedDrawerCategory.name : 'All Categories'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="p-1.5 rounded-lg text-[#111827] hover:bg-[#F3F4F6] cursor-pointer transition-colors"
                  aria-label="Close categories menu"
                >
                  <X className="w-5 h-5 stroke-[1.8]" />
                </button>
              </div>

              <div className="px-5 pt-1 pb-4 bg-white shrink-0">
                <div className="relative">
                  <Search className="w-[18px] h-[18px] text-[#111827] stroke-[1.8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={drawerSearch}
                    onChange={e => setDrawerSearch(e.target.value)}
                    placeholder="Search for products or categories"
                    className="w-full h-[46px] pl-10 pr-4 bg-white border border-[#E5E7EB] rounded-xl text-[14px] text-[#111827] placeholder-[#6B7280] focus:outline-none focus:border-[#9CA3AF]"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-[#F1F5F9]">
                {!selectedDrawerCategory ? (
                  (() => {
                    const q = drawerSearch.trim().toLowerCase();
                    const filtered = categories.filter(cat => {
                      if (!q) return true;
                      const nameMatch = (cat.name || '').toLowerCase().includes(q);
                      const subMatch = Array.isArray(cat.subcategories) &&
                        cat.subcategories.some(s => String(typeof s === 'string' ? s : s?.name || '').toLowerCase().includes(q));
                      return nameMatch || subMatch;
                    });
                    if (filtered.length === 0) {
                      return (
                        <div className="px-5 py-12 text-center text-[14px] text-[#6B7280]">
                          No categories found matching "{drawerSearch}".
                        </div>
                      );
                    }
                    return filtered.map(cat => {
                      const catKey = String(cat._id || cat.slug || cat.name);
                      const targetSlug = cat.slug || encodeURIComponent(cat.name);
                      const hasSubs = Array.isArray(cat.subcategories) && cat.subcategories.length > 0;
                      const active = isCategoryActive(cat);
                      return (
                        <button
                          key={catKey}
                          type="button"
                          onClick={() => {
                            if (hasSubs) {
                              setSelectedDrawerCategory(cat);
                              setDrawerSearch('');
                            } else {
                              setDrawerOpen(false);
                              navigate(`/products?category=${targetSlug}`);
                            }
                          }}
                          className={`w-full flex items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors cursor-pointer ${
                            active ? 'bg-[#F8FAFC]' : 'bg-white hover:bg-[#F9FAFB]'
                          } text-[#111827]`}
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <div className="w-14 h-14 rounded-xl bg-[#EAF3FA] border border-[#BFDBFE] p-1.5 flex items-center justify-center overflow-hidden shrink-0">
                              {cat.image ? (
                                <img src={cat.image} alt={cat.name} className="w-full h-full object-contain" />
                              ) : (
                                <Package className="w-6 h-6 text-[#60A5FA]" />
                              )}
                            </div>
                            <span className="text-[15px] font-medium text-[#111827] leading-snug">
                              {cat.name}
                            </span>
                          </div>
                          <ChevronRight className="w-[18px] h-[18px] text-[#4B5563] shrink-0" />
                        </button>
                      );
                    });
                  })()
                ) : (
                  (() => {
                    const targetSlug = selectedDrawerCategory.slug || encodeURIComponent(selectedDrawerCategory.name);
                    const q = drawerSearch.trim().toLowerCase();
                    const subs = (selectedDrawerCategory.subcategories || []).filter(s => {
                      const sName = String(typeof s === 'string' ? s : s?.name || '');
                      return !q || sName.toLowerCase().includes(q);
                    });
                    return (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setDrawerOpen(false);
                            navigate(`/products?category=${targetSlug}`);
                          }}
                          className="w-full flex items-center justify-between gap-3 px-5 py-3.5 text-left bg-[#F8FAFC] hover:bg-[#F1F5F9] text-[#111827] font-semibold text-[14px] cursor-pointer transition-colors"
                        >
                          <span>View all in {selectedDrawerCategory.name}</span>
                          <ChevronRight className="w-[18px] h-[18px] text-[#4B5563] shrink-0" />
                        </button>
                        {subs.length === 0 ? (
                          <div className="px-5 py-10 text-center text-[14px] text-[#6B7280]">
                            No subcategories found.
                          </div>
                        ) : (
                          subs.map((sub, idx) => {
                            const subName = typeof sub === 'string' ? sub : sub?.name || '';
                            const subImage = typeof sub === 'object' ? sub?.image : '';
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => {
                                  setDrawerOpen(false);
                                  navigate(`/products?category=${targetSlug}&subcategory=${encodeURIComponent(subName)}`);
                                }}
                                className="w-full flex items-center justify-between gap-4 px-5 py-3.5 text-left bg-white hover:bg-[#F9FAFB] text-[#111827] transition-colors cursor-pointer"
                              >
                                <div className="flex items-center gap-4 min-w-0">
                                  <div className="w-12 h-12 rounded-xl bg-[#EAF3FA] border border-[#BFDBFE] p-1.5 flex items-center justify-center overflow-hidden shrink-0">
                                    {subImage ? (
                                      <img src={subImage} alt={subName} className="w-full h-full object-contain" />
                                    ) : (
                                      <Package className="w-5 h-5 text-[#60A5FA]" />
                                    )}
                                  </div>
                                  <span className="text-[15px] font-medium text-[#111827] leading-snug">
                                    {subName}
                                  </span>
                                </div>
                                <ChevronRight className="w-[18px] h-[18px] text-[#4B5563] shrink-0" />
                              </button>
                            );
                          })
                        )}
                      </>
                    );
                  })()
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
        </div>
      </nav>
    </>
  );
}
