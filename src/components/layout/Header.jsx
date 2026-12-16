import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  ShoppingBag,
  Heart,
  UserRound,
  UserCheck,
  Menu,
  MessageCircle,
  MapPin,
  ChevronDown,
  X,
  ArrowRight,
  Loader2,
  Package
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import { useLocationContext } from '../../context/LocationContext';
import { fetchProducts } from '../../services/api';
import { getProductPricing } from '../../utils/productPricing';
import businessConfig from '../../config/businessConfig';
import logoImg from '../../assets/logo.png';

export default function Header({ onOpenMobileMenu, onOpenAccountModal }) {
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get('search') || '');
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const navigate = useNavigate();
  const headerRef = useRef(null);
  const { cartCount, setIsCartOpen } = useCart();
  const { wishlistCount } = useWishlist();
  const { user, isAuthenticated } = useAuth();
  const { location, setIsLocationModalOpen } = useLocationContext();

  // Keep input in sync with URL ?search= parameter
  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    setSearchTerm(urlSearch);
  }, [searchParams]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close search dropdown on outside click or Escape
  useEffect(() => {
    const handleClickOutside = e => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    const handleKeyDown = e => {
      if (e.key === 'Escape') setShowSuggestions(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Debounced live product search
  useEffect(() => {
    const query = searchTerm.trim();
    if (query.length < 2) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(() => {
      fetchProducts({ search: query, limit: 6, fields: 'card' })
        .then(data => {
          if (cancelled) return;
          const list = Array.isArray(data) ? data : (data?.products || []);
          setSuggestions(list.slice(0, 6));
        })
        .catch(() => {
          if (!cancelled) setSuggestions([]);
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchTerm]);

  const handleSearch = e => {
    e.preventDefault();
    setShowSuggestions(false);
    const query = searchTerm.trim();
    if (query) {
      navigate(`/products?search=${encodeURIComponent(query)}`);
    } else {
      navigate('/products');
    }
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    setSuggestions([]);
    setShowSuggestions(false);
    if (searchParams.get('search')) {
      navigate('/products');
    }
  };

  const renderSuggestionsDropdown = () => {
    if (!showSuggestions || searchTerm.trim().length < 2) return null;

    return (
      <div className="absolute left-0 right-0 top-full mt-2 bg-white border border-[#E5E7EB] rounded-2xl shadow-[0_12px_32px_rgba(0,0,0,0.12)] z-50 overflow-hidden">
        {searching ? (
          <div className="flex items-center justify-center gap-2 py-6 text-xs text-[#666666]">
            <Loader2 className="w-4 h-4 animate-spin text-[#2F941B]" />
            <span>Searching products...</span>
          </div>
        ) : suggestions.length > 0 ? (
          <>
            <div className="divide-y divide-[#F1F5F9] max-h-[340px] overflow-y-auto">
              {suggestions.map(prod => {
                const prodId = prod._id || prod.id || prod.slug;
                const { effectivePrice, hasPrice } = getProductPricing(prod);
                return (
                  <Link
                    key={String(prodId)}
                    to={`/product/${prodId}`}
                    onClick={() => setShowSuggestions(false)}
                    className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-[#F4FAF3] transition-colors group"
                  >
                    <div className="w-10 h-10 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-center overflow-hidden flex-shrink-0 p-1">
                      {prod.image ? (
                        <img
                          src={prod.image}
                          alt={prod.name}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <Package className="w-4 h-4 text-neutral-300" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold text-[#171717] group-hover:text-[#2F941B] truncate">
                        {prod.name}
                      </p>
                      <p className="text-[11px] text-[#777777] truncate">
                        {prod.brand || prod.categoryName || prod.category}
                      </p>
                    </div>
                    {hasPrice && (
                      <span className="text-xs font-bold text-[#171717] flex-shrink-0">
                        ₹{Number(effectivePrice).toLocaleString('en-IN')}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
            <button
              type="button"
              onClick={handleSearch}
              className="w-full flex items-center justify-between px-4 py-2.5 bg-[#F8FAF7] hover:bg-[#EAF6E9] border-t border-[#E5E7EB] text-xs font-semibold text-[#2F941B] cursor-pointer transition-colors"
            >
              <span>View all results for &ldquo;{searchTerm.trim()}&rdquo;</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </>
        ) : (
          <div className="px-4 py-5 text-center text-xs text-[#777777]">
            No products found for &ldquo;{searchTerm.trim()}&rdquo;.
          </div>
        )}
      </div>
    );
  };

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-40 bg-white/98 backdrop-blur-md transition-all duration-200 border-b ${
        isScrolled
          ? 'border-[#D4D4D8] shadow-[0_4px_16px_rgba(0,0,0,0.06)]'
          : 'border-[#E5E7EB]'
      }`}
    >
      <div className="w-full max-w-[1320px] mx-auto px-2.5 sm:px-6 lg:px-8">
        {/* Top Navbar Row */}
        <div className="flex items-center justify-between h-14 sm:h-16 lg:h-20 gap-2 sm:gap-3 lg:gap-4">
          {/* Left: Mobile Menu Trigger + Brand + Location */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1 md:flex-initial">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="lg:hidden w-9 h-9 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] hover:border-[#2F941B]/40 hover:bg-[#EAF6E9] text-[#222222] hover:text-[#2F941B] flex items-center justify-center transition-colors flex-shrink-0 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
              <Link to="/" className="flex items-center group select-none flex-shrink-0">
                <img
                  src={logoImg}
                  alt={businessConfig.companyName}
                  className="h-10 w-auto sm:h-12 lg:h-14 object-contain rounded-md transition-transform duration-300 group-hover:scale-105 flex-shrink-0"
                />
              </Link>

              {/* Mobile Compact Delivery Location */}
              <div className="flex flex-col justify-center min-w-0 sm:hidden">
                <button
                  type="button"
                  onClick={() => setIsLocationModalOpen(true)}
                  className="sm:hidden flex items-center gap-1 text-left cursor-pointer min-w-0 px-1.5 py-1 rounded-lg bg-[#F7FAF6] border border-[#E2EFE0]"
                  title="Change delivery location"
                >
                  <MapPin className="w-3 h-3 text-[#2F941B] flex-shrink-0" />
                  <span className="text-[10.5px] leading-tight truncate">
                    <span className={`font-bold ${location?.serviceable !== false ? 'text-[#2F941B]' : 'text-[#D9304F]'}`}>
                      {location?.serviceable !== false
                        ? (location?.estimatedDelivery || '60–90 mins')
                        : 'Unavailable'}
                    </span>
                    {location?.pincode && (
                      <span className="text-[#555555] font-medium">
                        {' · '}{location.pincode}
                      </span>
                    )}
                  </span>
                  <ChevronDown className="w-3 h-3 text-[#777777] flex-shrink-0" />
                </button>
              </div>
            </div>

            {/* Desktop Delivery Location Pill */}
            <button
              type="button"
              onClick={() => setIsLocationModalOpen(true)}
              className="hidden sm:flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl bg-[#F8FAF7] hover:bg-[#EAF6E9]/70 border border-[#E5EDE4] hover:border-[#2F941B]/30 transition-all text-left cursor-pointer flex-shrink-0 ml-1 group"
              title="Change delivery location"
            >
              <span className="w-8 h-8 rounded-lg bg-[#EAF6E9] text-[#2F941B] flex items-center justify-center flex-shrink-0 group-hover:bg-[#2F941B] group-hover:text-white transition-colors">
                <MapPin className="w-4 h-4" />
              </span>
              <div className="leading-tight">
                <span className={`block text-[12px] sm:text-[12.5px] font-bold ${location?.serviceable !== false ? 'text-[#2F941B]' : 'text-[#D9304F]'}`}>
                  {location?.serviceable !== false
                    ? (location?.estimatedDelivery || 'Delivery in 60–90 mins')
                    : 'Currently unavailable'}
                </span>
                <span className="flex items-center gap-1 text-[11px] sm:text-[11.5px] font-medium text-[#666666]">
                  {location?.pincode ? (
                    <>
                      <span>Deliver to {location.city || 'Bengaluru'}</span>
                      <span className="text-[#CCCCCC]">·</span>
                      <span className="font-bold text-[#171717]">{location.pincode}</span>
                    </>
                  ) : (
                    <span>Select Location</span>
                  )}
                  <ChevronDown className="w-3.5 h-3.5 text-[#777777]" />
                </span>
              </div>
            </button>
          </div>

          {/* Middle: Desktop Search Bar */}
          <form
            onSubmit={handleSearch}
            className="hidden md:flex flex-1 min-w-[200px] max-w-md lg:max-w-lg mx-1 lg:mx-2 relative items-center"
          >
            <div className="relative w-full flex items-center">
              <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onFocus={() => setShowSuggestions(true)}
                onChange={e => {
                  setSearchTerm(e.target.value);
                  setShowSuggestions(true);
                }}
                placeholder="Search stone polishes, adhesives, sealers, cleaners..."
                className="w-full bg-[#F7F8F7] text-[#171717] placeholder-[#777777] text-xs sm:text-sm rounded-xl pl-10 pr-24 py-2.5 border border-[#E5E7EB] focus:outline-none focus:border-[#2F941B] focus:bg-white focus:shadow-[0_4px_14px_rgba(47,148,27,0.10)] transition-all"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Clear search"
                  className="absolute right-[78px] top-1/2 -translate-y-1/2 p-1 rounded-full text-[#777777] hover:text-[#171717] hover:bg-[#E5E7EB]/60 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 bg-[#2F941B] hover:bg-[#257A14] text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer active:scale-95 shadow-2xs"
              >
                Search
              </button>
            </div>
            {renderSuggestionsDropdown()}
          </form>

          {/* Right: Premium Action Icons (WhatsApp, Account, Wishlist, Cart) */}
          <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-2.5 flex-shrink-0">
            {/* Quick WhatsApp Support on Ultra-Large Screens */}
            <a
              href={businessConfig.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden 2xl:flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-3 py-2 rounded-xl text-xs font-semibold transition-all"
              title="Chat on WhatsApp"
            >
              <MessageCircle className="w-4 h-4 text-emerald-600 fill-emerald-600" />
              <span>WhatsApp</span>
            </a>

            {/* Customer Account Button */}
            <button
              type="button"
              onClick={onOpenAccountModal}
              className="group p-0.5 sm:px-2 sm:py-1 rounded-xl hover:bg-[#F7F8F7] cursor-pointer text-[#222222] transition-colors flex items-center gap-2 flex-shrink-0"
              title={isAuthenticated && user?.name ? `My Account (${user.name})` : 'My Account'}
              aria-label={isAuthenticated && user?.name ? `My Account (${user.name})` : 'My Account'}
            >
              <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#F5F7F5] group-hover:bg-[#EAF6E9] flex items-center justify-center text-[#222222] group-hover:text-[#2F941B] border border-[#E5E7EB] group-hover:border-[#2F941B]/40 transition-colors flex-shrink-0">
                {isAuthenticated ? (
                  <>
                    <UserCheck className="w-4 h-4 sm:w-[18px] sm-[18px] text-[#2F941B]" />
                    <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#2F941B] ring-2 ring-white" />
                  </>
                ) : (
                  <UserRound className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                )}
              </div>
              <div className="text-left hidden xl:block max-w-[120px]">
                <span className="text-[9.5px] uppercase tracking-wider font-bold text-[#777777] block leading-tight">
                  Account
                </span>
                <span className="text-xs font-bold text-[#171717] group-hover:text-[#2F941B] block leading-tight truncate">
                  {isAuthenticated && user
                    ? (user.name || user.fullName || user.email?.split('@')[0])
                    : 'Sign In'}
                </span>
              </div>
            </button>

            {/* Wishlist Link */}
            <Link
              to="/wishlist"
              className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-[#E5E7EB] bg-[#F5F7F5] hover:border-rose-300 hover:bg-rose-50 text-[#222222] hover:text-rose-600 transition-colors flex items-center justify-center flex-shrink-0"
              title="My Wishlist"
              aria-label="Wishlist"
            >
              <Heart className={`w-4 h-4 sm:w-[18px] sm:h-[18px] ${wishlistCount > 0 ? 'text-rose-600 fill-rose-600/15' : ''}`} />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#FFD000] text-[#171717] text-[9px] font-extrabold rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center leading-none ring-2 ring-white shadow-2xs">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Shopping Cart Button */}
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="relative flex items-center justify-center bg-gradient-to-r from-[#2F941B] to-[#247814] hover:from-[#288016] hover:to-[#1E6610] text-white h-9 w-9 sm:w-auto sm:h-10 sm:px-4 rounded-xl transition-all shadow-[0_2px_10px_rgba(47,148,27,0.25)] group cursor-pointer active:scale-95 flex-shrink-0"
              aria-label="Shopping Cart"
            >
              <ShoppingBag className="w-4 h-4 text-white group-hover:scale-105 transition-transform" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#FFD000] text-[#171717] text-[9px] font-extrabold rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center leading-none ring-2 ring-white shadow-2xs">
                  {cartCount}
                </span>
              )}
              <span className="text-xs font-bold tracking-wide hidden sm:inline ml-2 text-white">
                Cart
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Search Bar below header: Fluid full-width with live suggestions */}
        <div className="md:hidden pb-2.5 pt-1 relative">
          <form onSubmit={handleSearch} className="relative flex items-center w-full">
            <Search className="w-3.5 h-3.5 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onFocus={() => setShowSuggestions(true)}
              onChange={e => {
                setSearchTerm(e.target.value);
                setShowSuggestions(true);
              }}
              placeholder="Search stone polishes, adhesives, tools..."
              className="w-full bg-[#F7F8F7] text-[12.5px] text-[#171717] placeholder-[#777777] rounded-xl pl-8.5 pr-20 py-2 border border-[#E5E7EB] focus:outline-none focus:border-[#2F941B] focus:bg-white"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search"
                className="absolute right-[64px] top-1/2 -translate-y-1/2 p-1 text-[#777777] hover:text-[#171717] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-1 top-1/2 -translate-y-1/2 bg-[#2F941B] hover:bg-[#257A14] text-white text-[11px] font-semibold px-2.5 py-1.5 rounded-lg active:scale-95 cursor-pointer"
            >
              Search
            </button>
          </form>
          {renderSuggestionsDropdown()}
        </div>
      </div>
    </header>
  );
}
