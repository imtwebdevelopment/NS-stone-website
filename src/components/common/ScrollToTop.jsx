import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/**
 * ScrollToTop Component
 * Ensures scroll-to-top on every navigation (path, query-string and
 * hash changes alike) unless an anchor hash is present.
 *
 * `location.key` changes on every navigation, including query-only changes
 * such as switching category/subcategory/brand filters on /products
 * (e.g. /products?category=a -> /products?category=b).
 *
 * Browser-native scroll restoration is disabled so that Back/Forward (POP)
 * navigations don't leave the user at a stale scroll position; instead the
 * restored category/subcategory page always opens at its top.
 */
export default function ScrollToTop() {
  const { pathname, search, hash, key } = useLocation();
  const navigationType = useNavigationType();

  // Disable the browser's automatic scroll restoration for SPA history entries
  // so it cannot override our scroll-to-top after Back/Forward navigation.
  useEffect(() => {
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      const previous = window.history.scrollRestoration;
      window.history.scrollRestoration = 'manual';
      return () => {
        window.history.scrollRestoration = previous;
      };
    }
  }, []);

  useEffect(() => {
    if (hash) {
      // If there's a hash anchor like #all-products-section, smoothly scroll to it
      const target = document.querySelector(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }

    // Back/Forward (POP): jump straight to the top so the restored category or
    // subcategory listing always starts at its heading. New navigations keep
    // the smooth scroll.
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: navigationType === 'POP' ? 'auto' : 'smooth'
    });
  }, [key, pathname, search, hash, navigationType]);

  return null;
}
