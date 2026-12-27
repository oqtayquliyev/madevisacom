'use client';
import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    turnstile?: { render: (el: HTMLElement, opts: { sitekey: string; theme?: string }) => string };
  }
}

/** Cloudflare's human check. Renders nothing when no site key is configured (local development). */
export function Turnstile({ siteKey }: { siteKey: string | null }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!siteKey || !box.current) return;
    const el = box.current;
    const draw = () => {
      if (window.turnstile && !el.dataset.done) {
        el.dataset.done = '1';
        window.turnstile.render(el, { sitekey: siteKey, theme: 'auto' });
      }
    };
    if (window.turnstile) return draw();
    let s = document.querySelector<HTMLScriptElement>('script[data-turnstile]');
    if (!s) {
      s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true;
      s.dataset.turnstile = '1';
      document.head.appendChild(s);
    }
    s.addEventListener('load', draw);
    return () => s?.removeEventListener('load', draw);
  }, [siteKey]);
  if (!siteKey) return null;
  return <div ref={box} style={{ marginTop: 16, minHeight: 65 }} aria-label="Human check" />;
}
