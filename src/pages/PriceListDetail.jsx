import React, { useState, useEffect, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronRight, MapPin, Calendar, RefreshCw, ArrowLeft } from 'lucide-react';
import { fetchPriceListBySlug } from '../services/api';

export default function PriceListDetail() {
  const { slug } = useParams();
  const [priceList, setPriceList] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPriceList = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchPriceListBySlug(slug);
      setPriceList(data);
    } catch (err) {
      setError(err.message || 'Unable to load this price list.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadPriceList();
  }, [loadPriceList]);

  const formattedDate = priceList?.lastUpdated
    ? new Date(priceList.lastUpdated).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      })
    : 'Recently updated';

  return (
    <div className="bg-white min-h-screen py-8 sm:py-12 font-body">
      <div className="site-container">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-[#777777] mb-5 select-none flex-wrap print:hidden">
          <Link to="/" className="hover:text-[#2F941B] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-4 h-4 text-[#CCCCCC]" />
          <Link to="/pages/price-lists" className="hover:text-[#2F941B] transition-colors">
            Price Lists
          </Link>
          <ChevronRight className="w-4 h-4 text-[#CCCCCC]" />
          <span className="text-[#222222] font-bold truncate max-w-[260px] sm:max-w-none">
            {priceList?.title || slug}
          </span>
        </nav>

        {/* Loading Skeleton */}
        {loading && (
          <div className="space-y-4">
            <div className="h-8 w-2/3 rounded skeleton-shimmer" />
            <div className="h-4 w-1/2 rounded skeleton-shimmer" />
            <div className="border border-[#E5E5E5] rounded-[10px] p-4 space-y-3 mt-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-6 w-full rounded skeleton-shimmer" />
              ))}
            </div>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="border border-[#E5E5E5] rounded-[10px] p-8 text-center bg-[#F7F7F7]">
            <p className="text-[#D9304F] font-semibold text-sm mb-4">{error}</p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={loadPriceList}
                className="btn-primary px-4 py-2 inline-flex items-center gap-2 text-sm cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retry</span>
              </button>
              <Link
                to="/pages/price-lists"
                className="btn-secondary px-4 py-2 inline-flex items-center gap-2 text-sm"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>All Price Lists</span>
              </Link>
            </div>
          </div>
        )}

        {/* Price List Content */}
        {!loading && !error && priceList && (
          <div>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E5E5E5] pb-6 mb-6">
              <div>
                <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#222222]">
                  {priceList.title}
                </h1>
                {priceList.description && (
                  <p className="text-sm sm:text-base text-[#666666] mt-2 max-w-2xl">
                    {priceList.description}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-4 mt-3 text-xs sm:text-sm text-[#777777]">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#2F941B]" />
                    <span>{priceList.location || 'Bangalore, India'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#2F941B]" />
                    <span>Last Updated: {formattedDate}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Price Table */}
            {Array.isArray(priceList.items) && priceList.items.length > 0 ? (
              <div className="overflow-x-auto border border-[#E5E5E5] rounded-[10px]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FFD000] text-[#222222]">
                      <th className="py-3 px-4 text-xs sm:text-sm font-bold uppercase tracking-wider border-b border-[#E5E5E5]">
                        Product
                      </th>
                      <th className="py-3 px-4 text-xs sm:text-sm font-bold uppercase tracking-wider border-b border-[#E5E5E5] whitespace-nowrap">
                        Price
                      </th>
                      <th className="py-3 px-4 text-xs sm:text-sm font-bold uppercase tracking-wider border-b border-[#E5E5E5] whitespace-nowrap">
                        Bulk Prices
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E5E5] text-sm">
                    {priceList.items.map((item, idx) => {
                      const productTarget =
                        item.productSlug ||
                        item.productRef?.slug ||
                        item.productRef?._id ||
                        (typeof item.productRef === 'string' && item.productRef.trim() ? item.productRef : null);

                      return (
                        <tr key={idx} className="hover:bg-[#F7F7F7] transition-colors">
                          <td className="py-3 px-4 font-medium text-[#222222]">
                            {productTarget ? (
                              <Link
                                to={`/product/${encodeURIComponent(productTarget)}`}
                                className="text-[#222222] hover:text-[#2F941B] hover:underline transition-colors cursor-pointer"
                              >
                                {item.productName}
                              </Link>
                            ) : (
                              <span>{item.productName}</span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-bold text-[#222222] whitespace-nowrap">
                            {item.price != null ? `₹${Number(item.price).toLocaleString('en-IN')}` : '—'}
                          </td>
                          <td className="py-3 px-4 text-[#666666] whitespace-nowrap">
                            {item.bulkPrice && String(item.bulkPrice).trim() !== '' ? item.bulkPrice : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="border border-[#E5E5E5] rounded-[10px] p-8 text-center bg-[#F7F7F7]">
                <p className="text-[#666666] text-sm">No products listed in this price list yet.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
