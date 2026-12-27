'use client';
// Employer Project Requirements Infographic:
// Visual, interactive, expandable SVG architecture graph connecting the employer's project hub
// to every required professional role, inter-role collaboration edges, and tiered human capabilities
// (Essential / Highly valuable / Complementary) + technical skills for the focused role.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { ProjectPlanEdge, ProjectPlanRole } from '@/lib/human/projectIntelligence.ts';
import { money } from '@/lib/roles.ts';
import { HxIcon } from './HxIcon.tsx';

interface Props {
  title: string;
  projectType: string;
  category: string;
  workOrder: 'sequential' | 'parallel';
  totalBudgetCents: number;
  roles: ProjectPlanRole[];
  edges: ProjectPlanEdge[];
  selectedUid: string;
  onSelectRole: (uid: string) => void;
  onOpenTable: () => void;
  tableOpen: boolean;
}

const W = 1040;
const H = 580;
const HUB = { x: 138, y: H / 2 };

const TIER_COLOR = {
  essential: '#3ddc97',
  valuable: '#f5b041',
  complementary: '#a78bfa',
} as const;

export function ProjectRequirementsGraph({
  title,
  projectType,
  category,
  workOrder,
  totalBudgetCents,
  roles,
  edges,
  selectedUid,
  onSelectRole,
  onOpenTable,
  tableOpen,
}: Props) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [expanded]);

  const active = roles.find((r) => r.uid === selectedUid) ?? roles[0] ?? null;

  // Position roles vertically in the middle zone along a gentle curve
  const ry = (i: number) => (roles.length <= 1 ? H / 2 : 96 + i * ((H - 192) / Math.max(1, roles.length - 1)));
  const rx = (i: number) => 406 + Math.sin((roles.length <= 1 ? 0.5 : i / Math.max(1, roles.length - 1)) * Math.PI) * 34;

  const rolePos = new Map(roles.map((r, i) => [r.uid, { x: rx(i), y: ry(i), idx: i }]));
  const activePos = active ? rolePos.get(active.uid) ?? { x: 420, y: H / 2, idx: 0 } : { x: 420, y: H / 2, idx: 0 };

  // Build tiered capability items for the right-hand fan of the selected role
  const fanCaps = active
    ? [
        ...active.capabilities.essential.slice(0, 4).map((c) => ({ ...c, tier: 'essential' as const, tierLabel: 'Essential' })),
        ...active.capabilities.valuable.slice(0, 4).map((c) => ({ ...c, tier: 'valuable' as const, tierLabel: 'Highly valuable' })),
        ...active.capabilities.complementary.slice(0, 3).map((c) => ({ ...c, tier: 'complementary' as const, tierLabel: 'Complementary' })),
      ]
    : [];

  const cy = (i: number) => (fanCaps.length <= 1 ? H / 2 : 70 + i * ((H - 140) / Math.max(1, fanCaps.length - 1)));
  const cx = (i: number) => 718 + Math.sin((fanCaps.length <= 1 ? 0.5 : i / Math.max(1, fanCaps.length - 1)) * Math.PI) * 36;

  // Edges involving the active role
  const relatedEdges = active ? edges.filter((e) => e.fromUid === active.uid || e.toUid === active.uid) : [];

  return (
    <div className={`pg-wrap${expanded ? ' pg-expanded' : ''}`}>
      <section className="mr pg-stage-card" aria-label={`Project requirements infographic for ${title}`}>
        <div className="gx-bar">
          <div className="pg-crumbs">
            <span className="pg-crumb-hub">{projectType || 'Project Blueprint'}</span>
            <HxIcon name="chevronRight" size={12} />
            <span className="pg-crumb-active">{active ? active.title : 'Select a role'}</span>
          </div>
          <div className="gx-actions">
            <button type="button" className={`gx-act-btn${tableOpen ? ' on' : ''}`} onClick={onOpenTable}>
              <HxIcon name="layers" size={13} /> {tableOpen ? 'Focus table below' : 'Open project table'}
            </button>
            <button type="button" className="gx-act-btn" onClick={() => setExpanded((v) => !v)} aria-pressed={expanded}>
              {expanded ? 'Collapse' : 'Expand'}
            </button>
          </div>
        </div>

        <dl className="gx-live-strip" aria-label="Project team summary">
          <div>
            <dd>{roles.length}</dd>
            <dt>Roles required</dt>
          </div>
          <div>
            <dd>{money(totalBudgetCents)}</dd>
            <dt>Est. team budget</dt>
          </div>
          <div>
            <dd>{edges.length}</dd>
            <dt>Team connections</dt>
          </div>
          <div>
            <dd>{workOrder === 'sequential' ? 'Sequential' : 'Parallel'}</dd>
            <dt>Workflow</dt>
          </div>
          <div>
            <dd>{active ? active.capabilities.essential.length : 0}</dd>
            <dt>Essential skills</dt>
          </div>
          <div>
            <dd>{active ? active.matchedPros.length : 0}</dd>
            <dt>Matched pros</dt>
          </div>
        </dl>

        <header className="gx-head">
          <p className="gx-eyebrow">{category} · Project requirements map</p>
          <h2 className="gx-h">{title}</h2>
          <p className="gx-facts">
            <span className="gx-badge up">Essential</span>
            <span className="gx-badge flat">Highly valuable</span>
            <span className="gx-badge spec">Complementary</span>
            <span>Click any role to inspect its capabilities & team connections</span>
          </p>
        </header>

        <div className="pg-svg-wrap">
          <svg className="mr-svg pg-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Visual team graph for ${title} with ${roles.length} roles`}>
            <defs>
              <radialGradient id="pg-hub-orb" cx="38%" cy="35%" r="70%">
                <stop offset="0%" stopColor="#ffe5d9" />
                <stop offset="48%" stopColor="#ff7a3d" />
                <stop offset="100%" stopColor="#7a2405" />
              </radialGradient>
              <radialGradient id="pg-hub-halo" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ff7a3d" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#ff7a3d" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Project hub halo & ring */}
            <circle cx={HUB.x} cy={HUB.y} r="145" fill="url(#pg-hub-halo)" />
            <circle cx={HUB.x} cy={HUB.y} r="108" fill="none" stroke="rgba(255,255,255,0.06)" />

            {/* Stems from project hub to each professional role */}
            {roles.map((r, i) => {
              const p = rolePos.get(r.uid)!;
              const isSel = active?.uid === r.uid;
              return (
                <path
                  key={`stem-${r.uid}`}
                  d={`M ${HUB.x + 48} ${HUB.y} C 245 ${HUB.y}, 268 ${p.y}, ${p.x - 102} ${p.y}`}
                  fill="none"
                  stroke={isSel ? '#ff8b54' : 'rgba(255,255,255,0.2)'}
                  strokeWidth={isSel ? 2.2 : 1.15}
                  strokeOpacity={isSel ? 0.95 : 0.75}
                />
              );
            })}

            {/* Inter-role collaboration arcs on the left side of the role column */}
            {edges.map((e, i) => {
              const a = rolePos.get(e.fromUid);
              const b = rolePos.get(e.toUid);
              if (!a || !b) return null;
              const isLit = active && (e.fromUid === active.uid || e.toUid === active.uid);
              const midY = (a.y + b.y) / 2;
              const bowX = Math.min(a.x, b.x) - 118 - Math.abs(a.idx - b.idx) * 16;
              return (
                <g key={`edge-${i}`}>
                  <path
                    d={`M ${a.x - 100} ${a.y} Q ${bowX} ${midY} ${b.x - 100} ${b.y}`}
                    fill="none"
                    stroke={isLit ? '#3ddc97' : 'rgba(255,255,255,0.16)'}
                    strokeWidth={isLit ? 1.8 : 1}
                    strokeDasharray={e.kind === 'verifies' ? '4 4' : e.kind === 'collaborates' ? '2 3' : undefined}
                  />
                </g>
              );
            })}

            {/* Central Project Hub Orb */}
            <circle cx={HUB.x} cy={HUB.y} r="44" fill="url(#pg-hub-orb)" className="mr-orb" />
            <circle cx={HUB.x} cy={HUB.y} r="53" fill="none" stroke="#ff8b54" strokeOpacity="0.5" strokeDasharray="2 5" className="gx-ring" />
            <text x={HUB.x} y={HUB.y + 84} textAnchor="middle" className="mr-total">
              {money(totalBudgetCents)}
            </text>
            <text x={HUB.x} y={HUB.y + 104} textAnchor="middle" className="mr-total-k">
              {roles.length} {roles.length === 1 ? 'role' : 'roles'}
            </text>

            {/* Capability fan connections from selected role to tiered human capabilities */}
            {active
              ? fanCaps.map((cap, i) => {
                  const tx = cx(i);
                  const ty = cy(i);
                  const col = TIER_COLOR[cap.tier];
                  return (
                    <g key={`cap-${cap.id}-${i}`}>
                      <path
                        d={`M ${activePos.x + 104} ${activePos.y} C ${activePos.x + 185} ${activePos.y}, ${tx - 78} ${ty}, ${tx - 6} ${ty}`}
                        fill="none"
                        stroke={col}
                        strokeOpacity={cap.tier === 'essential' ? 0.85 : cap.tier === 'valuable' ? 0.62 : 0.45}
                        strokeWidth={cap.tier === 'essential' ? 1.85 : cap.tier === 'valuable' ? 1.3 : 1}
                      />
                      <circle cx={tx} cy={ty} r={cap.tier === 'essential' ? 4.4 : 3.5} fill={col} />
                      <a href={`/human-jobs/capabilities/${cap.id}`} className="mr-item">
                        <text x={tx + 12} y={ty - 1} className="mr-item-t">
                          {cap.name.length > 31 ? `${cap.name.slice(0, 30)}…` : cap.name}
                        </text>
                        <text x={tx + 12} y={ty + 13} className="mr-item-m" style={{ fill: col }}>
                          {cap.tierLabel}
                        </text>
                      </a>
                    </g>
                  );
                })
              : null}
          </svg>

          {/* Interactive Role Nodes positioned over the SVG stage */}
          <div className="pg-role-nodes">
            {roles.map((r) => {
              const pos = rolePos.get(r.uid)!;
              const isSel = active?.uid === r.uid;
              return (
                <button
                  key={r.uid}
                  type="button"
                  className={`pg-rnode${isSel ? ' on' : ''}`}
                  style={{
                    left: `${(pos.x / W) * 100}%`,
                    top: `${(pos.y / H) * 100}%`,
                    ['--rc' as string]: r.color,
                  }}
                  onClick={() => onSelectRole(r.uid)}
                  aria-pressed={isSel}
                >
                  <span className="pg-rnode-dot" style={{ background: r.color }} />
                  <span className="pg-rnode-txt">
                    <b>{r.title}</b>
                    <i>
                      {money(r.budgetCents)} · {r.growth2030 > 0 ? `+${r.growth2030}%` : `${r.growth2030}%`} 2030
                    </i>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Role Deep Inspector Strip inside the dark infographic frame */}
        {active ? (
          <div className="pg-inspector">
            <div className="pg-insp-main">
              <div className="pg-insp-head">
                <div>
                  <span className="pg-insp-k">Selected role · {active.specialization}</span>
                  <h3>{active.title}</h3>
                </div>
                <div className="pg-insp-stats">
                  <span>{money(active.budgetCents)}</span>
                  <span>AI exposure: {active.aiExposure}</span>
                  <span className="up">{active.outlookLabel}</span>
                  {active.roleId ? (
                    <Link href={`/human-jobs?role=${active.roleId}`} className="pg-insp-link">
                      Role outlook →
                    </Link>
                  ) : null}
                </div>
              </div>
              <div className="pg-insp-cols">
                <div>
                  <b>Responsibilities</b>
                  <p>{active.responsibilities}</p>
                </div>
                <div>
                  <b>Deliverables</b>
                  <p>{active.deliverables}</p>
                </div>
                <div>
                  <b>Technical skills</b>
                  <p>{active.technicalSkills.join(' · ') || 'Domain craft & review'}</p>
                </div>
                <div>
                  <b>Team handoffs</b>
                  <p>
                    {relatedEdges.length
                      ? relatedEdges.map((e) => `${e.fromTitle} → ${e.toTitle} (${e.label})`).join(' · ')
                      : 'Collaborates directly with the project lead.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
