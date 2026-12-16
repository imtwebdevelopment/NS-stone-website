import React, { useState, useEffect } from 'react';
import { X, ChevronRight, Phone, ShieldCheck, User, MessageCircle, Mail } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import businessConfig from '../../config/businessConfig';
import { fetchCategories } from '../../services/api';
import logoImg from '../../assets/logo.png';

export default function MobileMenu({ isOpen, onClose, onOpenAccountModal }) {
  const [categoriesList, setCategoriesList] = useState([]);
  const [searchParams] = useSearchParams();
  const currentCategory = searchParams.get('category') || '';

  useEffect(() => {
    if (isOpen) {
      fetchCategories()
        .then(data => {
          if (Array.isArray(data)) setCategoriesList(data.filter(c => c.isActive !== false));
        })
        .catch(err => console.warn('MobileMenu categories load error:', err));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex lg:hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="relative w-[86vw] max-w-xs bg-white h-[100dvh] shadow-2xl flex flex-col z-10 overflow-y-auto">
        <div className="p-4 border-b border-[#E5E5E5] flex items-center justify-between bg-white text-[#222222]">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={logoImg}
              alt={businessConfig.companyName}
              className="h-9 w-auto object-contain rounded-md flex-shrink-0"
            />
            <span className="font-headline font-bold text-sm tracking-tight text-[#222222] truncate">
              {businessConfig.companyName}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#555555] hover:text-[#222222] hover:bg-[#F3F4F6] transition-colors cursor-pointer flex-shrink-0"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Customer Account Quick Link */}
        <div className="p-3.5 bg-[#F7F7F7] border-b border-[#E5E5E5]">
          <button
            onClick={() => {
              onClose();
              if (onOpenAccountModal) onOpenAccountModal();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 bg-white rounded-lg border border-[#E5E5E5] text-left hover:border-[#2F941B] transition-colors cursor-pointer"
          >
            <User className="w-4 h-4 text-[#2F941B]" />
            <div>
              <span className="text-xs font-bold text-[#222222] block leading-none">
                My Account
              </span>
              <span className="text-[11px] text-[#777777] block leading-tight mt-0.5">
                Sign In / Register
              </span>
            </div>
          </button>
        </div>

        <div className="flex-1 py-3">
          <div className="px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-[#777777]">
            Categories
          </div>
          <nav className="space-y-0.5 px-2">
            {/* All Products */}
            <Link
              to="/products"
              onClick={onClose}
              className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                !currentCategory ? 'bg-[#EAF6E9] text-[#2F941B] font-bold' : 'text-[#222222] hover:bg-[#F7F7F7]'
              }`}
            >
              <span>All Products</span>
              <ChevronRight className="w-4 h-4 flex-shrink-0" />
            </Link>

            {/* Dynamic Categories */}
            {categoriesList.map(cat => {
              const catSlug = cat.slug || encodeURIComponent(cat.name);
              const isActive = currentCategory === cat.slug || currentCategory === cat.name;

              return (
                <Link
                  key={cat._id || cat.slug}
                  to={`/products?category=${catSlug}`}
                  onClick={onClose}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive ? 'bg-[#EAF6E9] text-[#2F941B] font-bold' : 'text-[#222222] hover:bg-[#F7F7F7]'
                  }`}
                >
                  <span className="truncate pr-2">{cat.name}</span>
                  <ChevronRight className="w-4 h-4 flex-shrink-0" />
                </Link>
              );
            })}

            <div className="pt-3 pb-1 px-2 text-[11px] font-bold uppercase tracking-wider text-[#777777]">
              Quick Links
            </div>
            {[
              { label: 'Track Order', to: '/track-order' },
              { label: 'Price Lists', to: '/pages/price-lists' },
              { label: 'About Us', to: '/about' },
              { label: 'FAQs', to: '/faq' },
              { label: 'Contact Us', to: '/contact' }
            ].map(item => (
              <Link
                key={item.to}
                to={item.to}
                onClick={onClose}
                className="flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-[#222222] hover:bg-[#F7F7F7] transition-colors"
              >
                <span>{item.label}</span>
                <ChevronRight className="w-4 h-4 flex-shrink-0" />
              </Link>
            ))}
          </nav>
        </div>

        {/* Support & Official Contact actions */}
        <div className="p-4 border-t border-neutral-200 bg-neutral-50 text-xs text-neutral-600 space-y-3">
          <a
            href={businessConfig.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 bg-[#25D366] text-white py-2.5 rounded-lg font-bold text-xs shadow-xs"
          >
            <MessageCircle className="w-4 h-4 fill-white" />
            <span>Chat on WhatsApp</span>
          </a>

          <div className="flex items-center gap-2 text-emerald-800 font-semibold">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>100% Genuine Certified Products</span>
          </div>

          <div className="pt-2 border-t border-neutral-200 space-y-1.5 text-[11px]">
            <a
              href={businessConfig.phoneTel}
              className="flex items-center gap-2 font-semibold text-neutral-900 hover:text-black"
            >
              <Phone className="w-3.5 h-3.5 text-amber-700" />
              <span>{businessConfig.phone}</span>
            </a>
            <a
              href={businessConfig.emailMailto}
              className="flex items-center gap-2 text-neutral-700 hover:text-black"
            >
              <Mail className="w-3.5 h-3.5 text-amber-700" />
              <span className="truncate">{businessConfig.email}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
