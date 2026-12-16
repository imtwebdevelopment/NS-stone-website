import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  CreditCard,
  Headphones,
  ChevronRight
} from 'lucide-react';
import { fetchCategories, fetchProducts, fetchFeaturedProducts } from '../services/api';
import CategoryCard from '../components/home/CategoryCard';
import CategorySkeletonCard from '../components/home/CategorySkeletonCard';
import ProductCard from '../components/products/ProductCard';
import ProductCardSkeleton from '../components/products/ProductCardSkeleton';
import ExploreAllProducts from '../components/home/ExploreAllProducts';
import PromotionalBanner from '../components/home/PromotionalBanner';
import CustomerReviews from '../components/home/CustomerReviews';
import ScrollReveal from '../components/common/ScrollReveal';
import StaggerContainer from '../components/common/StaggerContainer';
import heroImage from '../assets/hero.png';

export default function Home() {
  const [categories, setCategories] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bestSellersLoading, setBestSellersLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  const loadData = async () => {
    setLoadError('');
    try {
      const [catsRes, prodsRes, featuredRes] = await Promise.allSettled([
        fetchCategories(),
        fetchProducts({ limit: 50, fields: 'card' }),
        fetchFeaturedProducts()
      ]);

      const errors = [];

      if (catsRes.status === 'fulfilled') {
        const cats = catsRes.value;
        setCategories(Array.isArray(cats) ? cats : (cats?.categories || []));
      } else {
        errors.push(catsRes.reason?.message || 'Failed to load categories');
      }

      if (prodsRes.status === 'fulfilled') {
        const prodsData = prodsRes.value;
        const productList = Array.isArray(prodsData)
          ? prodsData
          : (prodsData?.products || []);
        setAllProducts(productList);
      } else {
        errors.push(prodsRes.reason?.message || 'Failed to load products');
      }

      if (featuredRes.status === 'fulfilled') {
        const featured = featuredRes.value;
        const rawFeaturedList = Array.isArray(featured)
          ? featured
          : (featured?.products || []);
        const bestSellerList = rawFeaturedList.filter(p => p.isBestSeller === true);
        if (bestSellerList.length > 0) {
          setFeaturedProducts(bestSellerList);
          setBestSellersLoading(true);
          setTimeout(() => {
            setBestSellersLoading(false);
          }, 300);
        } else {
          setFeaturedProducts([]);
          setBestSellersLoading(false);
        }
      } else {
        setFeaturedProducts([]);
        setBestSellersLoading(false);
      }

      if (errors.length > 0 && catsRes.status === 'rejected' && prodsRes.status === 'rejected') {
        setLoadError(errors[0]);
      }
    } catch (err) {
      setLoadError(err.message || 'Store data is currently unavailable.');
      console.error('Error loading home data:', err);
      setBestSellersLoading(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="bg-white min-h-screen overflow-x-hidden">

      {/* =========================================================================
          SECTION 1: HERO PROMOTIONAL BANNER SECTION
          Mobile-first responsive architecture:
          - Mobile: Stacked content with dedicated product image card or dark gradient container
          - Tablet/Desktop: Wide cinematic landscape with crisp text overlay
          ========================================================================= */}
      <section className="site-container pt-3 sm:pt-6 pb-4 sm:pb-6">
        <ScrollReveal direction="fade" duration={700}>
          <div className="relative w-full rounded-2xl sm:rounded-3xl overflow-hidden shadow-md sm:shadow-[0_8px_30px_rgba(0,0,0,0.12)] border border-neutral-800 bg-[#0d0f12]">

            {/* Desktop / Tablet Background Image */}
            <div
              className="hidden md:block absolute inset-0 bg-cover bg-no-repeat bg-right"
              style={{
                backgroundImage: `url(${heroImage})`
              }}
            />

            {/* Mobile Hero Content Layout (< 768px): HomeRun-style compact landscape banner */}
            <div
              className="md:hidden relative w-full aspect-[2.25/1] min-h-[155px] max-h-[190px] flex items-center overflow-hidden bg-cover bg-[position:85%_center] bg-no-repeat rounded-2xl"
              style={{
                backgroundImage: `url(${heroImage})`
              }}
            >
              {/* Compact Left Text & CTA Section */}
              <div className="relative z-10 w-[68%] p-3.5 xs:p-4 flex flex-col justify-center space-y-2">
                <span className="inline-flex items-center self-start gap-1 bg-[#FFD000] text-[#222222] px-2.5 py-0.5 rounded-full font-body text-[9px] font-bold tracking-wider uppercase shadow-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2F941B]" />
                  PREMIUM STONE CARE PRODUCTS
                </span>

                <h1 className="font-headline font-bold text-[14px] xs:text-[15px] text-[#171717] tracking-tight leading-tight">
                  Premium Stone Care &amp; Surface Solutions
                </h1>

                <p className="hidden md:block font-body text-[10px] xs:text-[11px] text-[#222222] font-medium leading-snug">
                  Explore premium marble and granite polishing materials, adhesives, sealers, cleaners and professional tools from trusted brands.
                </p>

                <div className="flex items-center gap-1.5 pt-0.5">
                  <a
                    href="#all-products-section"
                    className="bg-[#328F1B] hover:bg-[#287515] text-white font-body font-semibold text-[10px] px-2.5 py-1.5 rounded-md inline-flex items-center justify-center gap-1 shadow-sm active:scale-98 whitespace-nowrap"
                  >
                    <span>Shop All Products</span>
                    <ArrowRight className="w-3 h-3" />
                  </a>

                  <a
                    href="#shop-by-category-section"
                    className="bg-[#FFD500] hover:bg-[#F2C400] text-[#222222] font-body font-semibold text-[10px] px-2 py-1.5 rounded-md shadow-sm transition-colors whitespace-nowrap"
                  >
                    Explore Categories
                  </a>
                </div>
              </div>
            </div>

            {/* Tablet & Desktop Content Overlay (>= 768px) */}
            <div className="hidden md:flex relative z-10 w-full p-8 lg:p-14 min-h-[440px] lg:min-h-[500px] items-center">
              <div className="max-w-lg lg:max-w-[540px] flex flex-col justify-center space-y-4 lg:space-y-5">

                {/* Badge */}
                <ScrollReveal direction="up" delay={100} duration={600} distance={15}>
                  <span className="inline-flex items-center gap-1.5 bg-[#FFD000] text-[#222222] px-3.5 py-1 rounded-full font-body text-[11px] font-bold tracking-wider uppercase shadow-xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#2F941B]" />
                    PREMIUM STONE CARE PRODUCTS
                  </span>
                </ScrollReveal>

                {/* Heading */}
                <ScrollReveal direction="up" delay={200} duration={600} distance={20}>
                  <h1 className="font-headline font-bold text-3xl lg:text-[42px] text-[#171717] tracking-tight leading-[1.14]">
                    Premium Stone Care &amp; Surface Solutions
                  </h1>
                </ScrollReveal>

                {/* Description */}
                <ScrollReveal direction="up" delay={300} duration={600} distance={20}>
                  <p className="font-body text-sm sm:text-base leading-[1.7] max-w-lg">
                    <span className="inline bg-[#FFD500] text-[#222222] font-medium px-2.5 py-1 rounded-sm box-decoration-clone">
                      Explore premium marble and granite polishing materials, adhesives, sealers, cleaners and professional tools from trusted brands.
                    </span>
                  </p>
                </ScrollReveal>

                {/* CTA Buttons */}
                <ScrollReveal direction="up" delay={400} duration={600} distance={20}>
                  <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-1 sm:pt-2">
                    <a
                      href="#all-products-section"
                      className="bg-[#328F1B] hover:bg-[#287515] text-white font-body font-semibold text-sm px-6 py-3 rounded-lg inline-flex items-center gap-2 shadow-sm hover:shadow-md transition-all active:scale-[0.98]"
                    >
                      <span>Shop All Products</span>
                      <ArrowRight className="w-4 h-4" />
                    </a>

                    <a
                      href="#shop-by-category-section"
                      className="bg-[#FFD500] hover:bg-[#F2C400] text-[#222222] font-body font-semibold text-sm px-5 py-3 rounded-lg shadow-sm hover:shadow-md transition-all active:scale-[0.98]"
                    >
                      Explore Categories
                    </a>
                  </div>
                </ScrollReveal>

              </div>
            </div>

          </div>
        </ScrollReveal>
      </section>



      {loadError && (
        <div className="site-container py-3">
          <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            Store data could not be loaded: {loadError}
          </p>
        </div>
      )}

      {/* =========================================================================
          SECTION 2: SHOP BY CATEGORY
          ========================================================================= */}
      <section id="shop-by-category-section" className="pt-6 sm:pt-10 pb-8 sm:pb-12">
        <div className="site-container px-3 sm:px-0">
          {/* Category Grid: 4-col mobile, 3-col tablet & desktop (2 rows) */}
          <div className="max-w-[900px] mx-auto">
            {loading ? (
              <div className="grid grid-cols-4 sm:grid-cols-3 gap-x-2 gap-y-3.5 sm:gap-5 items-start">
                {[0, 1, 2, 3, 4, 5].map(idx => (
                  <CategorySkeletonCard key={idx} keyIndex={idx} />
                ))}
              </div>
            ) : (
              <StaggerContainer
                staggerDelay={50}
                className="grid grid-cols-4 sm:grid-cols-3 gap-x-2 gap-y-3.5 sm:gap-5 items-start"
              >
                {categories.slice(0, 6).map(cat => (
                  <CategoryCard key={cat.id || cat.slug || cat._id} category={cat} />
                ))}
              </StaggerContainer>
            )}
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 3: CUSTOMER BEST SELLERS
          Render ONLY when Best Seller products are confirmed to exist.
          Never display initial skeleton cards, section heading, or container
          when 0 eligible products exist.
          ========================================================================= */}
      {featuredProducts.length > 0 && (
        <section className="py-8 sm:py-16 bg-[#ffffff] border-y border-[#e2e3e1]">
          <div className="site-container">
            <ScrollReveal direction="up" duration={600} distance={20}>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 sm:mb-8 gap-2 sm:gap-3">
                <div>
                  <span className="font-['Inter'] text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-amber-700 block mb-1">
                    Highest Rated &amp; Frequently Bought
                  </span>
                  <h2 className="font-['Manrope'] font-bold text-xl sm:text-3xl lg:text-4xl text-black tracking-tight">
                    Customer Best Sellers
                  </h2>
                  <p className="font-['Inter'] text-xs sm:text-sm text-neutral-600 mt-1 max-w-xl">
                    Popular products customers choose for stone care, polishing and installation.
                  </p>
                </div>
                <Link
                  to="/products"
                  className="text-xs font-semibold text-black hover:text-amber-700 inline-flex items-center gap-1 uppercase tracking-wider font-['Inter'] transition-colors group self-start sm:self-auto"
                >
                  <span>View All Products</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </ScrollReveal>

            {/* Product Cards Grid: Show skeletons only for confirmed products while data/images finalize, otherwise render actual cards */}
            {bestSellersLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
                {featuredProducts.slice(0, 8).map((_, idx) => (
                  <ProductCardSkeleton key={idx} />
                ))}
              </div>
            ) : (
              <StaggerContainer
                staggerDelay={70}
                className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5"
              >
                {featuredProducts.slice(0, 8).map(product => (
                  <ProductCard key={product.id || product._id} product={product} />
                ))}
              </StaggerContainer>
            )}

            <ScrollReveal direction="up" delay={200} duration={600} distance={15}>
              <div className="mt-8 sm:mt-10 text-center">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-2 bg-[#328F1B] hover:bg-[#287515] text-white font-body font-semibold text-sm px-6 py-3 rounded-lg shadow-sm hover:shadow-md transition-all active:scale-[0.99]"
                >
                  <span>Explore Complete Catalog</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </section>
      )}

      {/* =========================================================================
          SECTION 5: EXPLORE ALL PRODUCTS (ON HOMEPAGE)
          ========================================================================= */}
      <ExploreAllProducts products={allProducts} categories={categories} loading={loading} />

      {/* =========================================================================
          SECTION 6: NEW PROMOTIONAL BANNER (BEFORE CUSTOMER REVIEWS)
          ========================================================================= */}
      <PromotionalBanner />

      {/* =========================================================================
          SECTION 7: CUSTOMER REVIEWS & RATINGS (BEFORE FOOTER)
          ========================================================================= */}
      <CustomerReviews />

      {/* Floating Back to Top Button */}

    </div>
  );
}
