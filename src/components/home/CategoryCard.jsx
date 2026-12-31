import React from 'react';
import { Link } from 'react-router-dom';
import { Layers } from 'lucide-react';

export default function CategoryCard({ category }) {
  const { name, slug, image } = category;
  const targetCategory = slug || name;

  return (
    <Link
      to={`/products?category=${encodeURIComponent(targetCategory)}`}
      className="group flex flex-col items-center text-center w-full max-w-[278px] mx-auto"
    >
      {/* Square Image Container matching reference UI & icy-blue tint */}
      <div className="w-full aspect-square bg-[#F3F8FC] rounded-[10px] sm:rounded-[16px] border border-[#C5DFF5] p-1.5 sm:p-5 lg:p-6 flex items-center justify-center overflow-hidden transition-colors duration-200 group-hover:border-[#93C5FD]">
        {image ? (
          <img
            src={image}
            alt={name}
            className="w-full h-full object-contain transition-transform duration-300 ease-out group-hover:scale-106"
            loading="lazy"
            onError={(e) => {
              e.target.style.display = 'none';
              e.target.parentElement.innerHTML = '<div class="w-full h-full flex items-center justify-center"><svg class="w-6 h-6 sm:w-8 sm:h-8 text-neutral-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg></div>';
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Layers className="w-6 h-6 sm:w-10 sm:h-10 text-neutral-300" aria-label="No category image" />
          </div>
        )}
      </div>

      {/* Category Name directly underneath */}
      <span className="mt-1.5 sm:mt-3 font-body font-medium text-[11px] sm:text-[15px] lg:text-[16px] text-[#374151] group-hover:text-[#111827] leading-[1.25] sm:leading-snug line-clamp-3 sm:line-clamp-2 px-0 sm:px-1 break-words">
        {name}
      </span>
    </Link>
  );
}
