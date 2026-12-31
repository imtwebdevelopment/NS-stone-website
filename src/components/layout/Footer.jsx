import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight, ArrowRight, Check } from 'lucide-react';
import businessConfig from '../../config/businessConfig';
import logoImg from '../../assets/logo.png';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // On the home page the route doesn't change, so scroll to the top manually
  const handleLogoClick = e => {
    if (location.pathname !== '/') return;
    e.preventDefault();
    if (location.search || location.hash) {
      navigate('/', { replace: true });
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  };

  const handleSubscribe = e => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
    setTimeout(() => setSubscribed(false), 4000);
  };

  return (
    <footer className="w-full bg-[#F7F8FA] text-[#374151] border-t border-[#ECEEF2] pt-12 sm:pt-16 pb-8 font-body">
      <div className="site-container">
        {/* Four-Column Footer Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12 pb-10 sm:pb-14">
          {/* Column 1: Company Branding */}
          <div className="space-y-4">
            <Link to="/" onClick={handleLogoClick} aria-label="Go to home page" className="inline-flex items-center gap-2.5 group">
              <img
                src={logoImg}
                alt={businessConfig.companyName}
                className="h-11 w-11 object-contain rounded-md"
              />
              <div>
                <span className="font-headline font-bold text-[17px] text-[#111827] block leading-tight">
                  {businessConfig.companyName}
                </span>
                <span className="text-[10px] uppercase tracking-wider text-[#6B7280] font-semibold block">
                  {businessConfig.tagline}
                </span>
              </div>
            </Link>
            <p className="text-[14px] text-[#4B5563] leading-relaxed">
              Your trusted source for authentic marble &amp; granite polishing materials, tile adhesives, epoxy grouts, sealers, and professional stone care tools.
            </p>
          </div>

          {/* Column 2: Company */}
          <div>
            <h3 className="text-[15px] sm:text-[16px] font-bold text-[#111827] mb-4 font-headline">
              Company
            </h3>
            <ul className="space-y-3 text-[14px] font-normal">
              {[
                { label: 'About Us', to: '/about' },
                { label: 'Contact', to: '/contact' },
                { label: 'Price Lists', to: '/pages/price-lists' },
                { label: 'Knowledge Hub', to: '/faq' },
                { label: 'Shop by Category', to: '/pages/shop-by-category' },
                { label: "FAQ's", to: '/pages/faq' }
              ].map(item => (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className="group inline-flex items-center gap-2 text-[#374151] hover:text-[#111827] transition-colors"
                  >
                    <ChevronRight className="w-3.5 h-3.5 text-[#374151] flex-shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Policy */}
          <div>
            <h3 className="text-[15px] sm:text-[16px] font-bold text-[#111827] mb-4 font-headline">
              Policy
            </h3>
            <ul className="space-y-3 text-[14px] font-normal">
              {[
                { label: 'Refund Policy', to: '/returns' },
                { label: 'Privacy Policy', to: '/privacy-policy' },
                { label: 'Terms of Service', to: '/terms' },
                { label: 'Shipping Policy', to: '/shipping' },
                { label: 'Returns & Exchange Policy', to: '/return-policy' }
              ].map(item => (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className="group inline-flex items-center gap-2 text-[#374151] hover:text-[#111827] transition-colors"
                  >
                    <ChevronRight className="w-3.5 h-3.5 text-[#374151] flex-shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Contact Information */}
          <div>
            <h3 className="text-[15px] sm:text-[16px] font-bold text-[#111827] mb-4 font-headline">
              Contact Information
            </h3>
            <div className="space-y-3 text-[14px] text-[#374151]">
              <p>
                <span className="font-semibold text-[#111827]">Email: </span>
                <a
                  href={`mailto:${businessConfig.email || 'nsstonechemicals2025@gmail.com'}`}
                  className="hover:text-[#111827] break-all"
                >
                  {businessConfig.email || 'nsstonechemicals2025@gmail.com'}
                </a>
              </p>
              <p>
                <span className="font-semibold text-[#111827]">Phone: </span>
                <a href={businessConfig.phoneTel} className="hover:text-[#111827]">
                  {businessConfig.phone || '+91 97388 93424'}
                </a>
              </p>
              <p>
                <span className="font-semibold text-[#111827]">Website: </span>
                <a
                  href="https://nsstonechemicals.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#111827]"
                >
                  nsstonechemicals.com
                </a>
              </p>
              <div>
                <span className="font-semibold text-[#111827] block mb-1">Address:</span>
                <p className="text-[#4B5563] leading-relaxed">
                  Bangalore, Karnataka, India
                </p>
              </div>
              <p className="pt-1">
                <a
                  href={businessConfig.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#111827] font-semibold hover:underline"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                  <span>Chat on WhatsApp</span>
                </a>
              </p>
            </div>
          </div>
        </div>

        {/* Centered Newsletter / Offers Row matching reference */}
        <div className="pt-2 pb-10 text-center">
          <p className="text-[15px] sm:text-[16px] font-medium text-[#111827] mb-4">
            Get a first peek at New Products, Special Offers, and so much more.
          </p>
          <form
            onSubmit={handleSubscribe}
            className="max-w-[440px] mx-auto w-full h-12 rounded-full bg-white border border-[#9CA3AF] focus-within:border-[#111827] px-5 flex items-center gap-2 transition-colors"
          >
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Email"
              aria-label="Email address for offers"
              className="w-full bg-transparent text-[14px] text-[#111827] placeholder-[#6B7280] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Subscribe"
              className="text-[#4B5563] hover:text-[#111827] p-1 cursor-pointer flex-shrink-0"
            >
              {subscribed ? <Check className="w-4 h-4 text-[#167333]" /> : <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
          {subscribed && (
            <p className="mt-2 text-xs text-[#167333] font-medium">
              Thanks! You&rsquo;re subscribed for updates.
            </p>
          )}
        </div>

        {/* Bottom Copyright Section */}
        <div className="pt-6 border-t border-[#E5E7EB] text-center text-[13.5px] text-[#6B7280]">
          <p>
            © 2026 {businessConfig.companyName}. All Rights Reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
