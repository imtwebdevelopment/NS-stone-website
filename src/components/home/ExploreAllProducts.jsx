import React, { useState, useMemo } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import ProductCard from '../products/ProductCard';
import ProductCardSkeleton from '../products/ProductCardSkeleton';
import { limitExploreProducts } from '../../utils/exploreProductSelection';

export default function ExploreAllProducts({ products = [], categories = [], loading = false }) {
  // selectedCategory stores the selected category slug or 'All'
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');

  // Normalize products prop to always guarantee an array
  const safeProducts = useMemo(() => {
    if (Array.isArray(products)) return products;
    if (products && Array.isArray(products.products)) return products.products;
    return [];
  }, [products]);

  // Categories list for tabs with both slug and display name
  const tabCategories = useMemo(() => {
    const catsList = Array.isArray(categories) ? categories : [];
    return [
      { name: 'All Products', slug: 'All' },
      ...catsList.map(c => ({
        name: c.name,
        slug: c.slug || c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
        id: c._id || c.id
      }))
    ];
  }, [categories]);

  // Find active category object for display
  const activeCategoryObj = useMemo(() => {
    return tabCategories.find(c => c.slug === selectedCategory) || { name: 'All Products', slug: 'All' };
  }, [tabCategories, selectedCategory]);

  // Helper to check if a product matches a category
  const matchesCategory = (product, catSlug) => {
    if (catSlug === 'All') return true;

    const targetCat = tabCategories.find(c => c.slug === catSlug);
    const targetSlug = catSlug.toLowerCase();
    const targetName = targetCat ? targetCat.name.toLowerCase() : '';
    const targetId = targetCat && targetCat.id ? targetCat.id.toString() : '';

    const pCat = (product.category || '').toLowerCase();
    const pCatName = (product.categoryName || '').toLowerCase();
    const pCatRef = product.categoryRef ? (product.categoryRef._id || product.categoryRef).toString() : '';

    return (
      pCat === targetSlug ||
      pCat === targetName ||
      pCatName === targetName ||
      pCatName === targetSlug ||
      (targetId && pCatRef === targetId) ||
      pCat.replace(/-/g, ' ') === targetName ||
      targetSlug.replace(/-/g, ' ') === pCat
    );
  };

  // Filtered and sorted products
  const filteredProducts = useMemo(() => {
    let result = [...safeProducts];

    // Category filter
    if (selectedCategory !== 'All') {
      result = result.filter(p => matchesCategory(p, selectedCategory));
    }

    // Search query filter
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        p => (p.name && p.name.toLowerCase().includes(q)) ||
             (p.brand && p.brand.toLowerCase().includes(q)) ||
             (p.category && p.category.toLowerCase().includes(q)) ||
             (p.categoryName && p.categoryName.toLowerCase().includes(q)) ||
             (p.sku && p.sku.toLowerCase().includes(q))
      );
    }

    // Sort order
    if (sortBy === 'price-low') {
      result.sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (sortBy === 'price-high') {
      result.sort((a, b) => (b.price || 0) - (a.price || 0));
    } else if (sortBy === 'rating') {
      result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (sortBy === 'name') {
      result.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }

    return limitExploreProducts(result, tabCategories.slice(1), selectedCategory, matchesCategory);
  }, [safeProducts, selectedCategory, searchQuery, sortBy, tabCategories]);

  return (
    <section id="all-products-section" className="py-8 sm:py-14 bg-white">
      <div className="site-container">
        <div className="mb-5 sm:mb-6">
          <h2 className="font-headline font-bold text-xl sm:text-2xl lg:text-[26px] text-[#111827] tracking-tight">
            New Products
          </h2>
        </div>

        {/* Responsive Product Grid: 5 per row on desktop matching reference */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(idx => (
              <ProductCardSkeleton key={idx} />
            ))}
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
            {filteredProducts.map(product => (
              <ProductCard key={product.id || product._id || product.sku} product={product} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-neutral-200 p-8 sm:p-12 text-center my-4">
            <p className="font-['Manrope'] font-bold text-base text-neutral-800">No products found</p>
            <p className="font-['Inter'] text-xs text-neutral-500 mt-1">
              Try adjusting your search query or switching to another category.
            </p>
            <button
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 bg-black text-[#ffdf9c] text-xs font-bold rounded-xl hover:bg-neutral-900 transition-colors cursor-pointer"
            >
              Show All Products
            </button>
          </div>
        )}

      </div>
    </section>
  );
}
