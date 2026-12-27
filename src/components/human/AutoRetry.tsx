'use client';
// Reloads the current view a few times on its own (after 3, 6, 9 s) before asking the person to retry.
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const KEY = 'hx-retry';
const MAX = 3;

export function AutoRetry() {
  const router = useRouter();
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    let n = 0;
    try {
      const raw = JSON.parse(sessionStorage.getItem(KEY) || 'null') as { url: string; n: number; at: number } | null;
      if (raw && raw.url === location.href && Date.now() - raw.at < 60_000) n = raw.n;
    } catch {
      /* storage unavailable */
    }
    if (n >= MAX) {
      setLeft(-1);
      return;
    }
    const wait = 3 * (n + 1);
    setLeft(wait);
    const tick = setInterval(() => setLeft((s) => (s && s > 1 ? s - 1 : s)), 1000);
    const t = setTimeout(() => {
      try {
        sessionStorage.setItem(KEY, JSON.stringify({ url: location.href, n: n + 1, at: Date.now() }));
      } catch {
        /* ignore */
      }
      router.refresh();
    }, wait * 1000);
    return () => {
      clearTimeout(t);
      clearInterval(tick);
    };
  }, [router]);
  if (left === null) return <span>Retrying in a moment.</span>;
  if (left < 0) return <span>This is taking longer than usual. Try again in a minute.</span>;
  return <span>Retrying automatically in {left} s.</span>;
}
