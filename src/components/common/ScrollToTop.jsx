import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * ScrollToTop Component
 * Ensures smooth scroll-to-top on every navigation (path, query-string and
 * hash changes alike) unless an anchor hash is present.
 *
 * `location.key` changes on every navigation, including query-only changes
 * such as switching category/subcategory/brand filters on /products
 * (e.g. /products?category=a -> /products?category=b), which don't change
 * the pathname and therefore used to leave the user scrolled down.
 */
export default function ScrollToTop() {
  const { pathname, search, hash, key } = useLocation();

  useEffect(() => {
    if (hash) {
      // If there's a hash anchor like #all-products-section, smoothly scroll to it
      const target = document.querySelector(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }

    // Otherwise smoothly scroll to top of window
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'smooth'
    });
  }, [key, pathname, search, hash]);

  return null;
}
