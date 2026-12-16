import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  ShoppingCart,
  Heart,
  User,
  Menu,
  Mic,
  X,
  ArrowRight,
  Loader2,
  Package
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import { useLocationContext } from '../../context/LocationContext';
import { fetchProducts, fetchCategories } from '../../services/api';
import { getProductPricing } from '../../utils/productPricing';
import businessConfig from '../../config/businessConfig';
import logoImg from '../../assets/logo.png';

export default function Header({ onOpenMobileMenu, onOpenAccountModal }) {
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get('search') || '');
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [rotatingCategories, setRotatingCategories] = useState([
    'Marble and Granite Polishing Materials',
    'Tile Adhesives and Epoxy Grouts',
    'Marble and Granite Cutting Accessories',
    'Machines',
    'Floor Covering Materials',
    'Other Items'
  ]);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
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

  // Load actual category names for rotating searchbar placeholder
  useEffect(() => {
    let cancelled = false;
    fetchCategories()
      .then(data => {
        if (cancelled) return;
        const list = Array.isArray(data) ? data : (data?.categories || []);
        const names = list
          .filter(c => c.isActive !== false && c.name)
          .map(c => c.name.trim())
          .filter(Boolean);
        if (names.length > 0) {
          setRotatingCategories(names);
          setPlaceholderIndex(0);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Auto-rotate category name inside searchbar every 2.5s
  useEffect(() => {
    if (rotatingCategories.length <= 1) return;
    const interval = setInterval(() => {
      setPlaceholderIndex(prev => (prev + 1) % rotatingCategories.length);
    }, 2500);
    return () => clearInterval(interval);
  }, [rotatingCategories]);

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

  const handleVoiceSearch = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      // Fallback: submit current search or navigate to products
      if (searchTerm.trim()) {
        navigate(`/products?search=${encodeURIComponent(searchTerm.trim())}`);
      }
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.onresult = event => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript.trim()) {
        setSearchTerm(transcript.trim());
        setShowSuggestions(true);
      }
    };
    recognition.start();
  };

  const renderSuggestionsDropdown = () => {
    if (!showSuggestions || searchTerm.trim().length < 2) return null;

    return (
      <div className="absolute left-0 right-0 top-full mt-2 bg-white border border-[#E5E7EB] rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.12)] z-50 overflow-hidden">
        {searching ? (
          <div className="flex items-center justify-center gap-2 py-6 text-xs text-[#666666]">
            <Loader2 className="w-4 h-4 animate-spin text-[#167333]" />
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
                      <p className="text-[13px] font-semibold text-[#111827] group-hover:text-[#167333] truncate">
                        {prod.name}
                      </p>
                      <p className="text-[11px] text-[#6B7280] truncate">
                        {prod.brand || prod.categoryName || prod.category}
                      </p>
                    </div>
                    {hasPrice && (
                      <span className="text-xs font-bold text-[#111827] flex-shrink-0">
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
              className="w-full flex items-center justify-between px-4 py-2.5 bg-[#F8FAF7] hover:bg-[#EAF6E9] border-t border-[#E5E7EB] text-xs font-semibold text-[#167333] cursor-pointer transition-colors"
            >
              <span>View all results for &ldquo;{searchTerm.trim()}&rdquo;</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </>
        ) : (
          <div className="px-4 py-5 text-center text-xs text-[#6B7280]">
            No products found for &ldquo;{searchTerm.trim()}&rdquo;.
          </div>
        )}
      </div>
    );
  };

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-40 bg-white transition-all duration-200 border-b ${
        isScrolled
          ? 'border-[#D4D4D8] shadow-[0_2px_10px_rgba(0,0,0,0.06)]'
          : 'border-[#E5E7EB]'
      }`}
    >
      <div className="w-full max-w-[1320px] mx-auto px-3 sm:px-6 lg:px-8">
        {/* Top Navbar Row */}
        <div className="flex items-center justify-between h-14 sm:h-16 lg:h-20 gap-2 sm:gap-3 lg:gap-5">
          {/* Left: Mobile Menu Trigger + Brand + Vertical Divider + Delivery Location */}
          <div className="flex items-center gap-2 sm:gap-4 lg:gap-5 min-w-0 flex-1 md:flex-initial">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="lg:hidden w-9 h-9 rounded-full bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#1F2937] flex items-center justify-center transition-colors flex-shrink-0 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <Link to="/" className="flex items-center group select-none flex-shrink-0">
                <img
                  src={logoImg}
                  alt={businessConfig.companyName}
                  className="h-11 w-auto sm:h-14 lg:h-16 object-contain rounded-md transition-transform duration-300 group-hover:scale-105 flex-shrink-0"
                />
              </Link>

              {/* Mobile Compact Delivery Location */}
              <div className="flex flex-col justify-center min-w-0 sm:hidden">
                <button
                  type="button"
                  onClick={() => setIsLocationModalOpen(true)}
                  className="sm:hidden flex flex-col items-start text-left cursor-pointer min-w-0"
                  title="Change delivery location"
                >
                  <span className={`text-[12px] font-bold leading-tight truncate ${location?.serviceable !== false ? 'text-[#111827]' : 'text-[#D9304F]'}`}>
                    {location?.serviceable !== false
                      ? (location?.estimatedDelivery || 'Delivery in 60–90 mins')
                      : 'Unavailable'}
                  </span>
                  <span className="text-[11px] font-medium text-[#4B5563] leading-tight truncate">
                    {location?.pincode ? `${location.pincode} ▾` : 'Select Location ▾'}
                  </span>
                </button>
              </div>
            </div>

            {/* Subtle Vertical Divider matching reference */}
            <div className="hidden sm:block h-10 lg:h-11 w-[1px] bg-[#E5E7EB] flex-shrink-0" />

            {/* Desktop Delivery Location (exact reference typography & colors) */}
            <button
              type="button"
              onClick={() => setIsLocationModalOpen(true)}
              className="hidden sm:flex flex-col items-start text-left cursor-pointer flex-shrink-0 hover:opacity-80 transition-opacity"
              title="Change delivery location"
            >
              <span className={`text-[16px] lg:text-[19px] font-extrabold leading-tight tracking-tight ${location?.serviceable !== false ? 'text-[#111827]' : 'text-[#D9304F]'}`}>
                {location?.serviceable !== false
                  ? (location?.estimatedDelivery || 'Delivery in 60–90 mins')
                  : 'Currently unavailable'}
              </span>
              <span className="flex items-center gap-1.5 text-[13px] lg:text-[14px] font-medium text-[#4B5563] mt-0.5">
                {location?.pincode ? (
                  <span>
                    Deliver to {location.city || 'Bengaluru'} · {location.pincode}
                  </span>
                ) : (
                  <span>Select Location</span>
                )}
                <span className="text-[10px] leading-none text-[#4B5563]">▼</span>
              </span>
            </button>
          </div>

          {/* Middle: Clean White Search Bar matching reference */}
          <form
            onSubmit={handleSearch}
            className="hidden md:flex flex-1 min-w-[220px] max-w-lg lg:max-w-xl mx-1 lg:mx-3 relative items-center"
          >
            <div className="relative w-full flex items-center bg-white border border-[#E5E7EB] focus-within:border-[#167333] rounded-xl h-12 transition-colors">
              <button
                type="submit"
                aria-label="Submit search"
                className="pl-4 pr-2.5 text-[#111827] hover:text-[#167333] flex items-center justify-center cursor-pointer flex-shrink-0"
              >
                <Search className="w-5 h-5 stroke-[1.8]" />
              </button>
              <div className="relative flex-1 min-w-0 flex items-center">
                {!searchTerm && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center text-[14px] lg:text-[15px] text-[#6B7280] overflow-hidden pr-2"
                  >
                    <span className="flex-shrink-0">Search for&nbsp;</span>
                    <span
                      key={placeholderIndex}
                      className="animate-search-placeholder text-[#4B5563] font-medium truncate"
                    >
                      {rotatingCategories[placeholderIndex % rotatingCategories.length]}
                    </span>
                  </div>
                )}
                <input
                  type="text"
                  value={searchTerm}
                  onFocus={() => setShowSuggestions(true)}
                  onChange={e => {
                    setSearchTerm(e.target.value);
                    setShowSuggestions(true);
                  }}
                  aria-label="Search products"
                  className="w-full bg-transparent text-[#111827] text-[14px] lg:text-[15px] focus:outline-none pr-2 relative z-10"
                />
              </div>
              {searchTerm && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Clear search"
                  className="p-1.5 text-[#6B7280] hover:text-[#111827] cursor-pointer flex-shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <div className="h-6 w-[1px] bg-[#E5E7EB] flex-shrink-0" />
              <button
                type="button"
                onClick={handleVoiceSearch}
                title="Voice search"
                aria-label="Voice search"
                className="px-4 text-[#167333] hover:text-[#125C29] flex items-center justify-center cursor-pointer flex-shrink-0"
              >
                <Mic className="w-5 h-5 stroke-[1.8]" />
              </button>
            </div>
            {renderSuggestionsDropdown()}
          </form>

          {/* Right: Circular Light-Gray Icon Buttons with Labels Underneath (equal spacing) */}
          <div className="flex items-center gap-2 sm:gap-3.5 flex-shrink-0">
            {/* Login / Account */}
            <button
              type="button"
              onClick={onOpenAccountModal}
              className="group flex flex-col items-center justify-center sm:w-14 cursor-pointer flex-shrink-0"
              title={isAuthenticated && user?.name ? `My Account (${user.name})` : 'Login'}
              aria-label={isAuthenticated && user?.name ? `My Account (${user.name})` : 'Login'}
            >
              <div className="relative w-10 h-10 rounded-full bg-[#F4F4F4] group-hover:bg-[#EAEAEA] flex items-center justify-center text-[#3D3D3D] transition-colors">
                <svg className="w-[21px] h-[21px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="8" r="3.6" />
                  <path d="M5.5 19.5c0-3.2 2.9-5.2 6.5-5.2s6.5 2 6.5 5.2" />
                </svg>
                {isAuthenticated && (
                  <span className="absolute top-0 right-0 w-2.5 h-2.5 rounded-full bg-[#167333] ring-2 ring-white" />
                )}
              </div>
              <span className="hidden sm:block text-[12px] font-normal text-[#555555] mt-1 leading-none max-w-[72px] truncate">
                {isAuthenticated && user
                  ? (user.name || user.fullName || user.email?.split('@')[0])
                  : 'Login'}
              </span>
            </button>

            {/* Wishlist */}
            <Link
              to="/wishlist"
              className="group flex flex-col items-center justify-center sm:w-14 flex-shrink-0"
              title="My Wishlist"
              aria-label="Wishlist"
            >
              <div className="relative w-10 h-10 rounded-full bg-[#F4F4F4] group-hover:bg-[#EAEAEA] flex items-center justify-center text-[#3D3D3D] transition-colors">
                <Heart className={`w-[19px] h-[19px] stroke-[1.9] ${wishlistCount > 0 ? 'text-rose-600 fill-rose-600/15' : ''}`} />
                {wishlistCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-[#FFD000] text-[#111827] text-[9px] font-extrabold rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center leading-none ring-2 ring-white">
                    {wishlistCount}
                  </span>
                )}
              </div>
              <span className="hidden sm:block text-[12px] font-normal text-[#555555] mt-1 leading-none">
                Wishlist
              </span>
            </Link>

            {/* Cart */}
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="group flex flex-col items-center justify-center sm:w-14 cursor-pointer flex-shrink-0"
              aria-label="Shopping Cart"
            >
              <div className="relative w-10 h-10 rounded-full bg-[#F4F4F4] group-hover:bg-[#EAEAEA] flex items-center justify-center text-[#3D3D3D] transition-colors">
                <svg className="w-[21px] h-[21px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2.5 4h2.6l2.4 10.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.75L20.5 7.5H6.2" />
                  <circle cx="9.2" cy="19" r="1.4" fill="currentColor" stroke="none" />
                  <circle cx="17.2" cy="19" r="1.4" fill="currentColor" stroke="none" />
                </svg>
                {cartCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-[#167333] text-white text-[9px] font-extrabold rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center leading-none ring-2 ring-white">
                    {cartCount}
                  </span>
                )}
              </div>
              <span className="hidden sm:block text-[12px] font-normal text-[#555555] mt-1 leading-none">
                Cart
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Search Bar below header */}
        <div className="md:hidden pb-2.5 pt-1 relative">
          <form onSubmit={handleSearch} className="relative flex items-center w-full bg-white border border-[#E5E7EB] focus-within:border-[#167333] rounded-xl h-10">
            <button
              type="submit"
              aria-label="Submit search"
              className="pl-3 pr-2 text-[#111827] flex items-center justify-center cursor-pointer flex-shrink-0"
            >
              <Search className="w-4 h-4 stroke-[1.8]" />
            </button>
            <div className="relative flex-1 min-w-0 flex items-center">
              {!searchTerm && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center text-[13px] text-[#6B7280] overflow-hidden pr-2"
                >
                  <span className="flex-shrink-0">Search for&nbsp;</span>
                  <span
                    key={`m-${placeholderIndex}`}
                    className="animate-search-placeholder text-[#4B5563] font-medium truncate"
                  >
                    {rotatingCategories[placeholderIndex % rotatingCategories.length]}
                  </span>
                </div>
              )}
              <input
                type="text"
                value={searchTerm}
                onFocus={() => setShowSuggestions(true)}
                onChange={e => {
                  setSearchTerm(e.target.value);
                  setShowSuggestions(true);
                }}
                aria-label="Search products"
                className="w-full bg-transparent text-[13px] text-[#111827] focus:outline-none pr-2 relative z-10"
              />
            </div>
            {searchTerm && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search"
                className="p-1.5 text-[#6B7280] hover:text-[#111827] cursor-pointer flex-shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <div className="h-4 w-[1px] bg-[#E5E7EB] flex-shrink-0" />
            <button
              type="button"
              onClick={handleVoiceSearch}
              title="Voice search"
              aria-label="Voice search"
              className="px-3 text-[#167333] flex items-center justify-center cursor-pointer flex-shrink-0"
            >
              <Mic className="w-4 h-4 stroke-[1.8]" />
            </button>
          </form>
          {renderSuggestionsDropdown()}
        </div>
      </div>
    </header>
  );
}
