'use client';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

// ---------- Global Toast Stack (Notification Stack with realistic weight) ----------
export interface ToastItem {
  id: string;
  title: string;
  detail?: string;
  tone?: 'ember' | 'ok';
}

export function pushToast(title: string, detail?: string, tone: 'ember' | 'ok' = 'ember') {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('moth:toast', { detail: { title, detail, tone } }));
}

export function MotionProvider() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const onToast = (e: Event) => {
      const ce = e as CustomEvent<{ title: string; detail?: string; tone?: 'ember' | 'ok' }>;
      const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [{ id, title: ce.detail.title, detail: ce.detail.detail, tone: ce.detail.tone ?? 'ember' }, ...prev].slice(0, 3));
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    };
    window.addEventListener('moth:toast', onToast);

    if (reduced) {
      return () => window.removeEventListener('moth:toast', onToast);
    }

    // Delegated pointer handlers for [data-magnetic], [data-spotlight], and [data-tilt]
    const onMove = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const mag = target.closest<HTMLElement>('[data-magnetic]');
      if (mag) {
        const r = mag.getBoundingClientRect();
        const dx = ((e.clientX - (r.left + r.width / 2)) / Math.max(r.width / 2, 1)) * 6;
        const dy = ((e.clientY - (r.top + r.height / 2)) / Math.max(r.height / 2, 1)) * 4;
        mag.style.setProperty('--mag-x', `${dx.toFixed(2)}px`);
        mag.style.setProperty('--mag-y', `${dy.toFixed(2)}px`);
      }

      const spot = target.closest<HTMLElement>('[data-spotlight]');
      if (spot) {
        const r = spot.getBoundingClientRect();
        spot.style.setProperty('--spot-x', `${(e.clientX - r.left).toFixed(1)}px`);
        spot.style.setProperty('--spot-y', `${(e.clientY - r.top).toFixed(1)}px`);
      }

      const tilt = target.closest<HTMLElement>('[data-tilt]');
      if (tilt) {
        const r = tilt.getBoundingClientRect();
        const px = (e.clientX - r.left) / Math.max(r.width, 1) - 0.5;
        const py = (e.clientY - r.top) / Math.max(r.height, 1) - 0.5;
        tilt.style.setProperty('--tilt-x', `${(-py * 5).toFixed(2)}deg`);
        tilt.style.setProperty('--tilt-y', `${(px * 6).toFixed(2)}deg`);
        tilt.style.setProperty('--tilt-lift', '-2px');
        tilt.style.setProperty('--tilt-sx', `${(-px * 16).toFixed(1)}px`);
        tilt.style.setProperty('--tilt-sy', `${(14 - py * 10).toFixed(1)}px`);
      }
    };

    const onOut = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const related = e.relatedTarget as HTMLElement | null;
      if (!target) return;

      const mag = target.closest<HTMLElement>('[data-magnetic]');
      if (mag && (!related || !mag.contains(related))) {
        mag.style.setProperty('--mag-x', '0px');
        mag.style.setProperty('--mag-y', '0px');
      }

      const tilt = target.closest<HTMLElement>('[data-tilt]');
      if (tilt && (!related || !tilt.contains(related))) {
        tilt.style.setProperty('--tilt-x', '0deg');
        tilt.style.setProperty('--tilt-y', '0deg');
        tilt.style.setProperty('--tilt-lift', '0px');
        tilt.style.setProperty('--tilt-sx', '0px');
        tilt.style.setProperty('--tilt-sy', '12px');
      }
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerout', onOut, { passive: true });
    return () => {
      window.removeEventListener('moth:toast', onToast);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerout', onOut);
    };
  }, []);

  if (!toasts.length) return null;
  return (
    <div className="m-toast-stack" role="status" aria-live="polite">
      {toasts.map((t, idx) => (
        <div key={t.id} className="m-toast" data-age={idx} data-tone={t.tone ?? 'ember'}>
          <span className="m-toast-accent" aria-hidden="true" />
          <div style={{ flex: 1 }}>
            <div className="m-toast-title">{t.title}</div>
            {t.detail ? <div className="m-toast-detail">{t.detail}</div> : null}
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------- Counter Roll (mechanical odometer wheels) ----------
export function CounterRoll({ value, suffix = '' }: { value: number; suffix?: string }) {
  const formatted = value.toLocaleString('en-US');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <span className="m-counter" aria-label={`${formatted}${suffix}`}>
      {formatted.split('').map((ch, i) => {
        if (!/\d/.test(ch)) {
          return (
            <span key={`sep-${i}`} aria-hidden="true">
              {ch}
            </span>
          );
        }
        const digit = Number(ch);
        return (
          <span key={`d-${i}`} className="m-digit-col" aria-hidden="true">
            <span
              className="m-digit-strip"
              style={{
                transform: `translateY(-${mounted ? digit * 1.1 : 0}em)`,
                transitionDelay: `${i * 45}ms`,
              }}
            >
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                <span key={n}>{n}</span>
              ))}
            </span>
          </span>
        );
      })}
      {suffix ? <span aria-hidden="true">{suffix}</span> : null}
    </span>
  );
}

// ---------- Text Scramble Reveal ----------
const SCRAMBLE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
export function ScrambleText({ text, className }: { text: string; className?: string }) {
  const [shown, setShown] = useState(text);

  useEffect(() => {
    if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setShown(text);
      return;
    }
    let frame = 0;
    const total = 14;
    const id = window.setInterval(() => {
      frame += 1;
      const revealCount = Math.floor((frame / total) * text.length);
      const next = text
        .split('')
        .map((c, idx) => {
          if (c === ' ' || c === '·' || idx < revealCount) return c;
          return SCRAMBLE_CHARS[(idx + frame * 3) % SCRAMBLE_CHARS.length];
        })
        .join('');
      setShown(next);
      if (frame >= total) {
        setShown(text);
        window.clearInterval(id);
      }
    }, 24);
    return () => window.clearInterval(id);
  }, [text]);

  return <span className={className}>{shown}</span>;
}

// ---------- Liquid Tabs (tab pill glide / liquid navigation) ----------
export interface LiquidTabOption<T extends string> {
  id: T;
  label: string;
  count?: number;
}

export function LiquidTabs<T extends string>({
  options,
  value,
  onChange,
  tone = 'ink',
  ariaLabel,
  className = '',
}: {
  options: LiquidTabOption<T>[];
  value: T;
  onChange: (next: T) => void;
  tone?: 'ink' | 'ember' | 'paper' | 'dark';
  ariaLabel: string;
  className?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pill, setPill] = useState<{ left: number; width: number; ready: boolean }>({ left: 0, width: 0, ready: false });

  const measure = () => {
    const wrap = wrapRef.current;
    const active = btnRefs.current[value];
    if (!wrap || !active) return;
    const wr = wrap.getBoundingClientRect();
    const ar = active.getBoundingClientRect();
    setPill({ left: ar.left - wr.left, width: ar.width, ready: true });
  };

  useLayoutEffect(() => {
    measure();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, options.length]);

  useEffect(() => {
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const toneCls =
    tone === 'ember'
      ? 'm-liquid-tabs--ember'
      : tone === 'paper'
        ? 'm-liquid-tabs--paper'
        : tone === 'dark'
          ? 'm-liquid-tabs--dark'
          : '';

  return (
    <div ref={wrapRef} className={`m-liquid-tabs ${toneCls} ${className}`} role="tablist" aria-label={ariaLabel}>
      {pill.ready ? (
        <span
          className="m-liquid-pill"
          aria-hidden="true"
          style={{ width: `${pill.width}px`, transform: `translateX(${pill.left}px)` }}
        />
      ) : null}
      {options.map((opt) => (
        <button
          key={opt.id}
          ref={(el) => {
            btnRefs.current[opt.id] = el;
          }}
          type="button"
          role="tab"
          aria-selected={value === opt.id}
          className="m-liquid-tab"
          onClick={() => onChange(opt.id)}
        >
          <span>{opt.label}</span>
          {typeof opt.count === 'number' ? <span className="m-tab-count">{opt.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

// ---------- Squash Toggle ----------
export function SquashToggle({
  checked,
  onChange,
  label,
  offLabel,
  onLabel,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  offLabel?: string;
  onLabel?: string;
}) {
  const [anim, setAnim] = useState<'on' | 'off' | ''>('');

  function toggle() {
    const next = !checked;
    setAnim(next ? 'on' : 'off');
    onChange(next);
  }

  return (
    <button type="button" role="switch" aria-checked={checked} data-anim={anim} className="m-toggle" onClick={toggle}>
      {offLabel ? <span style={{ fontSize: '0.84rem', fontWeight: checked ? 500 : 700, color: checked ? 'var(--muted)' : 'var(--ink)' }}>{offLabel}</span> : null}
      <span className="m-toggle-track" aria-hidden="true">
        <span className="m-toggle-knob" />
      </span>
      {onLabel ? <span style={{ fontSize: '0.84rem', fontWeight: checked ? 700 : 500, color: checked ? 'var(--ink)' : 'var(--muted)' }}>{onLabel}</span> : null}
      {label ? <span>{label}</span> : null}
    </button>
  );
}

// ---------- Hold to Confirm (drains back if released early) ----------
export function HoldConfirmButton({
  onConfirm,
  label = 'Hold to remove',
  holdingLabel = 'Keep holding…',
  durationMs = 750,
  className = 'btn btn-sm',
  title,
}: {
  onConfirm: () => void;
  label?: string;
  holdingLabel?: string;
  durationMs?: number;
  className?: string;
  title?: string;
}) {
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const doneRef = useRef(false);

  const stop = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setHolding(false);
    if (!doneRef.current) setProgress(0);
  };

  const start = () => {
    doneRef.current = false;
    setHolding(true);
    startRef.current = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - startRef.current) / durationMs);
      setProgress(p);
      if (p >= 1) {
        doneRef.current = true;
        setHolding(false);
        setProgress(0);
        onConfirm();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  return (
    <button
      type="button"
      className={`m-hold ${className}`}
      data-draining={holding ? '0' : '1'}
      style={{ ['--hold-p' as string]: String(progress) }}
      title={title ?? 'Press and hold to confirm'}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onConfirm();
        }
      }}
    >
      <span className="m-hold-fill" aria-hidden="true" />
      <span className="m-hold-label">{holding ? holdingLabel : label}</span>
    </button>
  );
}

// ---------- Liquid Heart Bookmark ----------
export function LiquidHeartButton({
  storageKey,
  itemLabel,
  onToggle,
}: {
  storageKey: string;
  itemLabel: string;
  onToggle?: (saved: boolean) => void;
}) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      setSaved(window.localStorage.getItem(`moth:fav:${storageKey}`) === '1');
    } catch {
      /* ignore */
    }
  }, [storageKey]);

  function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const next = !saved;
    setSaved(next);
    try {
      if (next) window.localStorage.setItem(`moth:fav:${storageKey}`, '1');
      else window.localStorage.removeItem(`moth:fav:${storageKey}`);
    } catch {
      /* ignore */
    }
    pushToast(next ? `Saved ${itemLabel}` : `Removed ${itemLabel}`, next ? 'Bookmarked in your workspace.' : undefined, next ? 'ok' : 'ember');
    onToggle?.(next);
  }

  const clipId = `hclip-${storageKey.replace(/[^a-z0-9]/gi, '')}`;
  return (
    <button
      type="button"
      className="m-heart"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${itemLabel} from saved` : `Save ${itemLabel}`}
      onClick={toggle}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
        <defs>
          <clipPath id={clipId}>
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          <rect
            className="m-heart-fill"
            x="0"
            y="0"
            width="24"
            height="24"
            fill="currentColor"
            style={{ transform: saved ? 'scaleY(1)' : 'scaleY(0)' }}
          />
        </g>
        <path
          d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

// ---------- Morphing Checkbox ----------
export function MorphCheckbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: ReactNode;
}) {
  return (
    <label className="m-check" data-checked={checked ? '1' : '0'}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
      />
      <span className="m-check-box" aria-hidden="true">
        <svg width="13" height="13" viewBox="0 0 16 16">
          <path className="m-check-tick" d="M3.2 8.4L6.6 11.8L13 4.6" />
        </svg>
      </span>
      <span>{label}</span>
    </label>
  );
}

// ---------- 3D Flip Card ----------
export function FlipCard({
  front,
  back,
  className = '',
}: {
  front: ReactNode;
  back: ReactNode;
  className?: string;
}) {
  const [flipped, setFlipped] = useState(false);
  return (
    <div
      className={`m-flip ${className}`}
      data-flipped={flipped ? '1' : '0'}
      role="button"
      tabIndex={0}
      aria-pressed={flipped}
      onClick={() => setFlipped((v) => !v)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setFlipped((v) => !v);
        }
      }}
    >
      <div className="m-flip-inner">
        <div className="m-flip-face">{front}</div>
        <div className="m-flip-face m-flip-back">{back}</div>
      </div>
    </div>
  );
}
