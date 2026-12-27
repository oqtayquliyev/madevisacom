'use client';
// A thin progress bar at the top of the page from the moment an internal link is clicked until the new page shows.
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

export function NavProgress() {
  const path = usePathname();
  const search = useSearchParams();
  const [on, setOn] = useState(false);
  useEffect(() => setOn(false), [path, search]);
  useEffect(() => {
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.('a');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const href = a.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      setOn(true);
    };
    const stop = () => setOn(false);
    document.addEventListener('click', click, true);
    window.addEventListener('popstate', stop);
    return () => {
      document.removeEventListener('click', click, true);
      window.removeEventListener('popstate', stop);
    };
  }, []);
  // Never leave the bar stuck: give up after 25 s.
  useEffect(() => {
    if (!on) return;
    const t = setTimeout(() => setOn(false), 25_000);
    return () => clearTimeout(t);
  }, [on]);
  return <div className={`nav-progress${on ? ' on' : ''}`} aria-hidden="true" />;
}
