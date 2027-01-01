import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRight,
  Plus,
  Minus,
  Package,
  Truck,
  Tag,
  RotateCcw,
  Headphones
} from 'lucide-react';
import businessConfig from '../config/businessConfig';

const FAQ_CATEGORIES = [
  {
    id: 'ordering-account',
    title: 'Ordering & Account',
    icon: Package,
    items: [
      {
        q: 'How can I place an order on NS Stone Chemicals?',
        a: (
          <ol className="list-decimal pl-5 space-y-1.5">
            <li>Browse our catalog or search for the stone care product, adhesive, or tool you need.</li>
            <li>Select the required variant, size, or color and click <strong>Add to Cart</strong>.</li>
            <li>Open your Shopping Cart, review your items and delivery pincode, and click <strong>Proceed to Order</strong>.</li>
            <li>Complete your shipping details and confirm your order.</li>
          </ol>
        )
      },
      {
        q: 'Do I need to create an account to order?',
        a: (
          <p>
            Yes, signing in or creating an account is required to place an order so you can track your shipments, manage delivery addresses, and view your order history.
          </p>
        )
      },
      {
        q: 'What payment methods do you accept?',
        a: (
          <p>
            We support <strong>Cash on Delivery (COD)</strong> and available checkout payment options shown during order placement. Please check the checkout page for the methods currently enabled for your order.
          </p>
        )
      },
      {
        q: 'Is there a minimum order quantity?',
        a: (
          <p>
            No, there is no minimum order quantity for standard retail purchases. You can order single units or multiple quantities depending on available stock.
          </p>
        )
      },
      {
        q: 'Can I modify or cancel my order after placing it?',
        a: (
          <p>
            If your order has not yet been dispatched, please contact our support team immediately at{' '}
            <a href={businessConfig.phoneTel} className="text-[#2F941B] font-semibold hover:underline">
              {businessConfig.phone}
            </a>{' '}
            or on WhatsApp with your Order ID so we can assist you.
          </p>
        )
      },
      {
        q: 'How can I track my order?',
        a: (
          <p>
            You can track your order anytime using the{' '}
            <Link to="/track-order" className="text-[#2F941B] font-semibold hover:underline">
              Track Order
            </Link>{' '}
            page or from your{' '}
            <Link to="/account" className="text-[#2F941B] font-semibold hover:underline">
              My Account
            </Link>{' '}
            dashboard.
          </p>
        )
      }
    ]
  },
  {
    id: 'delivery-shipping',
    title: 'Delivery & Shipping',
    icon: Truck,
    items: [
      {
        q: 'How long does delivery take in Bangalore?',
        a: (
          <p>
            Delivery timelines depend on your selected delivery pincode and product availability. Enter your pincode in the header or cart to view the estimated delivery window for your area.
          </p>
        )
      },
      {
        q: 'Which areas and pincodes do you deliver to?',
        a: (
          <p>
            We deliver across Bangalore and serviceable pincodes across India. You can verify serviceability for your exact pincode using the location selector in the header.
          </p>
        )
      },
      {
        q: 'What are your delivery hours?',
        a: (
          <p>
            Standard deliveries and customer support operate during business hours ({businessConfig.supportHours}).
          </p>
        )
      },
      {
        q: 'Do you charge delivery fees?',
        a: (
          <p>
            Delivery charges are calculated automatically in your cart and at checkout based on your delivery location and product-wise free-delivery settings. Free delivery applies only when every item in your cart is enabled for free delivery by the seller and each product meets its configured threshold.
          </p>
        )
      },
      {
        q: 'Can I schedule delivery for a specific time?',
        a: (
          <p>
            For specific delivery timing requests, please reach out to our support team on WhatsApp or phone after placing your order with your Order ID.
          </p>
        )
      },
      {
        q: 'Can I change my delivery address after placing an order?',
        a: (
          <p>
            Address changes are only possible before the order is dispatched. Contact us as soon as possible at{' '}
            <a href={businessConfig.phoneTel} className="text-[#2F941B] font-semibold hover:underline">
              {businessConfig.phone}
            </a>{' '}
            for assistance.
          </p>
        )
      }
    ]
  },
  {
    id: 'products-pricing',
    title: 'Products & Pricing',
    icon: Tag,
    items: [
      {
        q: 'What types of stone care products do you offer?',
        a: (
          <p>
            We offer marble and granite polishing materials, tile adhesives, epoxy grouts, stone sealers, cleaners, cutting accessories, machines, and floor covering materials.
          </p>
        )
      },
      {
        q: 'Are your products genuine and original?',
        a: (
          <p>
            Yes, all products sold on NS Stone Chemicals are 100% genuine and sourced directly from authorized brands and distributors.
          </p>
        )
      },
      {
        q: 'How do I select the correct product for my marble or granite?',
        a: (
          <p>
            Each product page includes product highlights, descriptions, and technical specifications. If you need guidance for a specific stone type or surface issue, our team is happy to help via WhatsApp or phone.
          </p>
        )
      },
      {
        q: 'Do product prices include GST?',
        a: (
          <p>
            Yes, all displayed product prices are inclusive of applicable taxes (GST), as noted on the product and checkout pages.
          </p>
        )
      },
      {
        q: 'Do you offer bulk pricing for large orders?',
        a: (
          <p>
            Yes, bulk pricing is available on select products and for project/contractor orders. You can check our{' '}
            <Link to="/pages/price-lists" className="text-[#2F941B] font-semibold hover:underline">
              Price Lists
            </Link>{' '}
            or contact us directly for bulk quotes.
          </p>
        )
      },
      {
        q: 'Where can I find product technical specifications?',
        a: (
          <p>
            Technical specifications, usage instructions, and product details are available inside the expandable sections on each product&apos;s detail page.
          </p>
        )
      },
      {
        q: 'Are different colours and packaging options available?',
        a: (
          <p>
            Yes, many adhesives, grouts, and stone care chemicals come in multiple colours and packaging sizes. Available options are shown as selectable swatches and buttons on the product detail page.
          </p>
        )
      }
    ]
  },
  {
    id: 'returns-refunds',
    title: 'Returns & Refunds',
    icon: RotateCcw,
    items: [
      {
        q: 'What is your return policy?',
        a: (
          <p>
            Please refer to our{' '}
            <Link to="/return-policy" className="text-[#2F941B] font-semibold hover:underline">
              Returns &amp; Exchange Policy
            </Link>{' '}
            page for complete details on eligibility, intact packaging requirements, and return conditions.
          </p>
        )
      },
      {
        q: 'How do I request a product return?',
        a: (
          <p>
            To initiate a return, contact our customer support team via phone or WhatsApp with your Order ID and reason for return.
          </p>
        )
      },
      {
        q: 'Can I return an opened product?',
        a: (
          <p>
            Opened, used, or tampered chemical containers are generally not eligible for return unless the item arrived damaged or defective. See our{' '}
            <Link to="/return-policy" className="text-[#2F941B] font-semibold hover:underline">
              Return Policy
            </Link>{' '}
            for full terms.
          </p>
        )
      },
      {
        q: 'When will I receive my refund?',
        a: (
          <p>
            Once a returned item is received and inspected, refunds are processed according to our{' '}
            <Link to="/return-policy" className="text-[#2F941B] font-semibold hover:underline">
              Refund Policy
            </Link>
            . Contact support for status updates on an active return.
          </p>
        )
      },
      {
        q: 'Can I exchange a product instead of returning it?',
        a: (
          <p>
            Exchanges for eligible unopened items can be arranged by contacting our support team with your Order ID.
          </p>
        )
      },
      {
        q: 'What should I do if I receive a damaged product?',
        a: (
          <p>
            If you receive a damaged or incorrect item, please take clear photos of the package and product and contact us immediately on WhatsApp or at{' '}
            <a href={`mailto:${businessConfig.email}`} className="text-[#2F941B] font-semibold hover:underline">
              {businessConfig.email}
            </a>
            .
          </p>
        )
      }
    ]
  },
  {
    id: 'additional-support',
    title: 'Additional Support',
    icon: Headphones,
    items: [
      {
        q: 'How can I contact NS Stone Chemicals customer support?',
        a: (
          <p>
            You can reach us by phone at{' '}
            <a href={businessConfig.phoneTel} className="text-[#2F941B] font-semibold hover:underline">
              {businessConfig.phone}
            </a>
            , by email at{' '}
            <a href={`mailto:${businessConfig.email}`} className="text-[#2F941B] font-semibold hover:underline">
              {businessConfig.email}
            </a>
            , or via our{' '}
            <Link to="/contact" className="text-[#2F941B] font-semibold hover:underline">
              Contact Us
            </Link>{' '}
            page.
          </p>
        )
      },
      {
        q: 'Do you provide product recommendations?',
        a: (
          <p>
            Yes, our team can help recommend the right polishing material, sealer, or adhesive based on your stone type and project requirements.
          </p>
        )
      },
      {
        q: 'Can I get technical assistance before purchasing?',
        a: (
          <p>
            Yes, you can contact us via WhatsApp or phone before placing an order for application guidance and product compatibility questions.
          </p>
        )
      },
      {
        q: 'Do you provide bulk order assistance?',
        a: (
          <p>
            Yes, contractors, builders, and bulk buyers can contact our team directly for quantity availability, bulk pricing, and dispatch coordination.
          </p>
        )
      },
      {
        q: 'How can I contact you through WhatsApp?',
        a: (
          <p>
            Click{' '}
            <a
              href={businessConfig.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#2F941B] font-semibold hover:underline"
            >
              Chat on WhatsApp
            </a>{' '}
            to message our support team directly.
          </p>
        )
      }
    ]
  }
];

export default function FAQ() {
  // Independent open index per category: { [categoryId]: number | null }
  const [openByCategory, setOpenByCategory] = useState({});

  const toggleQuestion = (categoryId, index) => {
    setOpenByCategory(prev => ({
      ...prev,
      [categoryId]: prev[categoryId] === index ? null : index
    }));
  };

  return (
    <div className="bg-white min-h-screen py-8 sm:py-12 font-body">
      <div className="site-container max-w-4xl">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-[#777777] mb-5 select-none">
          <Link to="/" className="hover:text-[#2F941B] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-4 h-4 text-[#CCCCCC]" />
          <span className="text-[#222222] font-bold">FAQ</span>
        </nav>

        {/* Page Header */}
        <div className="mb-10">
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#222222]">
            Frequently Asked Questions
          </h1>
          <p className="text-sm sm:text-base text-[#666666] mt-2">
            Find answers to common questions about our products, ordering, delivery and support.
          </p>
        </div>

        {/* FAQ Categories */}
        <div className="space-y-8 sm:space-y-10">
          {FAQ_CATEGORIES.map(category => {
            const Icon = category.icon;
            const openIndex = openByCategory[category.id] ?? null;

            return (
              <section key={category.id}>
                {/* Category Heading + Yellow/Gold Divider */}
                <div className="mb-4">
                  <div className="flex items-center gap-2.5 pb-2.5">
                    <Icon className="w-5 h-5 text-[#2F941B] flex-shrink-0" />
                    <h2 className="font-headline text-[21px] sm:text-[23px] font-bold text-[#222222]">
                      {category.title}
                    </h2>
                  </div>
                  <div className="h-[2px] w-full bg-[#FFD000]" />
                </div>

                {/* Accordion Cards */}
                <div className="space-y-3">
                  {category.items.map((item, idx) => {
                    const isOpen = openIndex === idx;
                    return (
                      <div
                        key={idx}
                        className={`rounded-[10px] border transition-colors duration-200 overflow-hidden ${
                          isOpen
                            ? 'border-[#2F941B] bg-white'
                            : 'border-[#E5E5E5] bg-[#F7F7F7] hover:border-[#CCCCCC]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleQuestion(category.id, idx)}
                          aria-expanded={isOpen}
                          className={`w-full px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-4 text-left cursor-pointer transition-colors ${
                            isOpen ? 'bg-[#F7F7F7]' : 'bg-transparent'
                          }`}
                        >
                          <span className="font-semibold text-[15px] sm:text-base text-[#222222] leading-snug">
                            {item.q}
                          </span>
                          <span className="text-[#2F941B] flex-shrink-0">
                            {isOpen ? (
                              <Minus className="w-5 h-5" />
                            ) : (
                              <Plus className="w-5 h-5" />
                            )}
                          </span>
                        </button>

                        {isOpen && (
                          <div className="px-4 py-3.5 sm:px-5 sm:py-4 bg-white border-t border-[#E5E5E5] text-[14px] sm:text-[15px] text-[#444444] leading-[1.6]">
                            {item.a}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
