import React from 'react';
import { Phone } from 'lucide-react';
import businessConfig from '../../config/businessConfig';

const WHATSAPP_MESSAGE = encodeURIComponent(
  'Hello, I visited your website and would like to know more about your products.'
);

export default function FloatingContactButtons() {
  const whatsappHref = `${businessConfig.whatsappUrl}?text=${WHATSAPP_MESSAGE}`;

  return (
    <div
      className="fixed right-3 sm:right-6 z-40 flex flex-col items-center gap-2.5 sm:gap-3"
      style={{ bottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))' }}
    >
      {/* Call Button */}
      <a
        href={businessConfig.phoneTel}
        aria-label="Call Us"
        title="Call Us"
        className="group relative w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#16803C] hover:bg-[#126830] text-white shadow-lg hover:shadow-xl flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#16803C]/50"
      >
        <Phone className="w-5 h-5 sm:w-5.5 sm:h-5.5" />
        <span className="hidden sm:block pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute right-14 bg-neutral-900 text-white text-xs font-medium px-2.5 py-1 rounded-md whitespace-nowrap shadow-md">
          Call Us
        </span>
      </a>

      {/* WhatsApp Button */}
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        title="Chat on WhatsApp"
        className="group relative w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#25D366] hover:bg-[#20BD5A] text-white shadow-lg hover:shadow-xl flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#25D366]/50"
      >
        <svg
          viewBox="0 0 32 32"
          fill="currentColor"
          className="w-5 h-5 sm:w-6 sm:h-6"
          aria-hidden="true"
        >
          <path d="M16.002 2.667C8.64 2.667 2.667 8.64 2.667 16.002c0 2.352.615 4.648 1.784 6.672L2.667 29.333l6.832-1.792a13.28 13.28 0 0 0 6.503 1.693h.005c7.36 0 13.333-5.973 13.333-13.335 0-3.562-1.387-6.91-3.906-9.43a13.25 13.25 0 0 0-9.432-3.802zm7.78 18.893c-.33.928-1.923 1.773-2.648 1.883-.68.102-1.54.145-2.487-.156-.573-.182-1.309-.425-2.253-.832-3.964-1.712-6.553-5.702-6.752-5.967-.198-.265-1.613-2.147-1.613-4.095 0-1.948 1.021-2.906 1.383-3.302.363-.396.792-.495 1.056-.495.264 0 .528.003.759.014.244.012.57-.093.892.68.33.793 1.122 2.74 1.221 2.938.099.198.165.43.033.694-.132.265-.198.43-.396.66-.198.232-.417.517-.594.694-.198.198-.404.413-.174.81.231.396 1.028 1.696 2.208 2.747 1.517 1.353 2.796 1.772 3.192 1.97.396.198.627.165.858-.099.231-.264.99-1.156 1.254-1.552.264-.396.528-.33.891-.198.363.132 2.31 1.09 2.706 1.288.396.198.66.297.759.462.099.165.099.958-.231 1.886z" />
        </svg>
        <span className="hidden sm:block pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute right-14 bg-neutral-900 text-white text-xs font-medium px-2.5 py-1 rounded-md whitespace-nowrap shadow-md">
          Chat on WhatsApp
        </span>
      </a>
    </div>
  );
}
