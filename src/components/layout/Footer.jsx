import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, Globe, MessageCircle, MapPin, ChevronRight } from 'lucide-react';
import businessConfig from '../../config/businessConfig';
import logoImg from '../../assets/logo.png';

export default function Footer() {
  return (
    <footer className="w-full bg-white text-[#666666] border-t border-[#E5E5E5] pt-12 sm:pt-16 pb-8 font-body">
      <div className="site-container">
        {/* Four-Column Footer Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10 pb-10 sm:pb-12">
          
          {/* Column 1: Company Branding */}
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5 group">
              <img
                src={logoImg}
                alt={businessConfig.companyName}
                className="h-11 w-11 object-contain rounded-md"
              />
              <div>
                <span className="font-headline font-bold text-lg text-[#222222] block leading-tight group-hover:text-[#2F941B] transition-colors">
                  {businessConfig.companyName}
                </span>
                <span className="text-[10px] uppercase tracking-wider text-[#777777] font-semibold block">
                  {businessConfig.tagline}
                </span>
              </div>
            </Link>
            <p className="text-[14px] sm:text-[15px] text-[#666666] leading-relaxed">
              Your trusted source for authentic marble &amp; granite polishing materials, tile adhesives, epoxy grouts, sealers, and professional stone care tools.
            </p>
          </div>

          {/* Column 2: Company */}
          <div>
            <h3 className="text-[21px] sm:text-[22px] font-semibold text-[#222222] mb-4 font-headline">
              Company
            </h3>
            <ul className="space-y-2.5 text-[15px] font-normal">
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
                    className="group flex items-center gap-1.5 text-[#666666] hover:text-[#2F941B] transition-colors py-0.5"
                  >
                    <ChevronRight className="w-4 h-4 text-[#999999] group-hover:text-[#2F941B] transition-colors flex-shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Policy */}
          <div>
            <h3 className="text-[21px] sm:text-[22px] font-semibold text-[#222222] mb-4 font-headline">
              Policy
            </h3>
            <ul className="space-y-2.5 text-[15px] font-normal">
              <li>
                <Link to="/returns" className="text-[#666666] hover:text-[#2F941B] transition-colors">
                  Refund Policy
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="text-[#666666] hover:text-[#2F941B] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-[#666666] hover:text-[#2F941B] transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/shipping" className="text-[#666666] hover:text-[#2F941B] transition-colors">
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link to="/return-policy" className="text-[#666666] hover:text-[#2F941B] transition-colors">
                  Returns &amp; Exchange Policy
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Contact Information */}
          <div>
            <h3 className="text-[21px] sm:text-[22px] font-semibold text-[#222222] mb-4 font-headline">
              Contact Information
            </h3>
            <ul className="space-y-3 text-[15px] font-normal">
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#2F941B] mt-1 flex-shrink-0" />
                <a
                  href={`mailto:${businessConfig.email || 'nsstonechemicals2025@gmail.com'}`}
                  className="text-[#666666] hover:text-[#2F941B] transition-colors break-all"
                >
                  {businessConfig.email || 'nsstonechemicals2025@gmail.com'}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#2F941B] flex-shrink-0" />
                <a
                  href={businessConfig.phoneTel}
                  className="text-[#666666] hover:text-[#2F941B] transition-colors"
                >
                  {businessConfig.phone || '+91 97388 93424'}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Globe className="w-4 h-4 text-[#2F941B] flex-shrink-0" />
                <a
                  href="https://nsstonechemicals.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#666666] hover:text-[#2F941B] transition-colors"
                >
                  nsstonechemicals.com
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#2F941B] mt-1 flex-shrink-0" />
                <span className="text-[#666666]">
                  Bangalore, Karnataka, India
                </span>
              </li>
              <li className="pt-1">
                <a
                  href={businessConfig.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-[#2F941B] hover:text-[#167333] font-semibold text-[15px] transition-colors"
                >
                  <MessageCircle className="w-4 h-4 fill-[#2F941B] text-white" />
                  <span>Chat on WhatsApp</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Section */}
        <div className="pt-6 border-t border-[#E5E5E5] text-center text-[14px] text-[#666666]">
          <p>
            © 2026 {businessConfig.companyName}. All Rights Reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
