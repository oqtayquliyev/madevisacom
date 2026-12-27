'use client';
// Portfolio images, always shown whole (scaled to fit, never cropped). Clicking one opens a full-screen viewer with
// previous / next arrows (and ← → Esc on the keyboard).
import { useCallback, useEffect, useState } from 'react';

function Viewer({ ids, start, name, onClose }: { ids: string[]; start: number; name: string; onClose: () => void }) {
  const [i, setI] = useState(start);
  const n = ids.length;
  const go = useCallback((d: number) => setI((x) => (x + d + n) % n), [n]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    document.addEventListener('keydown', key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', key);
      document.body.style.overflow = prev;
    };
  }, [go, onClose]);
  return (
    <div className="pg-view" role="dialog" aria-modal="true" aria-label={`${name}: portfolio image ${i + 1} of ${n}`} onClick={onClose}>
      <button type="button" className="pg-x" onClick={onClose} aria-label="Close">
        ×
      </button>
      {n > 1 ? (
        <button
          type="button"
          className="pg-nav pg-prev"
          aria-label="Previous image"
          onClick={(e) => {
            e.stopPropagation();
            go(-1);
          }}
        >
          ‹
        </button>
      ) : null}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={ids[i]} src={`/api/uploads/${ids[i]}`} alt={`${name} portfolio ${i + 1}`} onClick={(e) => e.stopPropagation()} />
      {n > 1 ? (
        <button
          type="button"
          className="pg-nav pg-next"
          aria-label="Next image"
          onClick={(e) => {
            e.stopPropagation();
            go(1);
          }}
        >
          ›
        </button>
      ) : null}
      {n > 1 ? <span className="pg-count">{`${i + 1} / ${n}`}</span> : null}
    </div>
  );
}

/** The large image at the top of a profile; opens the viewer. */
export function PortfolioFeature({ ids, name }: { ids: string[]; name: string }) {
  const [open, setOpen] = useState<number | null>(null);
  if (!ids.length) return null;
  return (
    <>
      <button type="button" className="pf-feature-media pg-fit" onClick={() => setOpen(0)} aria-label={`Open ${name}'s portfolio`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/uploads/${ids[0]}`} alt={`${name} portfolio`} />
        {ids.length > 1 ? <span className="pg-more">+{ids.length - 1} more</span> : null}
      </button>
      {open !== null ? <Viewer ids={ids} start={open} name={name} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

/** A grid of portfolio thumbnails; each opens the viewer at that image. */
export function PortfolioGrid({ ids, name }: { ids: string[]; name: string }) {
  const [open, setOpen] = useState<number | null>(null);
  if (!ids.length) return null;
  return (
    <>
      <ul className="pf-grid pg-grid">
        {ids.map((id, i) => (
          <li key={id}>
            <button type="button" className="pf-work pg-cell" onClick={() => setOpen(i)} aria-label={`Open portfolio image ${i + 1}`}>
              <span className="pf-thumb pg-fit">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/uploads/${id}`} alt={`Portfolio ${i + 1}`} loading="lazy" />
              </span>
            </button>
          </li>
        ))}
      </ul>
      {open !== null ? <Viewer ids={ids} start={open} name={name} onClose={() => setOpen(null)} /> : null}
    </>
  );
}
