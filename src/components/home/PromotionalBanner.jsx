import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import ScrollReveal from '../common/ScrollReveal';
import bannerImage from '../../assets/banner.png';
import banner2Image from '../../assets/banner2.jpg';

export default function PromotionalBanner() {
  return (
    <section className="site-container py-6 sm:py-12 space-y-6 sm:space-y-8">
      <ScrollReveal direction="fade" duration={700}>
        <Link
          to="/products"
          className="block relative w-full rounded-2xl sm:rounded-3xl overflow-hidden shadow-md sm:shadow-[0_8px_30px_rgba(0,0,0,0.12)] border border-neutral-200 bg-white"
          aria-label="Shop All Products"
        >
          <img
            src={bannerImage}
            alt="NS Stone Chemicals Promotional Banner"
            className="w-full h-auto block object-cover"
          />
        </Link>
      </ScrollReveal>

      <ScrollReveal direction="fade" duration={700}>
        <Link
          to="/products"
          className="block relative w-full overflow-hidden"
          aria-label="100% Original Materials Guarantee"
        >
          <img
            src={banner2Image}
            alt="NS Stone Chemicals Guarantee - 100% Original Materials"
            className="w-full h-auto block object-cover"
          />
        </Link>
      </ScrollReveal>
    </section>
  );
}
