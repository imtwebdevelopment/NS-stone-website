import React from 'react';
import { Star, CheckCircle, ShieldCheck } from 'lucide-react';
import ScrollReveal from '../common/ScrollReveal';

export default function CustomerReviews() {
  const reviews = [
    {
      id: 1,
      name: 'Rajesh Kumar',
      initials: 'RK',
      rating: 5,
      date: 'May 14, 2026',
      title: 'Excellent Product Quality',
      review: 'Good quality stone polishing materials. The products are useful for professional marble and granite maintenance work.'
    },
    {
      id: 2,
      name: 'Suresh R',
      initials: 'SR',
      rating: 5,
      date: 'May 08, 2026',
      title: 'Reliable Products',
      review: 'Good collection of tile adhesives and stone care products. The ordering experience is simple and convenient.'
    },
    {
      id: 3,
      name: 'Praveen Kumar',
      initials: 'PK',
      rating: 4,
      date: 'Apr 29, 2026',
      title: 'Good Service',
      review: 'Useful construction materials and polishing accessories. Overall, a good shopping experience.'
    },
    {
      id: 4,
      name: 'Arun Kumar',
      initials: 'AK',
      rating: 5,
      date: 'Apr 21, 2026',
      title: 'Quality Materials',
      review: 'Good range of marble and granite cutting accessories. Product selection is convenient.'
    },
    {
      id: 5,
      name: 'Karthik M',
      initials: 'KM',
      rating: 5,
      date: 'Apr 15, 2026',
      title: 'Easy Shopping Experience',
      review: 'The website is easy to navigate and product information is clearly displayed.'
    },
    {
      id: 6,
      name: 'Leo A',
      initials: 'VS',
      rating: 4,
      date: 'Apr 03, 2026',
      title: 'Good Product Collection',
      review: 'A useful collection of stone polishing and construction materials in one place.'
    }
  ];

  const ratingBreakdown = [
    { stars: 5, percent: 84 },
    { stars: 4, percent: 12 },
    { stars: 3, percent: 3 },
    { stars: 2, percent: 1 },
    { stars: 1, percent: 0 }
  ];

  return (
    <section className="py-10 sm:py-16 bg-white border-t border-[#E5E7EB]">
      <div className="site-container">
        
        {/* Section Header */}
        <ScrollReveal direction="up" duration={600} distance={20}>
          <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
            <span className="inline-block font-body text-[11px] font-bold uppercase tracking-wider text-[#167333] bg-[#E8F7EE] px-3 py-1 rounded-full mb-2.5">
              Customer Feedback
            </span>
            <h2 className="font-headline font-bold text-2xl sm:text-3xl lg:text-4xl text-[#111827] tracking-tight">
              What Our Customers Say
            </h2>
            <p className="font-body text-xs sm:text-sm text-[#6B7280] mt-2 leading-relaxed">
              Trusted by professionals for quality stone care products, reliable materials and dependable service.
            </p>
          </div>
        </ScrollReveal>

        {/* Rating Summary Card */}
        <ScrollReveal direction="up" delay={100} duration={600} distance={20}>
          <div className="bg-[#F3F8FC] rounded-2xl border border-[#C5DFF5] p-5 sm:p-7 max-w-3xl mx-auto mb-8 sm:mb-12">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              
              {/* Left: Overall Score */}
              <div className="md:col-span-5 text-center md:text-left md:border-r md:border-[#C5DFF5] md:pr-6">
                <div className="flex items-baseline justify-center md:justify-start gap-2">
                  <span className="font-headline text-4xl sm:text-5xl font-extrabold text-[#111827]">
                    4.8
                  </span>
                  <span className="text-xs sm:text-sm text-[#6B7280] font-medium">/ 5.0</span>
                </div>

                {/* 5 Stars */}
                <div className="flex items-center justify-center md:justify-start gap-1 mt-2 text-amber-500">
                  {[1, 2, 3, 4, 5].map(star => (
                    <Star key={star} className="w-5 h-5 fill-amber-400 text-amber-400" />
                  ))}
                </div>

                <p className="text-xs text-[#4B5563] font-medium mt-2">
                  Based on <strong className="text-[#111827]">120+ Customer Ratings</strong>
                </p>
              </div>

              {/* Right: Star Distribution Bars */}
              <div className="md:col-span-7 space-y-2 text-xs">
                {ratingBreakdown.map(item => (
                  <div key={item.stars} className="flex items-center gap-3">
                    <span className="w-12 text-[#374151] font-semibold flex items-center gap-1 justify-end">
                      <span>{item.stars}</span>
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-white border border-[#DCE8F5] overflow-hidden">
                      <div
                        className="h-full bg-[#167333] rounded-full transition-all duration-500"
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                    <span className="w-9 text-right text-[#4B5563] font-mono text-[11px]">
                      {item.percent}%
                    </span>
                  </div>
                ))}
              </div>

            </div>
          </div>
        </ScrollReveal>

        {/* Reviews Grid: 1 col on mobile, 2 on tablet, 3 on desktop */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {reviews.map(item => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-[#E5E7EB] p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:shadow-md hover:border-[#93C5FD] transition-all duration-200 flex flex-col justify-between group"
            >
              <div>
                {/* Header: Avatar, Name, Verified Badge */}
                <div className="flex items-center justify-between mb-3 gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-[#EAF3FA] text-[#0071CE] font-headline font-bold text-xs flex items-center justify-center flex-shrink-0 border border-[#BFDBFE]">
                      {item.initials}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-headline font-bold text-sm text-[#111827] truncate leading-tight">
                        {item.name}
                      </h4>
                      <span className="text-[11px] text-[#6B7280] block mt-0.5">
                        {item.date}
                      </span>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#167333] bg-[#E8F7EE] border border-[#BBF7D0] px-2.5 py-0.5 rounded-full flex-shrink-0">
                    <CheckCircle className="w-3 h-3 text-[#167333]" />
                    <span>Verified Review</span>
                  </span>
                </div>

                {/* Star Rating */}
                <div className="flex items-center gap-1 mb-2">
                  {[1, 2, 3, 4, 5].map(starIndex => (
                    <Star
                      key={starIndex}
                      className={`w-3.5 h-3.5 ${
                        starIndex <= item.rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'fill-neutral-200 text-neutral-300'
                      }`}
                    />
                  ))}
                  <span className="ml-1 text-[11px] font-bold text-[#111827] font-body">
                    {item.rating}.0
                  </span>
                </div>

                {/* Review Title */}
                <h5 className="font-headline font-bold text-[14.5px] text-[#111827] mb-1.5 leading-snug">
                  {item.title}
                </h5>

                {/* Review Body */}
                <p className="font-body text-xs sm:text-[13.5px] text-[#4B5563] leading-relaxed">
                  &ldquo;{item.review}&rdquo;
                </p>
              </div>

              {/* Bottom Subtle Trust Note */}
              <div className="mt-4 pt-3 border-t border-[#F1F5F9] flex items-center justify-between text-[11px] text-[#6B7280]">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#167333]" />
                  <span>Stone Care Customer</span>
                </span>
                <span className="font-medium text-[#4B5563]">Bangalore, IN</span>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
