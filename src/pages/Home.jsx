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
          ========================================================================= */}
      <section className="site-container pt-3 sm:pt-6 pb-4 sm:pb-6">
        <ScrollReveal direction="fade" duration={700}>
          <Link
            to="/products"
            className="block relative w-full rounded-2xl sm:rounded-3xl overflow-hidden shadow-md sm:shadow-[0_8px_30px_rgba(0,0,0,0.12)] border border-[#E5E7EB] bg-white"
            aria-label="Shop All Products"
          >
            <img
              src={heroImage}
              alt="NS Stone Chemicals Promotional Banner"
              className="w-full h-auto block object-cover"
            />
          </Link>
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
        <div className="site-container">
          {/* Category Grid: 2-col mobile, 3-col tablet, 4-col desktop */}
          <div className="w-full">
            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6 items-start">
                {[0, 1, 2, 3, 4, 5].map(idx => (
                  <CategorySkeletonCard key={idx} keyIndex={idx} />
                ))}
              </div>
            ) : (
              <StaggerContainer
                staggerDelay={50}
                className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6 items-start"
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
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
                {featuredProducts.slice(0, 10).map((_, idx) => (
                  <ProductCardSkeleton key={idx} />
                ))}
              </div>
            ) : (
              <StaggerContainer
                staggerDelay={70}
                className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4"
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
