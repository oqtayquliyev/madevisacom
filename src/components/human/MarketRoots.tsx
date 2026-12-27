'use client';
// The "roots" view of the current focus: the focus on the left, branch nodes in the middle, and a fan of the
// branch's items on the right. Picking a node switches the fan. Items link to a role, or narrow the market.
import Link from 'next/link';
import { useState } from 'react';
import { HxIcon } from './HxIcon.tsx';

export interface RootItem {
  label: string;
  href: string;
  meta: string;
  tone: 'up' | 'flat' | 'down' | 'spec';
  level: number; // 1–3 filled segments
}
export interface RootNode {
  key: string;
  label: string;
  count: number;
  icon: string;
  items: RootItem[];
}

const W = 1000;
const H = 560;
const TONE: Record<RootItem['tone'], string> = { up: '#3ddc97', flat: '#f5b041', down: '#ff6b6b', spec: '#a78bfa' };

export function MarketRoots({ eyebrow, title, total, nodes, initial }: { eyebrow: string; title: string; total: number; nodes: RootNode[]; initial?: string }) {
  const [sel, setSel] = useState(initial && nodes.some((n) => n.key === initial) ? initial : nodes[0]?.key);
  // If the chosen branch has nothing for the current filters, show the first branch that does.
  const node = nodes.find((n) => n.key === sel && n.items.length) ?? nodes.find((n) => n.items.length) ?? nodes[0];
  const items = (node?.items ?? []).slice(0, 16);
  const ny = (i: number) => 92 + i * ((H - 184) / Math.max(1, nodes.length - 1));
  const nodeY = ny(nodes.findIndex((n) => n.key === node?.key));
  // Items sit on an arc that bulges to the right, like roots spreading out.
  const iy = (i: number) => (items.length === 1 ? H / 2 : 36 + i * ((H - 72) / (items.length - 1)));
  const ix = (i: number) => {
    const t = items.length === 1 ? 0.5 : i / (items.length - 1);
    return 640 + Math.sin(t * Math.PI) * 90;
  };
  return (
    <section className="mr" aria-label={`${title}: overview`}>
      <svg className="mr-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}, ${total} roles`}>
        <defs>
          <radialGradient id="mr-orb" cx="40%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#ffd2bd" />
            <stop offset="45%" stopColor="#ff7a3d" />
            <stop offset="100%" stopColor="#7a2a0a" />
          </radialGradient>
          <radialGradient id="mr-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(255,106,43,0.28)" />
            <stop offset="100%" stopColor="rgba(255,106,43,0)" />
          </radialGradient>
          <linearGradient id="mr-line" x1="0" x2="1">
            <stop offset="0%" stopColor="#ffb38f" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.25" />
          </linearGradient>
        </defs>
        <circle cx="150" cy={H / 2} r="150" fill="url(#mr-halo)" />
        <circle cx="150" cy={H / 2} r="118" fill="none" stroke="rgba(255,255,255,0.06)" />
        {/* trunk: orb → every node */}
        {nodes.map((n, i) => (
          <path
            key={n.key}
            d={`M 205 ${H / 2} C 260 ${H / 2}, 270 ${ny(i)}, 330 ${ny(i)}`}
            fill="none"
            stroke={n.key === node?.key ? '#ff8a5c' : 'rgba(255,255,255,0.18)'}
            strokeWidth={n.key === node?.key ? 1.6 : 1}
          />
        ))}
        {/* roots: selected node → items */}
        {items.map((it, i) => (
          <path key={i} d={`M 486 ${nodeY} C 560 ${nodeY}, ${ix(i) - 90} ${iy(i)}, ${ix(i) - 6} ${iy(i)}`} fill="none" stroke={i % 2 ? 'rgba(255,214,196,0.32)' : 'rgba(255,170,130,0.5)'} strokeWidth="1.1" />
        ))}
        <circle cx="150" cy={H / 2} r="44" fill="url(#mr-orb)" className="mr-orb" />
        <circle cx="150" cy={H / 2} r="52" fill="none" stroke="rgba(255,138,92,0.45)" strokeDasharray="2 5" />
        <text x="150" y={H / 2 + 86} textAnchor="middle" className="mr-total">
          {total.toLocaleString('en-US')}
        </text>
        <text x="150" y={H / 2 + 106} textAnchor="middle" className="mr-total-k">
          roles
        </text>
        {items.map((it, i) => (
          <a key={`i${i}`} href={it.href} className="mr-item">
            <circle cx={ix(i)} cy={iy(i)} r="3.2" fill="#ffd2bd" />
            <text x={ix(i) + 12} y={iy(i) - 2} className="mr-item-t">
              {it.label.length > 30 ? `${it.label.slice(0, 29)}…` : it.label}
            </text>
            <text x={ix(i) + 12} y={iy(i) + 12} className="mr-item-m">
              {it.meta}
            </text>
            {[0, 1, 2].map((k) => (
              <rect key={k} x={ix(i) + 12 + it.meta.length * 6.2 + 8 + k * 9} y={iy(i) + 5} width="7" height="6" rx="1.5" fill={k < it.level ? TONE[it.tone] : 'rgba(255,255,255,0.14)'} />
            ))}
          </a>
        ))}
      </svg>
      {/* branch nodes are HTML buttons over the SVG, so they are focusable and keyboard friendly */}
      <div className="mr-nodes">
        {nodes.map((n, i) => (
          <button
            key={n.key}
            type="button"
            className={`mr-node${n.key === node?.key ? ' on' : ''}`}
            style={{ top: `${(ny(i) / H) * 100}%` }}
            onClick={() => setSel(n.key)}
            disabled={!n.items.length}
            title={n.items.length ? undefined : 'Nothing here for the current filters'}
            aria-pressed={n.key === node?.key}
          >
            <HxIcon name={n.icon} size={14} />
            <b>{n.count.toLocaleString('en-US')}</b>
            <span>{n.label}</span>
          </button>
        ))}
      </div>
      <h2 className="mr-title">
        <span>{eyebrow}</span>
        {title}
      </h2>
      {/* phones: the same data as a list */}
      <ul className="mr-list">
        {items.map((it, i) => (
          <li key={i}>
            <Link href={it.href}>
              <b>{it.label}</b>
              <span>{it.meta}</span>
              <i className={it.tone} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
