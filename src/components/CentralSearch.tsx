'use client';
// Prominent Central Search Switch ("Roles | Projects") for MadeVisa.
// Uses LiquidTabs for mode switching, elastic focus input, skeleton hand-off,
// and live database-backed autocomplete across 1,000+ roles/capabilities and 200+ project templates/open projects.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LiquidTabs } from '@/components/MotionEffects.tsx';

type SearchMode = 'roles' | 'projects';

interface RoleHit {
  kind: 'role' | 'capability' | 'industry' | 'future' | 'family';
  id: string;
  label: string;
  sub?: string;
}

interface ProjectHit {
  kind: 'template' | 'open_project';
  id: string;
  label: string;
  sub: string;
  href: string;
  meta?: string;
}

const ROLE_QUICK = ['Product Manager', 'AI Governance Officer', 'UX Researcher', 'Ethical Judgment', 'Healthcare'];
const PROJECT_QUICK = ['SaaS Product & MVP', 'AI Safety Evaluation', 'Website Redesign', 'Security Audit', 'Clinical Trial UX'];

function roleHitHref(h: RoleHit): string {
  if (h.kind === 'role') return `/human-jobs?role=${encodeURIComponent(h.id)}`;
  if (h.kind === 'capability') return `/human-jobs/capabilities/${encodeURIComponent(h.id)}`;
  if (h.kind === 'family') return `/human-jobs/capabilities?f=${encodeURIComponent(h.id)}`;
  if (h.kind === 'industry') return `/human-jobs/roles?industry=${encodeURIComponent(h.id)}`;
  return `/human-jobs/future`;
}

function roleKindLabel(k: RoleHit['kind']): string {
  if (k === 'role') return 'Role';
  if (k === 'capability') return 'Capability';
  if (k === 'industry') return 'Industry';
  if (k === 'family') return 'Family';
  return 'Emerging';
}

export function CentralSearch({
  rolesCount,
  capabilitiesCount,
  templatesCount,
}: {
  rolesCount: number;
  capabilitiesCount: number;
  templatesCount: number;
}) {
  const router = useRouter();
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<SearchMode>('roles');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [roleHits, setRoleHits] = useState<RoleHit[]>([]);
  const [projectHits, setProjectHits] = useState<ProjectHit[]>([]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    if (!open && !query.trim()) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const url =
          mode === 'projects'
            ? `/api/human/search?mode=projects&q=${encodeURIComponent(query.trim())}&n=6`
            : `/api/human/search?mode=roles&k=role,capability,industry&q=${encodeURIComponent(query.trim())}&n=5`;
        const res = await fetch(url, { signal: ctrl.signal });
        if (!res.ok) return;
        const data = (await res.json()) as { hits?: RoleHit[] | ProjectHit[] };
        if (mode === 'projects') {
          setProjectHits((data.hits as ProjectHit[]) ?? []);
        } else {
          setRoleHits((data.hits as RoleHit[]) ?? []);
        }
      } catch {
        /* ignore aborted */
      } finally {
        setLoading(false);
      }
    }, query.trim() ? 140 : 20);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [mode, query, open]);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = query.trim();
    if (mode === 'projects') {
      if (projectHits[0]) {
        router.push(projectHits[0].href);
      } else {
        router.push(clean ? `/project-planner?type=${encodeURIComponent(clean)}` : '/project-planner');
      }
    } else {
      if (roleHits[0]) {
        router.push(roleHitHref(roleHits[0]));
      } else {
        router.push(clean ? `/human-jobs/roles?q=${encodeURIComponent(clean)}` : '/human-jobs/roles');
      }
    }
    setOpen(false);
  }

  const placeholder =
    mode === 'roles'
      ? `Search ${rolesCount.toLocaleString()} roles, ${capabilitiesCount.toLocaleString()} capabilities, or industries…`
      : `Search ${templatesCount.toLocaleString()} project templates or live open projects…`;

  const quickItems = mode === 'roles' ? ROLE_QUICK : PROJECT_QUICK;

  return (
    <div className="csearch" ref={wrapRef}>
      <div className="csearch-top">
        <LiquidTabs<SearchMode>
          ariaLabel="Search mode"
          value={mode}
          onChange={(next) => {
            setMode(next);
            setOpen(true);
            inputRef.current?.focus();
          }}
          options={[
            { id: 'roles', label: 'Roles & Capabilities' },
            { id: 'projects', label: 'Projects & Templates' },
          ]}
        />
        <span className="csearch-hint tnum">
          {mode === 'roles'
            ? `${rolesCount.toLocaleString()} roles · ${capabilitiesCount.toLocaleString()} capabilities`
            : `${templatesCount.toLocaleString()} templates · live open projects`}
        </span>
      </div>

      <form className="csearch-form" onSubmit={onSubmit} role="search">
        <span className="csearch-ico" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="7.5" />
            <path d="m20 20-3.8-3.8" />
          </svg>
        </span>
        <input
          ref={inputRef}
          type="search"
          className="csearch-input m-elastic"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          aria-label={mode === 'roles' ? 'Search roles and human capabilities' : 'Search project templates and open projects'}
          autoComplete="off"
        />
        <button type="submit" className="btn btn-orange btn-sm csearch-go">
          Explore
        </button>
      </form>

      <div className="csearch-quick">
        <span className="csearch-quick-lbl">Popular:</span>
        {quickItems.map((item) => (
          <button
            key={item}
            type="button"
            className="csearch-quick-btn"
            onClick={() => {
              setQuery(item);
              setOpen(true);
              inputRef.current?.focus();
            }}
          >
            {item}
          </button>
        ))}
      </div>

      {open && (
        <div className="csearch-drop m-menu" role="listbox" aria-label="Search suggestions">
          {loading && !roleHits.length && !projectHits.length ? (
            <div className="csearch-skel-list">
              <div className="m-skel csearch-skel-row" />
              <div className="m-skel csearch-skel-row" />
              <div className="m-skel csearch-skel-row" />
            </div>
          ) : mode === 'roles' ? (
            roleHits.length === 0 ? (
              <div className="csearch-empty">
                No matching roles or capabilities. Try searching for a profession, skill, or industry.
              </div>
            ) : (
              <div className="csearch-results m-reveal">
                {roleHits.slice(0, 9).map((h) => (
                  <Link
                    key={`${h.kind}:${h.id}`}
                    href={roleHitHref(h)}
                    className="csearch-item"
                    onClick={() => setOpen(false)}
                  >
                    <div>
                      <strong>{h.label}</strong>
                      {h.sub && <span className="csearch-item-sub"> · {h.sub}</span>}
                    </div>
                    <span className="csearch-kind">{roleKindLabel(h.kind)}</span>
                  </Link>
                ))}
                <div className="csearch-drop-foot">
                  <Link href={query.trim() ? `/human-jobs/roles?q=${encodeURIComponent(query.trim())}` : '/human-jobs/roles'} onClick={() => setOpen(false)}>
                    Browse all {rolesCount.toLocaleString()} roles →
                  </Link>
                  <Link href={query.trim() ? `/human-jobs/capabilities?q=${encodeURIComponent(query.trim())}` : '/human-jobs/capabilities'} onClick={() => setOpen(false)}>
                    Browse all {capabilitiesCount.toLocaleString()} capabilities →
                  </Link>
                </div>
              </div>
            )
          ) : projectHits.length === 0 ? (
            <div className="csearch-empty">
              No matching templates or open projects. Start a custom plan in the Project Planner.
            </div>
          ) : (
            <div className="csearch-results m-reveal">
              {projectHits.slice(0, 9).map((h) => (
                <Link
                  key={`${h.kind}:${h.id}`}
                  href={h.href}
                  className="csearch-item"
                  onClick={() => setOpen(false)}
                >
                  <div>
                    <strong>{h.label}</strong>
                    <span className="csearch-item-sub"> · {h.sub}</span>
                    {h.meta && <div className="csearch-item-meta">{h.meta}</div>}
                  </div>
                  <span className="csearch-kind">{h.kind === 'template' ? 'Template' : 'Open project'}</span>
                </Link>
              ))}
              <div className="csearch-drop-foot">
                <Link href="/project-planner" onClick={() => setOpen(false)}>
                  Browse all {templatesCount.toLocaleString()} templates →
                </Link>
                <Link href="/tables" onClick={() => setOpen(false)}>
                  View all open projects →
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
