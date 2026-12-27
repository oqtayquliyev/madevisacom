'use client';
// Last-resort screen when even the root layout fails (for example the database dropped a connection mid-request).
// It reloads once by itself, since that is almost always enough; after that it offers a button.
import { useEffect } from 'react';

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    try {
      const key = `wm-reload:${location.pathname}`;
      const last = Number(sessionStorage.getItem(key) || 0);
      if (Date.now() - last > 30_000) {
        sessionStorage.setItem(key, String(Date.now()));
        setTimeout(() => location.reload(), 1200);
      }
    } catch {
      /* storage unavailable */
    }
  }, []);
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, sans-serif', display: 'grid', placeItems: 'center', minHeight: '100vh', margin: 0, color: '#111' }}>
        <div style={{ textAlign: 'center', display: 'grid', gap: 12, padding: 24 }}>
          <strong style={{ fontSize: 20 }}>Reconnecting…</strong>
          <span style={{ color: '#666' }}>The page hit a temporary problem and is reloading.</span>
          <span>
            <button onClick={() => (reset(), location.reload())} style={{ padding: '10px 18px', borderRadius: 999, border: 0, background: '#111', color: '#fff', cursor: 'pointer' }}>
              Reload now
            </button>
          </span>
        </div>
      </body>
    </html>
  );
}
