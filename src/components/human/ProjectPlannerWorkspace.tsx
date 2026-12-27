'use client';
// Redesigned MadeVisa Project Planner:
// Clean 4-step progressive disclosure workflow:
//   Step 1: Choose from 200+ industry templates (or start custom)
//   Step 2: Describe your project (name, objectives/brief, constraints, target budget, deadline, collaboration mode)
//   Step 3: Generated project plan (phases, tasks, deliverables, dependencies + interactive role/capability graph)
//   Step 4: Actionable Hiring & Requirements Table (inspect roles, compare/invite pros, edit, save, publish, export)
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { money } from '@/lib/roles.ts';
import type { ProjectPlanEdge, ProjectPlanResponse, ProjectPlanRole } from '@/lib/human/projectIntelligence.ts';
import { ProjectRequirementsGraph } from './ProjectRequirementsGraph.tsx';
import {
  HoldConfirmButton,
  LiquidHeartButton,
  LiquidTabs,
  SquashToggle,
  pushToast,
} from '@/components/MotionEffects.tsx';

export interface BlueprintSummary {
  slug: string;
  name: string;
  category: string;
  summary: string;
  roleCount: number;
  typicalBudgetCents: number;
  typicalWeeks: number;
  workOrder: 'sequential' | 'parallel';
}

type StepKey = 'templates' | 'describe' | 'plan' | 'table';

interface Props {
  initialPlan: ProjectPlanResponse;
  initialStep?: StepKey;
  blueprints: BlueprintSummary[];
  allRoleTitles: string[];
  signedIn: boolean;
}

export function ProjectPlannerWorkspace({
  initialPlan,
  initialStep = 'templates',
  blueprints,
  allRoleTitles,
  signedIn,
}: Props) {
  const router = useRouter();
  const [step, setStep] = useState<StepKey>(initialStep);
  const [plan, setPlan] = useState<ProjectPlanResponse>(initialPlan);

  // Step 1: Template browser state
  const [tplQuery, setTplQuery] = useState('');
  const [tplCat, setTplCat] = useState<string>('All');
  const [showAllTpls, setShowAllTpls] = useState(false);

  // Step 2: Minimal project description inputs
  const [blueprintSlug, setBlueprintSlug] = useState(initialPlan.blueprintSlug);
  const [projectTitle, setProjectTitle] = useState(initialPlan.title);
  const [brief, setBrief] = useState(initialPlan.brief);
  const [constraints, setConstraints] = useState(initialPlan.constraints ?? '');
  const [budgetUsd, setBudgetUsd] = useState<string>(
    String(Math.round((initialPlan.targetBudgetCents ?? initialPlan.totalBudgetCents) / 100)),
  );
  const [deadline, setDeadline] = useState(initialPlan.deadline ?? `${initialPlan.typicalWeeks ?? 6} weeks`);
  const [workOrder, setWorkOrder] = useState<'sequential' | 'parallel'>(initialPlan.workOrder);

  // Step 3 & 4: Selection, editing, invitations, status
  const [selectedUid, setSelectedUid] = useState<string>(initialPlan.roles[0]?.uid ?? '');
  const [busyGen, setBusyGen] = useState(false);
  const [busyAdd, setBusyAdd] = useState(false);
  const [busySave, setBusySave] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [newRoleTitle, setNewRoleTitle] = useState('');
  const [roleSuggestOpen, setRoleSuggestOpen] = useState(false);
  const [invitedMap, setInvitedMap] = useState<Record<string, boolean>>({});
  const [invitingKey, setInvitingKey] = useState<string | null>(null);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of blueprints) counts.set(b.category, (counts.get(b.category) ?? 0) + 1);
    return ['All', ...Array.from(counts.keys()).sort()];
  }, [blueprints]);

  const filteredTemplates = useMemo(() => {
    const q = tplQuery.trim().toLowerCase();
    return blueprints.filter((b) => {
      if (tplCat !== 'All' && b.category !== tplCat) return false;
      if (!q) return true;
      return `${b.name} ${b.category} ${b.summary}`.toLowerCase().includes(q);
    });
  }, [blueprints, tplCat, tplQuery]);

  const visibleTemplates = showAllTpls ? filteredTemplates : filteredTemplates.slice(0, 18);

  const totalBudgetCents = useMemo(
    () => plan.roles.reduce((s, r) => s + (Number(r.budgetCents) || 0), 0),
    [plan.roles],
  );

  const selectedRole = useMemo(
    () => plan.roles.find((r) => r.uid === selectedUid) ?? plan.roles[0] ?? null,
    [plan.roles, selectedUid],
  );

  const roleSuggestions = useMemo(() => {
    const q = newRoleTitle.trim().toLowerCase();
    const existing = new Set(plan.roles.map((r) => r.title.toLowerCase()));
    return allRoleTitles
      .filter((t) => !existing.has(t.toLowerCase()) && (!q || t.toLowerCase().includes(q)))
      .slice(0, 8);
  }, [newRoleTitle, allRoleTitles, plan.roles]);

  useEffect(() => {
    if (!plan.roles.some((r) => r.uid === selectedUid)) {
      setSelectedUid(plan.roles[0]?.uid ?? '');
    }
  }, [plan.roles, selectedUid]);

  function pickTemplate(bp: BlueprintSummary) {
    setBlueprintSlug(bp.slug);
    setProjectTitle(bp.name);
    setBudgetUsd(String(Math.round(bp.typicalBudgetCents / 100)));
    setDeadline(`${bp.typicalWeeks} weeks`);
    setWorkOrder(bp.workOrder);
    setStep('describe');
    pushToast(`Selected template: ${bp.name}`, 'info');
  }

  function startCustom() {
    setBlueprintSlug('');
    setProjectTitle('');
    setBrief('');
    setConstraints('');
    setBudgetUsd('25000');
    setDeadline('8 weeks');
    setStep('describe');
  }

  async function generatePlan(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setBusyGen(true);
    setErrorMsg('');
    const bp = blueprints.find((b) => b.slug === blueprintSlug);
    const parsedUsd = Number(budgetUsd.replace(/[^0-9.]/g, ''));
    const targetBudgetCents = Number.isFinite(parsedUsd) && parsedUsd >= 500 ? Math.round(parsedUsd * 100) : undefined;
    try {
      const r = await fetch('/api/human/project-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate',
          blueprintSlug: blueprintSlug || undefined,
          projectType: bp?.name || projectTitle || 'Custom project',
          title: projectTitle.trim() || (bp ? bp.name : 'Custom Project Plan'),
          brief: brief.trim(),
          constraints: constraints.trim(),
          targetBudgetCents,
          deadline: deadline.trim(),
          workOrder,
        }),
      });
      if (!r.ok) throw new Error('Could not generate project plan.');
      const d = (await r.json()) as { plan: ProjectPlanResponse };
      setPlan(d.plan);
      setProjectTitle(d.plan.title);
      setWorkOrder(d.plan.workOrder);
      setSelectedUid(d.plan.roles[0]?.uid ?? '');
      setStep('plan');
      pushToast('Project plan generated with phases, roles & capabilities', 'success');
    } catch {
      setErrorMsg('Could not generate the project plan. Please try again.');
    } finally {
      setBusyGen(false);
    }
  }

  async function syncAnalysis(nextRoles: ProjectPlanRole[], nextEdges: ProjectPlanEdge[]) {
    try {
      const r = await fetch('/api/human/project-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'analyze',
          blueprintSlug: plan.blueprintSlug,
          brief,
          roles: nextRoles,
        }),
      });
      if (r.ok) {
        const analysis = (await r.json()) as Pick<ProjectPlanResponse, 'perspectiveCoverage' | 'missingSpecializations' | 'synergies'>;
        setPlan((prev) => ({
          ...prev,
          roles: nextRoles,
          edges: nextEdges,
          totalBudgetCents: nextRoles.reduce((s, x) => s + x.budgetCents, 0),
          ...analysis,
        }));
        return;
      }
    } catch {
      /* keep local update */
    }
    setPlan((prev) => ({
      ...prev,
      roles: nextRoles,
      edges: nextEdges,
      totalBudgetCents: nextRoles.reduce((s, x) => s + x.budgetCents, 0),
    }));
  }

  async function addRole(title: string, defaults?: { specialization?: string; budgetCents?: number; deliverables?: string; responsibilities?: string }) {
    const clean = title.trim();
    if (!clean) return;
    if (plan.roles.some((r) => r.title.toLowerCase() === clean.toLowerCase())) {
      pushToast(`${clean} is already in this plan.`, 'info');
      return;
    }
    setBusyAdd(true);
    setErrorMsg('');
    try {
      const r = await fetch('/api/human/project-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'enrich-role',
          title: clean,
          specialization: defaults?.specialization,
          budgetCents: defaults?.budgetCents,
          deliverables: defaults?.deliverables,
          responsibilities: defaults?.responsibilities,
        }),
      });
      if (!r.ok) throw new Error();
      const d = (await r.json()) as { role: ProjectPlanRole };
      const nextRoles = [...plan.roles, d.role];
      const anchor = plan.roles[plan.roles.length - 1];
      const nextEdges: ProjectPlanEdge[] = anchor
        ? [...plan.edges, { fromUid: anchor.uid, toUid: d.role.uid, fromTitle: anchor.title, toTitle: d.role.title, label: 'Cross-functional handoff', kind: 'collaborates' }]
        : plan.edges;
      setNewRoleTitle('');
      setRoleSuggestOpen(false);
      setSelectedUid(d.role.uid);
      await syncAnalysis(nextRoles, nextEdges);
      pushToast(`Added ${d.role.title} to your project table`, 'success');
    } catch {
      setErrorMsg('Could not enrich that role right now.');
    } finally {
      setBusyAdd(false);
    }
  }

  async function removeRole(uid: string) {
    if (plan.roles.length <= 1) {
      pushToast('Keep at least one role in your project plan.', 'info');
      return;
    }
    const removed = plan.roles.find((r) => r.uid === uid);
    const nextRoles = plan.roles.filter((r) => r.uid !== uid);
    const nextEdges = plan.edges.filter((e) => e.fromUid !== uid && e.toUid !== uid);
    await syncAnalysis(nextRoles, nextEdges);
    if (removed) pushToast(`Removed ${removed.title}`, 'info');
  }

  function updateRoleField(uid: string, patch: Partial<ProjectPlanRole>) {
    setPlan((prev) => {
      const roles = prev.roles.map((r) => (r.uid === uid ? { ...r, ...patch } : r));
      return { ...prev, roles, totalBudgetCents: roles.reduce((s, x) => s + x.budgetCents, 0) };
    });
  }

  async function savePlan(andPublish = false): Promise<string | null> {
    setBusySave(true);
    setErrorMsg('');
    try {
      const r = await fetch('/api/human/project-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save',
          planId: plan.planId,
          blueprintSlug: plan.blueprintSlug,
          title: projectTitle.trim() || plan.title,
          projectType: plan.projectType,
          category: plan.category,
          objectives: plan.objectives,
          outcomes: plan.outcomes,
          brief,
          constraints,
          targetBudgetCents: totalBudgetCents,
          deadline,
          workOrder,
          phases: plan.phases,
          roles: plan.roles,
          edges: plan.edges,
        }),
      });
      const d = (await r.json()) as { ok?: boolean; planId?: string; publishUrl?: string; error?: string };
      if (!r.ok || !d.planId) {
        setErrorMsg(d.error || 'Could not save project plan.');
        return null;
      }
      setPlan((prev) => ({ ...prev, planId: d.planId }));
      if (andPublish && d.publishUrl) {
        pushToast('Project saved — opening live project publisher', 'success');
        router.push(d.publishUrl);
      } else {
        pushToast('Project workspace saved', 'success');
      }
      return d.planId;
    } catch {
      setErrorMsg('Network error while saving project plan.');
      return null;
    } finally {
      setBusySave(false);
    }
  }

  async function invitePro(role: ProjectPlanRole, proId: string, proName: string) {
    if (!signedIn) {
      pushToast('Sign in to invite professionals directly', 'info');
      router.push('/login?next=/project-planner');
      return;
    }
    const key = `${role.uid}:${proId}`;
    setInvitingKey(key);
    try {
      const pid = plan.planId ?? (await savePlan(false));
      if (!pid) return;
      const r = await fetch('/api/human/project-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'invite',
          planId: pid,
          roleUid: role.uid,
          roleTitle: role.title,
          proUserId: proId,
          projectTitle: projectTitle.trim() || plan.title,
          note: `Invited for ${role.specialization} (${money(role.budgetCents)}). Deliverable: ${role.deliverables}`,
        }),
      });
      if (!r.ok) {
        const d = (await r.json().catch(() => ({}))) as { error?: string };
        setErrorMsg(d.error || 'Could not send invite.');
        return;
      }
      setInvitedMap((m) => ({ ...m, [key]: true }));
      pushToast(`Invitation sent to ${proName}`, 'success');
    } finally {
      setInvitingKey(null);
    }
  }

  function exportRequirements(format: 'markdown' | 'csv') {
    const safeSlug = (projectTitle || plan.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48) || 'project-plan';
    let content = '';
    let mime = 'text/plain;charset=utf-8';
    let ext = 'md';
    if (format === 'markdown') {
      const phaseLines = plan.phases
        .map((p) => `### ${p.name} (${p.window})\n- **Owners:** ${p.ownerRoles.join(', ')}\n- **Tasks:** ${p.tasks.join('; ')}\n- **Deliverables:** ${p.deliverables.join('; ')}`)
        .join('\n\n');
      const roleLines = plan.roles
        .map(
          (r) =>
            `| ${r.title} | ${r.specialization} | ${r.responsibilities} | ${r.capabilities.essential.map((c) => c.name).join(', ')} | ${money(r.budgetCents)} |`,
        )
        .join('\n');
      content = `# ${projectTitle || plan.title}\n\n- **Category:** ${plan.category}\n- **Total Budget:** ${money(totalBudgetCents)}\n- **Timeline:** ${deadline || `${plan.typicalWeeks ?? 6} weeks`}\n- **Collaboration:** ${workOrder}\n${brief ? `\n## Brief\n${brief}\n` : ''}${constraints ? `\n## Constraints\n${constraints}\n` : ''}\n## Execution Phases\n\n${phaseLines}\n\n## Required Roles & Human Capabilities\n\n| Role | Specialization | Responsibilities | Essential Human Capabilities | Budget |\n|---|---|---|---|---|\n${roleLines}\n`;
    } else {
      mime = 'text/csv;charset=utf-8';
      ext = 'csv';
      const esc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const header = ['Role', 'Specialization', 'Stage', 'Budget USD', 'Responsibilities', 'Deliverables', 'Essential Capabilities', 'Valuable Capabilities'].join(',');
      const rows = plan.roles.map((r) =>
        [
          esc(r.title),
          esc(r.specialization),
          esc(r.stage),
          String(Math.round(r.budgetCents / 100)),
          esc(r.responsibilities),
          esc(r.deliverables),
          esc(r.capabilities.essential.map((c) => c.name).join('; ')),
          esc(r.capabilities.valuable.map((c) => c.name).join('; ')),
        ].join(','),
      );
      content = [header, ...rows].join('\n');
    }
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeSlug}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast(`Exported ${safeSlug}.${ext}`, 'success');
  }

  return (
    <div className="pp-shell">
      {/* Compact Header & Step Navigation */}
      <header className="pp-head">
        <div>
          <h1>Project Planner</h1>
          <p className="pp-sub">
            Turn an initiative into phases, roles, human capabilities, and an actionable hiring table—step by step.
          </p>
        </div>
        <div className="pp-head-actions">
          <span className="count-chip tnum">{blueprints.length.toLocaleString()} Project templates</span>
          <LiquidTabs<StepKey>
            ariaLabel="Project planner steps"
            value={step}
            onChange={setStep}
            options={[
              { id: 'templates', label: '1. Template' },
              { id: 'describe', label: '2. Describe' },
              { id: 'plan', label: '3. Plan & Map' },
              { id: 'table', label: '4. Hiring Table', count: plan.roles.length },
            ]}
          />
        </div>
      </header>

      {errorMsg && <div className="pp-alert pp-alert-err">{errorMsg}</div>}

      {/* STEP 1: CHOOSE FROM 200+ TEMPLATES */}
      {step === 'templates' && (
        <section className="pp-panel">
          <div className="pp-panel-head">
            <div>
              <h2>Choose a starting template</h2>
              <p className="pp-muted">
                Browse {blueprints.length.toLocaleString()} structured templates across {categories.length - 1} domains, or start from scratch.
              </p>
            </div>
            <button type="button" className="btn" onClick={startCustom}>
              Start custom project →
            </button>
          </div>

          <div className="pp-filter-row">
            <input
              type="search"
              className="pp-search m-elastic"
              value={tplQuery}
              onChange={(e) => {
                setTplQuery(e.target.value);
                setShowAllTpls(false);
              }}
              placeholder="Search templates (e.g. SaaS, AI audit, healthcare, brand, supply chain, security)..."
              aria-label="Search project templates"
            />
            <span className="pp-count-note tnum">
              {filteredTemplates.length} template{filteredTemplates.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="pp-cat-bar" role="tablist" aria-label="Template categories">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={tplCat === cat}
                className={`pp-cat-btn${tplCat === cat ? ' is-on' : ''}`}
                onClick={() => {
                  setTplCat(cat);
                  setShowAllTpls(false);
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="pp-tpl-grid">
            {visibleTemplates.map((bp) => (
              <article
                key={bp.slug}
                className={`pp-tpl-card m-spot${blueprintSlug === bp.slug ? ' is-picked' : ''}`}
              >
                <div className="pp-tpl-top">
                  <span className="pp-tpl-cat">{bp.category}</span>
                  <LiquidHeartButton storageKey={`tpl:${bp.slug}`} itemLabel={bp.name} />
                </div>
                <h3>{bp.name}</h3>
                <p>{bp.summary}</p>
                <div className="pp-tpl-meta tnum">
                  <span>{bp.roleCount} roles</span>
                  <span>·</span>
                  <span>~{bp.typicalWeeks}w</span>
                  <span>·</span>
                  <span>{money(bp.typicalBudgetCents)}</span>
                </div>
                <div className="pp-tpl-foot">
                  <button type="button" className="btn btn-sm btn-ink" onClick={() => pickTemplate(bp)}>
                    Use template
                  </button>
                </div>
              </article>
            ))}
          </div>

          {filteredTemplates.length > 18 && !showAllTpls && (
            <div className="pp-more-wrap">
              <button type="button" className="btn" onClick={() => setShowAllTpls(true)}>
                Show all {filteredTemplates.length} templates
              </button>
            </div>
          )}
        </section>
      )}

      {/* STEP 2: DESCRIBE YOUR PROJECT (MINIMAL, FOCUSED) */}
      {step === 'describe' && (
        <section className="pp-panel pp-panel-narrow">
          <div className="pp-panel-head">
            <div>
              <h2>Describe your project</h2>
              <p className="pp-muted">
                Keep it simple. We&apos;ll structure the phases, deliverables, roles, human capabilities, and budget split.
              </p>
            </div>
            <button type="button" className="btn btn-sm" onClick={() => setStep('templates')}>
              ← Change template
            </button>
          </div>

          <form className="pp-form" onSubmit={generatePlan}>
            <div className="pp-field">
              <label htmlFor="pp-title">Project name</label>
              <input
                id="pp-title"
                className="m-elastic"
                type="text"
                required
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                placeholder="e.g. B2B Billing Portal Redesign"
              />
            </div>

            <div className="pp-field">
              <label htmlFor="pp-brief">Project description &amp; core objectives</label>
              <textarea
                id="pp-brief"
                className="m-elastic"
                rows={4}
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
                placeholder="What are you building, changing, or investigating? Who is it for, and what does success look like?"
              />
            </div>

            <div className="pp-field">
              <label htmlFor="pp-constraints">Key constraints <span className="pp-opt">(optional)</span></label>
              <input
                id="pp-constraints"
                className="m-elastic"
                type="text"
                value={constraints}
                onChange={(e) => setConstraints(e.target.value)}
                placeholder="e.g. HIPAA compliance, must integrate with Stripe & Postgres, EU timezone overlap"
              />
            </div>

            <div className="pp-grid-2">
              <div className="pp-field">
                <label htmlFor="pp-budget">Target budget (USD)</label>
                <input
                  id="pp-budget"
                  className="m-elastic tnum"
                  type="number"
                  min={500}
                  step={500}
                  value={budgetUsd}
                  onChange={(e) => setBudgetUsd(e.target.value)}
                />
              </div>
              <div className="pp-field">
                <label htmlFor="pp-deadline">Expected deadline</label>
                <input
                  id="pp-deadline"
                  className="m-elastic"
                  type="text"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  placeholder="e.g. 8 weeks or June 30"
                />
              </div>
            </div>

            <div className="pp-mode-row">
              <div>
                <strong>Parallel collaboration mode</strong>
                <p className="pp-muted">
                  {workOrder === 'parallel'
                    ? 'Roles execute concurrently with synced check-ins for faster delivery.'
                    : 'Sequential phases with explicit sign-off handoffs between specialists.'}
                </p>
              </div>
              <SquashToggle
                checked={workOrder === 'parallel'}
                onChange={(on) => setWorkOrder(on ? 'parallel' : 'sequential')}
                label={workOrder === 'parallel' ? 'Parallel' : 'Sequential'}
              />
            </div>

            <div className="pp-form-actions">
              <button
                type="submit"
                className={`btn btn-orange m-btn-prog${busyGen ? ' is-busy' : ''}`}
                disabled={busyGen}
              >
                <span className="m-btn-prog-label">
                  {busyGen ? 'Building plan…' : 'Generate project plan →'}
                </span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* STEP 3: GENERATED PROJECT PLAN & CAPABILITY MAP */}
      {step === 'plan' && (
        <div className="pp-stack">
          <section className="pp-summary-bar">
            <div>
              <h2>{projectTitle || plan.title}</h2>
              <p className="pp-muted">{brief || plan.summary}</p>
            </div>
            <div className="pp-summary-stats tnum">
              <div>
                <span className="pp-stat-k">Total budget</span>
                <strong className="pp-stat-v">{money(totalBudgetCents)}</strong>
              </div>
              <div>
                <span className="pp-stat-k">Timeline</span>
                <strong className="pp-stat-v">{deadline || `${plan.typicalWeeks ?? 6} weeks`}</strong>
              </div>
              <div>
                <span className="pp-stat-k">Roles</span>
                <strong className="pp-stat-v">{plan.roles.length}</strong>
              </div>
            </div>
            <div className="pp-summary-cta">
              <button type="button" className="btn btn-sm" onClick={() => setStep('describe')}>
                Edit brief
              </button>
              <button type="button" className="btn btn-orange" onClick={() => setStep('table')}>
                Open hiring table →
              </button>
            </div>
          </section>

          {/* Execution Phases */}
          <section className="pp-panel">
            <div className="pp-panel-head">
              <div>
                <h3>Execution phases &amp; deliverables</h3>
                <p className="pp-muted">Structured sequence of tasks, owners, handoffs, and concrete deliverables.</p>
              </div>
            </div>
            <div className="pp-phases-grid">
              {plan.phases.map((phase) => (
                <article key={phase.id} className="pp-phase-card m-spot">
                  <div className="pp-phase-top">
                    <h4>{phase.name}</h4>
                    <span className="pp-phase-win tnum">{phase.window}</span>
                  </div>
                  <div className="pp-phase-owners">
                    {phase.ownerRoles.join(' · ')}
                  </div>
                  <ul className="pp-phase-list">
                    {phase.tasks.map((t, idx) => (
                      <li key={idx}>{t}</li>
                    ))}
                  </ul>
                  <div className="pp-phase-deliv">
                    <strong>Deliverable:</strong> {phase.deliverables.join(' · ')}
                  </div>
                  {phase.dependsOn && (
                    <div className="pp-phase-dep">Depends on {phase.dependsOn}</div>
                  )}
                </article>
              ))}
            </div>
          </section>

          {/* Visual Role & Capability Graph */}
          <section className="pp-panel">
            <div className="pp-panel-head">
              <div>
                <h3>Roles &amp; human capabilities map</h3>
                <p className="pp-muted">Click any role node to inspect its required human capabilities and handoff links.</p>
              </div>
            </div>
            <ProjectRequirementsGraph
              title={projectTitle || plan.title}
              projectType={plan.projectType}
              category={plan.category}
              workOrder={workOrder}
              totalBudgetCents={totalBudgetCents}
              roles={plan.roles}
              edges={plan.edges}
              selectedUid={selectedUid}
              onSelectRole={(uid) => setSelectedUid(uid)}
              onOpenTable={() => setStep('table')}
              tableOpen={false}
            />
          </section>

          {/* Concise Recommended Additions */}
          {plan.missingSpecializations.length > 0 && (
            <section className="pp-panel">
              <div className="pp-panel-head">
                <div>
                  <h3>Suggested specialist additions</h3>
                  <p className="pp-muted">Optional roles that close blind spots for this scope.</p>
                </div>
              </div>
              <div className="pp-rec-grid">
                {plan.missingSpecializations.slice(0, 3).map((rec) => (
                  <div key={rec.title} className="pp-rec-card">
                    <div>
                      <strong>{rec.title}</strong>
                      <span className="pp-rec-meta"> · {rec.specialization} · {money(rec.budgetCents)}</span>
                      <p>{rec.reason}</p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={busyAdd}
                      onClick={() =>
                        addRole(rec.title, {
                          specialization: rec.specialization,
                          budgetCents: rec.budgetCents,
                          deliverables: rec.deliverables,
                          responsibilities: rec.reason,
                        })
                      }
                    >
                      + Add role
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* STEP 4: CLEAN VISUAL HIRING & REQUIREMENTS TABLE */}
      {step === 'table' && (
        <div className="pp-stack">
          <section className="pp-panel">
            <div className="pp-panel-head">
              <div>
                <h2>Hiring &amp; requirements table</h2>
                <p className="pp-muted">
                  {projectTitle || plan.title} · {plan.roles.length} roles · Total {money(totalBudgetCents)} · {deadline || `${plan.typicalWeeks ?? 6} weeks`}
                </p>
              </div>
              <div className="pp-table-actions">
                <button type="button" className="btn btn-sm" onClick={() => exportRequirements('markdown')}>
                  Export Markdown
                </button>
                <button type="button" className="btn btn-sm" onClick={() => exportRequirements('csv')}>
                  Export CSV
                </button>
                <button type="button" className="btn btn-sm" disabled={busySave} onClick={() => savePlan(false)}>
                  {busySave ? 'Saving…' : 'Save draft'}
                </button>
                <button type="button" className="btn btn-orange" disabled={busySave} onClick={() => savePlan(true)}>
                  Publish project table →
                </button>
              </div>
            </div>

            {/* Add Role Bar */}
            <div className="pp-add-bar">
              <div className="pp-add-input-wrap">
                <input
                  type="text"
                  className="m-elastic"
                  value={newRoleTitle}
                  onFocus={() => setRoleSuggestOpen(true)}
                  onBlur={() => setTimeout(() => setRoleSuggestOpen(false), 180)}
                  onChange={(e) => {
                    setNewRoleTitle(e.target.value);
                    setRoleSuggestOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newRoleTitle.trim()) {
                      e.preventDefault();
                      addRole(newRoleTitle);
                    }
                  }}
                  placeholder="Add any profession from our 1,000+ role database (e.g. AI Governance Officer, UX Researcher)..."
                />
                {roleSuggestOpen && roleSuggestions.length > 0 && (
                  <div className="pp-suggest-menu m-menu" role="listbox">
                    {roleSuggestions.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          addRole(t);
                        }}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="button"
                className="btn btn-ink btn-sm"
                disabled={busyAdd || !newRoleTitle.trim()}
                onClick={() => addRole(newRoleTitle)}
              >
                {busyAdd ? 'Adding…' : '+ Add role'}
              </button>
            </div>

            {/* Clean Visual Requirements Table */}
            <div className="pp-table-wrap">
              <table className="pp-table">
                <thead>
                  <tr>
                    <th>Role</th>
                    <th>Responsibilities</th>
                    <th>Required human capabilities</th>
                    <th className="tnum">Budget</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {plan.roles.map((role) => {
                    const active = selectedRole?.uid === role.uid;
                    return (
                      <tr
                        key={role.uid}
                        className={active ? 'is-selected' : undefined}
                        onClick={() => setSelectedUid(role.uid)}
                      >
                        <td>
                          <div className="pp-role-cell">
                            <span className="pp-role-dot" style={{ background: role.color }} />
                            <div>
                              <strong>{role.title}</strong>
                              <div className="pp-role-spec">{role.specialization}</div>
                            </div>
                          </div>
                        </td>
                        <td className="pp-resp-cell">
                          <p>{role.responsibilities}</p>
                          <div className="pp-deliv-line">
                            <span>Deliverable:</span> {role.deliverables}
                          </div>
                        </td>
                        <td>
                          <div className="pp-caps-cell">
                            {role.capabilities.essential.slice(0, 3).map((c) => (
                              <Link
                                key={c.id}
                                href={`/human-jobs/capabilities/${c.id}`}
                                className="pp-cap-link is-ess"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {c.name}
                              </Link>
                            ))}
                            {role.capabilities.valuable.slice(0, 2).map((c) => (
                              <Link
                                key={c.id}
                                href={`/human-jobs/capabilities/${c.id}`}
                                className="pp-cap-link"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {c.name}
                              </Link>
                            ))}
                          </div>
                        </td>
                        <td className="tnum" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="number"
                            className="pp-budget-input tnum"
                            min={100}
                            step={100}
                            value={Math.round(role.budgetCents / 100)}
                            aria-label={`Budget in USD for ${role.title}`}
                            onChange={(e) => {
                              const usd = Math.max(100, Number(e.target.value) || 0);
                              updateRoleField(role.uid, { budgetCents: Math.round(usd * 100) });
                            }}
                          />
                        </td>
                        <td onClick={(e) => e.stopPropagation()}>
                          <div className="pp-row-btns">
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() => setSelectedUid(role.uid)}
                            >
                              {role.matchedPros.length} pros
                            </button>
                            <HoldConfirmButton
                              label="Remove"
                              holdingLabel="Hold…"
                              className="btn btn-sm"
                              onConfirm={() => {
                                void removeRole(role.uid);
                              }}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Focused Role Inspector & Matched Professionals */}
          {selectedRole && (
            <section className="pp-panel pp-inspector">
              <div className="pp-panel-head">
                <div>
                  <h3>{selectedRole.title} — {selectedRole.specialization}</h3>
                </div>
                <div className="res-sec-right">
                  <span className="count-chip tnum">
                    2030: {selectedRole.growth2030 >= 0 ? '+' : ''}{selectedRole.growth2030}%
                  </span>
                  {selectedRole.roleId && (
                    <Link href={`/human-jobs?role=${selectedRole.roleId}`} className="btn btn-sm">
                      Full profession outlook →
                    </Link>
                  )}
                </div>
              </div>

              <div className="pp-insp-grid">
                <div>
                  <label className="pp-insp-label" htmlFor="pp-insp-deliv">Deliverable &amp; acceptance standard</label>
                  <textarea
                    id="pp-insp-deliv"
                    className="pp-insp-ta m-elastic"
                    rows={2}
                    value={selectedRole.deliverables}
                    onChange={(e) => updateRoleField(selectedRole.uid, { deliverables: e.target.value })}
                  />
                  <div className="pp-tier-block">
                    <strong>Essential human capabilities</strong>
                    <p>{selectedRole.capabilities.essential.map((c) => c.name).join(' · ') || 'Structured judgment & domain ownership'}</p>
                    <strong>Highly valuable</strong>
                    <p>{selectedRole.capabilities.valuable.map((c) => c.name).join(' · ') || 'Cross-functional communication'}</p>
                  </div>
                </div>

                <div>
                  <strong className="pp-insp-label">Matched MadeVisa professionals</strong>
                  {selectedRole.matchedPros.length === 0 ? (
                    <p className="pp-muted">
                      No direct profile matches yet—publish your project table to invite applications from specialists.
                    </p>
                  ) : (
                    <div className="pp-pros-list">
                      {selectedRole.matchedPros.map((pro) => {
                        const key = `${selectedRole.uid}:${pro.id}`;
                        const invited = invitedMap[key];
                        return (
                          <div key={pro.id} className="pp-pro-row">
                            <div>
                              <Link href={`/u/${pro.handle}`} className="pp-pro-name">
                                {pro.name}
                              </Link>
                              <div className="pp-pro-sub">
                                {pro.headline} · {pro.matchScore}% match
                              </div>
                            </div>
                            <button
                              type="button"
                              className={`btn btn-sm${invited ? '' : ' btn-ink'}`}
                              disabled={invited || invitingKey === key}
                              onClick={() => invitePro(selectedRole, pro.id, pro.name)}
                            >
                              {invited ? 'Invited' : invitingKey === key ? 'Sending…' : 'Invite'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
