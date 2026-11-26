import { useEffect, useLayoutEffect } from 'react';

/**
 * Universal Scroll-to-Top utility for Bharat E-Waste Hub
 * Prevents the browser from maintaining scroll position across logins, tab switches,
 * or role changes, ensuring the top header/banner is immediately and cleanly visible in each and every case.
 */
export function forceScrollToTop(): void {
  if (typeof window === 'undefined') return;

  try {
    // 1. Disable browser scroll restoration so navigating/rendering doesn't push down
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    // 2. Unfocus any active element (e.g. submitted button or clicked card)
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    // 3. Immediate instant scroll reset across window and containers
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;

    const root = document.getElementById('root');
    if (root) root.scrollTop = 0;

    const main = document.querySelector('main');
    if (main) main.scrollTop = 0;

    // 4. Double-tick in animation frame and timeouts to beat any async layout reflow
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      if (document.documentElement) document.documentElement.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
      if (root) root.scrollTop = 0;
      if (main) main.scrollTop = 0;
    });

    setTimeout(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      if (document.documentElement) document.documentElement.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
    }, 25);

    setTimeout(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      if (document.documentElement) document.documentElement.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
    }, 100);

    setTimeout(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      if (document.documentElement) document.documentElement.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
    }, 250);
  } catch (err) {
    console.warn('Scroll reset encountered non-critical error:', err);
  }
}

/**
 * React hook to enforce scroll-to-top on component mount and on dependency change
 */
export function useScrollToTop(deps: React.DependencyList = []): void {
  useLayoutEffect(() => {
    forceScrollToTop();
  }, deps);

  useEffect(() => {
    forceScrollToTop();
  }, deps);
}
