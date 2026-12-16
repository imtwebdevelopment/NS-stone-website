import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, FileText, RefreshCw } from 'lucide-react';
import { fetchPriceLists } from '../services/api';

export default function PriceLists() {
  const [priceLists, setPriceLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPriceLists = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchPriceLists();
      setPriceLists(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to load price lists.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPriceLists();
  }, [loadPriceLists]);

  // Group price lists by categoryGroup
  const grouped = priceLists.reduce((acc, item) => {
    const group = item.categoryGroup || 'Other Materials';
    if (!acc[group]) acc[group] = [];
    acc[group].push(item);
    return acc;
  }, {});

  const groupNames = Object.keys(grouped);

  return (
    <div className="bg-white min-h-screen py-8 sm:py-12 font-body">
      <div className="site-container">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-[#777777] mb-5 select-none">
          <Link to="/" className="hover:text-[#2F941B] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-4 h-4 text-[#CCCCCC]" />
          <span className="text-[#222222] font-bold">Price Lists</span>
        </nav>

        {/* Page Header */}
        <div className="border-b border-[#E5E5E5] pb-5 mb-8">
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#222222]">
            Construction Material Price Lists
          </h1>
          <p className="text-sm sm:text-base text-[#666666] mt-2 max-w-2xl">
            Browse up-to-date retail and bulk pricing for marble &amp; granite polishing materials, tile adhesives, epoxy grouts, and stone care solutions.
          </p>
        </div>

        {/* Loading Skeleton */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="border border-[#E5E5E5] rounded-[10px] p-5 space-y-3">
                <div className="h-5 w-1/2 rounded skeleton-shimmer" />
                <div className="h-4 w-3/4 rounded skeleton-shimmer" />
                <div className="h-4 w-2/3 rounded skeleton-shimmer" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="border border-[#E5E5E5] rounded-[10px] p-8 text-center bg-[#F7F7F7]">
            <p className="text-[#D9304F] font-semibold text-sm mb-3">{error}</p>
            <button
              onClick={loadPriceLists}
              className="btn-primary px-4 py-2 inline-flex items-center gap-2 text-sm cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && groupNames.length === 0 && (
          <div className="border border-[#E5E5E5] rounded-[10px] p-10 text-center bg-[#F7F7F7]">
            <FileText className="w-10 h-10 text-[#999999] mx-auto mb-3" />
            <p className="text-[#222222] font-semibold text-base">No price lists available yet</p>
            <p className="text-[#666666] text-sm mt-1">
              Check back soon for updated construction &amp; stone care material price lists.
            </p>
          </div>
        )}

        {/* 3-Column Responsive Grid */}
        {!loading && !error && groupNames.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {groupNames.map(groupName => (
              <div
                key={groupName}
                className="bg-white border border-[#E5E5E5] rounded-[10px] p-5 sm:p-6 hover:border-[#CCCCCC] transition-colors"
              >
                <h2 className="font-headline text-lg font-bold text-[#222222] pb-3 mb-3 border-b border-[#E5E5E5]">
                  {groupName}
                </h2>
                <ul className="space-y-2.5">
                  {grouped[groupName].map(list => (
                    <li key={list._id || list.slug}>
                      <Link
                        to={`/pages/price-list/${encodeURIComponent(list.slug)}`}
                        className="group flex items-center gap-2 text-[15px] text-[#666666] hover:text-[#2F941B] transition-colors"
                      >
                        <ChevronRight className="w-4 h-4 text-[#999999] group-hover:text-[#2F941B] flex-shrink-0 transition-colors" />
                        <span>{list.title}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
