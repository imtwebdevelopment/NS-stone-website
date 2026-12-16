import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ShoppingBag, Heart, User, Menu, Phone, MessageCircle, MapPin, ChevronDown } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import { useLocationContext } from '../../context/LocationContext';
import businessConfig from '../../config/businessConfig';
import logoImg from '../../assets/logo.png';

export default function Header({ onOpenMobileMenu, onOpenAccountModal }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isScrolled, setIsScrolled] = useState(false);
  const navigate = useNavigate();
  const { cartCount, setIsCartOpen } = useCart();
  const { wishlistCount } = useWishlist();
  const { user, isAuthenticated } = useAuth();
  const { location, setIsLocationModalOpen } = useLocationContext();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSearch = e => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchTerm.trim())}`);
    } else {
      navigate('/products');
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 bg-white transition-all duration-200 border-b ${
        isScrolled
          ? 'border-[#CCCCCC] shadow-[0_2px_10px_rgba(0,0,0,0.06)]'
          : 'border-[#E5E5E5]'
      }`}
    >
      <div className="w-full max-w-[1320px] mx-auto px-2.5 xs:px-3 sm:px-6 lg:px-8">
        {/* Top Navbar Row */}
        <div className="flex items-center justify-between h-14 sm:h-16 lg:h-20 gap-1 sm:gap-2.5 lg:gap-4">
          
          {/* Left: Brand */}
          <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">

            <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
              <Link to="/" className="flex items-center group select-none flex-shrink-0">
                <img
                  src={logoImg}
                  alt={businessConfig.companyName}
                  className="h-10 w-auto sm:h-12 lg:h-16 object-contain rounded-md transition-transform duration-300 group-hover:scale-105 flex-shrink-0"
                />
              </Link>
              <div className="flex flex-col justify-center min-w-0 sm:hidden">

                {/* Mobile Compact Delivery Location integrated into First Header */}
                <button
                  type="button"
                  onClick={() => setIsLocationModalOpen(true)}
                  className="sm:hidden flex items-center gap-1 text-left cursor-pointer mt-0.5 min-w-0"
                  title="Change delivery location"
                >
                  <MapPin className="w-3 h-3 text-[#2F941B] flex-shrink-0" />
                  <span className="text-[10.5px] leading-tight truncate">
                    <span className={`font-bold ${location?.serviceable !== false ? 'text-[#2F941B]' : 'text-[#D9304F]'}`}>
                      {location?.serviceable !== false
                        ? (location?.estimatedDelivery || 'Delivery in 60–90 mins')
                        : 'Unavailable'}
                    </span>
                    {location?.pincode && (
                      <span className="text-[#555555] font-medium">
                        {' · '}{location.city || 'Bangalore'} {location.pincode}
                      </span>
                    )}
                  </span>
                  <ChevronDown className="w-3 h-3 text-[#777777] flex-shrink-0" />
                </button>
              </div>
            </div>

            {/* HomeRun-style Delivery Location Selector */}
            <button
              type="button"
              onClick={() => setIsLocationModalOpen(true)}
              className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[#F7F7F7] transition-colors text-left cursor-pointer flex-shrink-0 ml-1"
              title="Change delivery location"
            >
              <MapPin className="w-4 h-4 text-[#2F941B] flex-shrink-0" />
              <div className="leading-tight">
                <span className={`block text-[12px] sm:text-[13px] font-bold ${location?.serviceable !== false ? 'text-[#2F941B]' : 'text-[#D9304F]'}`}>
                  {location?.serviceable !== false
                    ? (location?.estimatedDelivery || 'Delivery in 60–90 mins')
                    : 'Currently unavailable'}
                </span>
                <span className="flex items-center gap-1 text-[11px] sm:text-[12px] font-medium text-[#777777]">
                  {location?.pincode ? (
                    <>
                      <span>Deliver to {location.city || 'Bengaluru'}</span>
                      <span className="text-[#CCCCCC]">·</span>
                      <span className="font-bold text-[#222222]">{location.pincode}</span>
                    </>
                  ) : (
                    <span>Select Location</span>
                  )}
                  <ChevronDown className="w-3.5 h-3.5 text-[#777777]" />
                </span>
              </div>
            </button>
          </div>

          {/* Middle: Desktop Search Bar (hidden on mobile/tablet) */}
          <form
            onSubmit={handleSearch}
            className="hidden md:flex flex-1 min-w-[180px] max-w-md lg:max-w-lg mx-1 lg:mx-2 relative items-center"
          >
            <div className="relative w-full flex items-center">
              <Search className="w-4 h-4 text-[#777777] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Search stone polishes, adhesives, sealers, cleaners..."
                className="w-full bg-[#F7F7F7] text-[#222222] placeholder-[#777777] text-xs sm:text-sm rounded-lg pl-10 pr-20 py-2 sm:py-2.5 border border-[#E5E5E5] focus:outline-none focus:border-[#2F941B] focus:bg-white transition-all"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 bg-[#328F1B] text-white hover:bg-[#287515] text-xs font-semibold px-3 py-1.5 rounded-md transition-colors cursor-pointer active:scale-95"
              >
                Search
              </button>
            </div>
          </form>

          {/* Right: Actions (Account, Wishlist, Cart) */}
          <div className="flex items-center gap-0.5 sm:gap-2 lg:gap-3 flex-shrink-0">
            {/* Quick WhatsApp Support on Ultra-Large Screens */}
            <a
              href={businessConfig.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden 2xl:flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all hover:scale-102"
              title="Chat on WhatsApp"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-600 fill-emerald-600" />
              <span>WhatsApp</span>
            </a>

            {/* Customer Account Button */}
            <button
              onClick={onOpenAccountModal}
              className="p-1 sm:px-2.5 sm:py-1.5 rounded-lg hover:bg-neutral-100 cursor-pointer text-neutral-700 transition-colors flex items-center gap-1.5 flex-shrink-0"
              title={isAuthenticated && user?.name ? `My Account (${user.name})` : 'My Account'}
              aria-label={isAuthenticated && user?.name ? `My Account (${user.name})` : 'My Account'}
            >
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-800 border border-neutral-200 flex-shrink-0">
                <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <div className="text-left hidden xl:block max-w-[130px]">
                {isAuthenticated && user ? (
                  <>
                    <span className="text-[9px] uppercase font-bold text-neutral-400 block leading-tight">
                      Account
                    </span>
                    <span className="text-xs font-bold text-black block leading-tight truncate">
                      {user.name || user.fullName || user.email?.split('@')[0]}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-[9px] uppercase font-bold text-neutral-400 block leading-tight">
                      Account
                    </span>
                    <span className="text-xs font-bold text-black block leading-tight">
                      Sign In
                    </span>
                  </>
                )}
              </div>
            </button>

            {/* Wishlist Link */}
            <Link
              to="/wishlist"
              className="relative p-1 sm:p-2 rounded-lg text-[#222222] hover:text-[#2F941B] hover:bg-[#F7F7F7] transition-colors flex items-center justify-center flex-shrink-0"
              title="My Wishlist"
              aria-label="Wishlist"
            >
              <Heart className="w-4 h-4 sm:w-5 sm:h-5" />
              {wishlistCount > 0 && (
                <span className="absolute top-0 right-0 bg-[#FFD000] text-[#222222] text-[8px] sm:text-[9px] font-bold rounded-full h-3.5 w-3.5 sm:h-4 sm:w-4 flex items-center justify-center leading-none">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Shopping Cart Button: Fixed inside viewport */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative flex items-center justify-center bg-[#328F1B] hover:bg-[#287515] text-white w-7 h-7 sm:w-auto sm:h-auto sm:px-3.5 sm:py-2 rounded-lg transition-all shadow-xs group cursor-pointer active:scale-95 flex-shrink-0 ml-0.5"
              aria-label="Shopping Cart"
            >
              <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white group-hover:scale-105 transition-transform" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#FFD000] text-[#222222] text-[8px] sm:text-[9px] font-extrabold rounded-full h-3.5 w-3.5 flex items-center justify-center leading-none shadow-xs">
                  {cartCount}
                </span>
              )}
              <span className="text-xs font-semibold tracking-wide hidden sm:inline ml-1.5 text-white">
                Cart
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Search Bar below header: Fluid full-width */}
        <div className="md:hidden pb-2.5 pt-1">
          <form onSubmit={handleSearch} className="relative flex items-center w-full">
            <Search className="w-3.5 h-3.5 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search stone polishes, adhesives, tools..."
              className="w-full bg-[#F7F7F7] text-xs rounded-lg pl-8 pr-16 py-2 border border-[#E5E5E5] focus:outline-none focus:border-[#2F941B] focus:bg-white text-[12px]"
            />
            <button
              type="submit"
              className="absolute right-1 top-1/2 -translate-y-1/2 bg-[#328F1B] text-white text-[11px] font-semibold px-2.5 py-1 rounded-md active:scale-95 cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
