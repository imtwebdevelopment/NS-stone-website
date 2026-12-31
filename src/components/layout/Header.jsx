import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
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
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceError, setVoiceError] = useState('');
  const [isScrolled, setIsScrolled] = useState(false);
  const navigate = useNavigate();
  const routerLocation = useLocation();
  const headerRef = useRef(null);
  const desktopInputRef = useRef(null);
  const mobileInputRef = useRef(null);
  const recognitionRef = useRef(null);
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

  // Debounced live product search (starts recommending from the first character)
  useEffect(() => {
    const query = searchTerm.trim();
    if (query.length < 1) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(() => {
      fetchProducts({ search: query, limit: 8, fields: 'card' })
        .then(data => {
          if (cancelled) return;
          const list = Array.isArray(data) ? data : (data?.products || []);
          setSuggestions(list.slice(0, 8));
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

  // Logo click: always return to the home page, and if we're already on the
  // home page (where the route doesn't change and ScrollToTop won't re-run),
  // scroll straight back to the top and clear any query/hash from the URL.
  const handleLogoClick = e => {
    setShowSuggestions(false);
    if (routerLocation.pathname !== '/') return; // let <Link> navigate; ScrollToTop handles the scroll
    e.preventDefault();
    if (routerLocation.search || routerLocation.hash) {
      navigate('/', { replace: true });
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  };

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

  const stopRecognition = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if recognition has already ended
      }
      recognitionRef.current = null;
    }
    setVoiceListening(false);
  };

  const closeVoiceModal = ({ focusInput = false } = {}) => {
    stopRecognition();
    setVoiceModalOpen(false);
    setVoiceTranscript('');
    setVoiceError('');
    if (focusInput) {
      setTimeout(() => {
        if (window.innerWidth >= 768) {
          desktopInputRef.current?.focus();
        } else {
          mobileInputRef.current?.focus();
        }
      }, 60);
    }
  };

  const startVoiceRecognition = () => {
    stopRecognition();
    setVoiceError('');
    setVoiceTranscript('');

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceError('Voice search is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    const cleanSpokenQuery = value =>
      String(value || '')
        .replace(/[.,!?;:]+$/g, '')
        .replace(/\s+/g, ' ')
        .trim();

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-IN';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;
      recognitionRef.current = recognition;

      let latestTranscript = '';
      let searchSubmitted = false;
      let recognitionFailed = false;

      setVoiceListening(true);

      recognition.onresult = event => {
        let interimText = '';
        let finalText = '';
        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result[0]?.transcript || '';
          if (result.isFinal) {
            finalText += text;
          } else {
            interimText += text;
          }
        }

        const spoken = (finalText || interimText).replace(/\s+/g, ' ').trim();
        if (spoken) {
          latestTranscript = spoken;
          setVoiceTranscript(spoken);
        }

        if (finalText.trim()) {
          const query = cleanSpokenQuery(finalText);
          if (!query) return;
          searchSubmitted = true;
          stopRecognition();
          setVoiceModalOpen(false);
          setVoiceTranscript('');
          setSearchTerm(query);
          setShowSuggestions(false);
          navigate(`/products?search=${encodeURIComponent(query)}`);
        }
      };

      recognition.onerror = event => {
        const code = event?.error || '';
        recognitionFailed = true;
        setVoiceListening(false);
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setVoiceError('Microphone access denied. Please allow mic permission in your browser.');
        } else if (code === 'no-speech') {
          setVoiceError('No speech detected. Tap the mic and try again.');
        } else if (code === 'audio-capture') {
          setVoiceError('No microphone detected on this device.');
        } else if (code !== 'aborted') {
          setVoiceError('Could not capture voice. Tap the mic to retry.');
        }
      };

      recognition.onend = () => {
        setVoiceListening(false);
        if (!searchSubmitted && !recognitionFailed) {
          const query = cleanSpokenQuery(latestTranscript);
          if (query) {
            searchSubmitted = true;
            setVoiceModalOpen(false);
            setVoiceTranscript('');
            setSearchTerm(query);
            setShowSuggestions(false);
            navigate(`/products?search=${encodeURIComponent(query)}`);
          }
        }
      };

      recognition.start();
    } catch {
      setVoiceListening(false);
      setVoiceError('Unable to start microphone. Please check browser permissions.');
    }
  };

  const handleVoiceSearch = () => {
    setVoiceModalOpen(true);
    startVoiceRecognition();
  };

  useEffect(() => {
    return () => stopRecognition();
  }, []);

  const renderSuggestionsDropdown = () => {
    if (!showSuggestions || searchTerm.trim().length < 1) return null;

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
      className={`relative bg-white transition-shadow duration-200 border-b ${
        isScrolled
          ? 'border-[#D4D4D8] shadow-[0_2px_10px_rgba(0,0,0,0.06)]'
          : 'border-[#E5E7EB]'
      }`}
    >
      <div className="w-full max-w-[1320px] mx-auto px-3 sm:px-6 lg:px-8">
        {/* Top Navbar Row */}
        <div className="flex items-center justify-between h-14 sm:h-16 lg:h-20 gap-2 sm:gap-4 lg:gap-5">
          {/* Left: Mobile Menu Trigger + Brand + Vertical Divider + Desktop Delivery Location */}
          <div className="flex items-center gap-2 sm:gap-4 lg:gap-5 min-w-0">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="lg:hidden w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] text-[#1F2937] flex items-center justify-center transition-colors flex-shrink-0 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <Link
              to="/"
              onClick={handleLogoClick}
              aria-label="Go to home page"
              className="flex items-center group select-none flex-shrink-0"
            >
              <img
                src={logoImg}
                alt={businessConfig.companyName}
                className="h-9 w-auto sm:h-14 lg:h-16 object-contain rounded-md transition-transform duration-300 group-hover:scale-105 flex-shrink-0"
              />
            </Link>

            {/* Subtle Vertical Divider matching reference */}
            <div className="hidden sm:block h-10 lg:h-11 w-[1px] bg-[#E5E7EB] flex-shrink-0" />

            {/* Desktop Delivery Location (exact reference typography & colors) */}
            <button
              type="button"
              onClick={() => setIsLocationModalOpen(true)}
              className="hidden sm:flex flex-col items-start text-left cursor-pointer flex-shrink-0 hover:opacity-80 transition-opacity"
              title="Change delivery location"
            >
              <span className={`text-[16px] lg:text-[19px] font-extrabold leading-tight tracking-tight ${location?.serviceable === false ? 'text-[#D9304F]' : 'text-[#111827]'}`}>
                {!location?.pincode
                  ? 'Select Location'
                  : location.serviceable !== false
                    ? (location.estimatedDelivery || 'Delivery available')
                    : 'Currently unavailable'}
              </span>
              <span className="flex items-center gap-1.5 text-[13px] lg:text-[14px] font-medium text-[#4B5563] mt-0.5">
                {location?.pincode ? (
                  <span>
                    Deliver to {location.city ? `${location.city} · ` : ''}{location.pincode}
                  </span>
                ) : (
                  <span>Set delivery pincode</span>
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
                  ref={desktopInputRef}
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
                <Mic className="w-6 h-6 stroke-[1.9]" />
              </button>
            </div>
            {renderSuggestionsDropdown()}
          </form>

          {/* Right: Circular Light-Gray Icon Buttons with Labels Underneath (equal spacing, visible on mobile & desktop) */}
          <div className="flex items-center gap-2 sm:gap-3.5 flex-shrink-0">
            {/* Login / Account */}
            <button
              type="button"
              onClick={onOpenAccountModal}
              className="group flex flex-col items-center justify-center w-11 sm:w-14 cursor-pointer flex-shrink-0"
              title={isAuthenticated && user?.name ? `My Account (${user.name})` : 'Login'}
              aria-label={isAuthenticated && user?.name ? `My Account (${user.name})` : 'Login'}
            >
              <div className="relative w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#F4F4F4] group-hover:bg-[#EAEAEA] flex items-center justify-center text-[#3D3D3D] transition-colors overflow-hidden">
                {isAuthenticated && user?.profileImage ? (
                  <img src={user.profileImage} alt={user.name || 'Account'} className="w-full h-full object-cover" />
                ) : (
                  <svg className="w-[18px] h-[18px] sm:w-[21px] sm:h-[21px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="8" r="3.6" />
                    <path d="M5.5 19.5c0-3.2 2.9-5.2 6.5-5.2s6.5 2 6.5 5.2" />
                  </svg>
                )}
                {isAuthenticated && (
                  <span className="absolute top-0 right-0 w-2.5 h-2.5 rounded-full bg-[#167333] ring-2 ring-white" />
                )}
              </div>
              <span className="text-[10px] sm:text-[12px] font-bold text-[#333333] mt-1 leading-none max-w-[48px] sm:max-w-[72px] truncate">
                {isAuthenticated && user
                  ? (user.name || user.fullName || user.email?.split('@')[0])
                  : 'Login'}
              </span>
            </button>

            {/* Wishlist */}
            <Link
              to="/wishlist"
              className="group flex flex-col items-center justify-center w-11 sm:w-14 flex-shrink-0"
              title="My Wishlist"
              aria-label="Wishlist"
            >
              <div className="relative w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#F4F4F4] group-hover:bg-[#EAEAEA] flex items-center justify-center text-[#3D3D3D] transition-colors">
                <Heart className={`w-[17px] h-[17px] sm:w-[19px] sm:h-[19px] stroke-[1.9] ${wishlistCount > 0 ? 'text-rose-600 fill-rose-600/15' : ''}`} />
                {wishlistCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-[#FFD000] text-[#111827] text-[9px] font-extrabold rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center leading-none ring-2 ring-white">
                    {wishlistCount}
                  </span>
                )}
              </div>
              <span className="text-[10px] sm:text-[12px] font-bold text-[#333333] mt-1 leading-none">
                Wishlist
              </span>
            </Link>

            {/* Cart */}
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="group flex flex-col items-center justify-center w-11 sm:w-14 cursor-pointer flex-shrink-0"
              aria-label="Shopping Cart"
            >
              <div className="relative w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#F4F4F4] group-hover:bg-[#EAEAEA] flex items-center justify-center text-[#3D3D3D] transition-colors">
                <svg className="w-[18px] h-[18px] sm:w-[21px] sm:h-[21px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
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
              <span className="text-[10px] sm:text-[12px] font-bold text-[#333333] mt-1 leading-none">
                Cart
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Delivery Location Bar (full width, never clipped or overlapped) */}
        <div className="sm:hidden pb-2 pt-0.5 flex items-center justify-between border-t border-[#F3F4F6]">
          <button
            type="button"
            onClick={() => setIsLocationModalOpen(true)}
            className="w-full flex items-center justify-between text-left cursor-pointer py-1"
            title="Change delivery location"
          >
            <span className={`text-[12px] font-bold leading-tight ${location?.serviceable === false ? 'text-[#D9304F]' : 'text-[#111827]'}`}>
              {!location?.pincode
                ? 'Select Location'
                : location.serviceable !== false
                  ? (location.estimatedDelivery || 'Delivery available')
                  : 'Currently unavailable'}
            </span>
            <span className="text-[11.5px] font-medium text-[#4B5563] leading-tight flex items-center gap-1 flex-shrink-0">
              <span>
                {location?.pincode
                  ? `${location.city ? `${location.city} · ` : ''}${location.pincode}`
                  : 'Set pincode'}
              </span>
              <span className="text-[9px]">▼</span>
            </span>
          </button>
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
                ref={mobileInputRef}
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
              <Mic className="w-5 h-5 stroke-[1.9]" />
            </button>
          </form>
          {renderSuggestionsDropdown()}
        </div>
      </div>

      {/* Voice Search Modal */}
      {voiceModalOpen && createPortal(
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Voice Search"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => closeVoiceModal()}
          />
          <div className="relative z-10 w-full max-w-[540px] bg-white rounded-2xl shadow-2xl border border-[#E5E7EB] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 pt-5 pb-3">
              <h2 className="text-[18px] sm:text-[19px] font-semibold text-[#111827]">
                What are you looking for?
              </h2>
              <button
                type="button"
                onClick={() => closeVoiceModal()}
                className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] cursor-pointer transition-colors"
                aria-label="Close voice search"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="px-6 pt-4 pb-8 flex flex-col items-center text-center">
              <p className="text-[22px] sm:text-[24px] font-bold text-[#111827]">
                {voiceTranscript ? `"${voiceTranscript}"` : 'Try Saying'}
              </p>
              <p className="text-[14px] text-[#4B5563] mt-2">
                {voiceError
                  ? voiceError
                  : '“Akemi Platinum” or “Tile Adhesives”'}
              </p>

              {/* Animated Green Mic Button */}
              <div className="relative my-8 flex items-center justify-center">
                {voiceListening && (
                  <span className="absolute w-24 h-24 rounded-full bg-[#00A859]/20 animate-ping" />
                )}
                <button
                  type="button"
                  onClick={() => (voiceListening ? stopRecognition() : startVoiceRecognition())}
                  aria-label={voiceListening ? 'Stop listening' : 'Tap to speak'}
                  className={`relative w-20 h-20 rounded-full flex items-center justify-center text-white shadow-md transition-all cursor-pointer active:scale-95 ring-8 ${
                    voiceListening
                      ? 'bg-[#00A859] hover:bg-[#00914C] ring-[#E6F7EE]'
                      : 'bg-[#167333] hover:bg-[#125C29] ring-[#F3F4F6]'
                  }`}
                >
                  <Mic className="w-8 h-8 stroke-[2]" />
                </button>
              </div>

              <p className="text-[13px] text-[#6B7280]">
                Supports ಕನ್ನಡ, हिंदी, English
              </p>

              <div className="mt-4 flex items-center justify-center gap-3 text-[13.5px]">
                <span className={`font-medium ${voiceError ? 'text-[#D9304F]' : 'text-[#6B7280]'}`}>
                  {voiceListening
                    ? 'Your mic is on'
                    : voiceError
                      ? 'Tap mic to retry'
                      : 'Mic paused'}
                </span>
                <button
                  type="button"
                  onClick={() => closeVoiceModal({ focusInput: true })}
                  className="font-semibold text-[#167333] hover:text-[#125C29] cursor-pointer"
                >
                  Type instead
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </header>
  );
}
