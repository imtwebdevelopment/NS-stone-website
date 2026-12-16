import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import ScrollReveal from '../common/ScrollReveal';
import bannerImage from '../../assets/banner.png';

export default function PromotionalBanner() {
  return (
    <section className="site-container py-6 sm:py-12">
      <ScrollReveal direction="fade" duration={700}>
        <div className="relative w-full rounded-2xl sm:rounded-3xl overflow-hidden shadow-md sm:shadow-[0_8px_30px_rgba(0,0,0,0.12)] border border-neutral-200 bg-white">
          
          {/* Desktop & Tablet Background Image */}
          <div
            className="hidden md:block absolute inset-0 bg-cover bg-no-repeat bg-right"
            style={{
              backgroundImage: `url(${bannerImage})`
            }}
          />

          {/* Mobile Layout (< 768px): HomeRun-style compact landscape banner */}
          <div
            className="md:hidden relative w-full aspect-[2.25/1] min-h-[155px] max-h-[190px] flex items-center overflow-hidden bg-cover bg-[position:85%_center] bg-no-repeat rounded-2xl"
            style={{
              backgroundImage: `url(${bannerImage})`
            }}
          >
            {/* Compact Left Text & CTA Section */}
            <div className="relative z-10 w-[68%] p-3.5 xs:p-4 flex flex-col justify-center space-y-2">
              <span className="inline-flex items-center self-start gap-1 bg-[#FFD000] text-[#222222] px-2.5 py-0.5 rounded-full font-body text-[9px] font-bold tracking-wider uppercase shadow-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-[#2F941B]" />
                PREMIUM STONE CARE PRODUCTS
              </span>

              <h2 className="font-headline font-bold text-[14px] xs:text-[15px] text-[#171717] tracking-tight leading-tight">
                Premium Stone Care &amp; Surface Solutions
              </h2>

              <p className="hidden md:block font-body text-[10px] xs:text-[11px] text-[#222222] font-medium leading-snug">
                Explore premium marble and granite polishing materials, adhesives, sealers, cleaners and professional tools from trusted brands.
              </p>

              <div className="flex items-center gap-1.5 pt-0.5">
                <Link
                  to="/products"
                  className="bg-[#328F1B] hover:bg-[#287515] text-white font-body font-semibold text-[10px] px-2.5 py-1.5 rounded-md inline-flex items-center justify-center gap-1 shadow-sm active:scale-98 whitespace-nowrap"
                >
                  <span>Shop All Products</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>

                <a
                  href="#shop-by-category-section"
                  className="bg-[#FFD500] hover:bg-[#F2C400] text-[#222222] font-body font-semibold text-[10px] px-2 py-1.5 rounded-md shadow-sm transition-colors whitespace-nowrap"
                >
                  Explore Categories
                </a>
              </div>
            </div>
          </div>

          {/* Desktop & Tablet Overlay (>= 768px): Text on Left, Products on Right */}
          <div className="hidden md:flex relative z-10 w-full p-8 lg:p-14 min-h-[440px] lg:min-h-[480px] items-center">
            <div className="max-w-lg lg:max-w-[540px] flex flex-col justify-center space-y-4 lg:space-y-5">
              
              {/* Badge */}
              <ScrollReveal direction="up" delay={100} duration={600} distance={15}>
                <span className="inline-flex items-center gap-1.5 bg-[#FFD000] text-[#222222] px-3.5 py-1 rounded-full font-body text-[11px] font-bold tracking-wider uppercase shadow-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2F941B]" />
                  PREMIUM STONE CARE PRODUCTS
                </span>
              </ScrollReveal>

              {/* Main Heading */}
              <ScrollReveal direction="up" delay={200} duration={600} distance={20}>
                <h2 className="font-headline font-bold text-3xl lg:text-[42px] text-[#171717] tracking-tight leading-[1.14]">
                  Premium Stone Care &amp;<br />Surface Solutions
                </h2>
              </ScrollReveal>

              {/* Description */}
              <ScrollReveal direction="up" delay={300} duration={600} distance={20}>
                <p className="font-body text-sm sm:text-base leading-[1.7] max-w-lg">
                  <span className="inline bg-[#FFD500] text-[#222222] font-medium px-2.5 py-1 rounded-sm box-decoration-clone">
                    Explore premium marble and granite polishing materials, adhesives, sealers, cleaners and professional tools from trusted brands.
                  </span>
                </p>
              </ScrollReveal>

              {/* Action Buttons */}
              <ScrollReveal direction="up" delay={400} duration={600} distance={20}>
                <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-1 sm:pt-2">
                  {/* Button 1: Shop All Products */}
                  <Link
                    to="/products"
                    className="bg-[#328F1B] hover:bg-[#287515] text-white font-body font-semibold text-sm px-6 py-3 rounded-lg inline-flex items-center gap-2 shadow-sm hover:shadow-md transition-all active:scale-[0.98]"
                  >
                    <span>Shop All Products</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  {/* Button 2: Explore Categories */}
                  <a
                    href="#shop-by-category-section"
                    className="bg-[#FFD500] hover:bg-[#F2C400] text-[#222222] font-body font-semibold text-sm px-5 py-3 rounded-lg shadow-sm hover:shadow-md transition-all active:scale-[0.98]"
                  >
                    Explore Categories
                  </a>
                </div>
              </ScrollReveal>

            </div>
          </div>

        </div>
      </ScrollReveal>
    </section>
  );
}
