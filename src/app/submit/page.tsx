import type { Metadata } from 'next';
import { requireUser } from '@/lib/session.ts';
import { env } from '@/lib/env.ts';
import { getPricing } from '@/lib/settings.ts';
import { presetAmounts } from '@/lib/budget.ts';
import { getProfile } from '@/lib/users.ts';
import { SubmitWizard, type WizardInitial } from '@/components/SubmitWizard.tsx';
import { duplicateInput, getProductBySlug } from '@/lib/tables.ts';
import { isRole, cleanRoleLabel, lensFor, type RoleKey } from '@/lib/roles.ts';
import { specializationTitles } from '@/lib/humanJobs.ts';
import { getProjectPlan } from '@/lib/human/projectIntelligence.ts';

export const metadata: Metadata = { title: 'Publish a project' };
export const dynamic = 'force-dynamic';

export default async function SubmitPage({ searchParams }: { searchParams: Promise<{ from?: string; role?: string; plan?: string }> }) {
  const { from, role, plan } = await searchParams;
  const backUrl = plan ? `/submit?plan=${encodeURIComponent(plan)}` : role ? `/submit?role=${encodeURIComponent(role)}` : '/submit';
  const user = await requireUser(backUrl);
  const preRole = cleanRoleLabel(role) || undefined;
  const e = env();
  const rules = await getPricing(e);
  const profile = await getProfile(user.id);
  // "Duplicate this table" or "Publish from Project Planner Interactive Table".
  let initial: WizardInitial | undefined;
  let fromPlan = false;
  if (plan) {
    const saved = await getProjectPlan(plan);
    if (saved && saved.roles.length) {
      fromPlan = true;
      const totalCents = saved.roles.reduce((s, r) => s + (Number(r.budgetCents) || 0), 0);
      const descParts = [
        saved.brief?.trim(),
        saved.objectives.length ? `Objectives: ${saved.objectives.join('; ')}.` : '',
        saved.outcomes.length ? `Expected outcomes: ${saved.outcomes.join('; ')}.` : '',
      ].filter(Boolean);
      initial = {
        draft: {
          name: saved.title.slice(0, 80),
          tagline: `${saved.projectType} · ${saved.roles.length} coordinated roles`.slice(0, 120),
          description: descParts.join('\n\n').slice(0, 1200) || `Multi-role ${saved.projectType} project planned on MadeVisa.`,
          category: saved.category || 'Software development',
          stage: 'prototype',
          question: `What is the highest-leverage risk or trade-off in your role on "${saved.title}", and how would you solve it?`.slice(0, 260),
          deadlineDays: 14,
          visibility: 'public',
          anonymous: false,
        },
        roles: [],
        cents: [],
        specials: saved.roles.slice(0, rules.maxSeats).map((r) => ({
          label: r.title,
          role: isRole(r.lens) ? r.lens : lensFor(r.title),
          cents: Number(r.budgetCents) || 25000,
          requirements: r.requirements,
          responsibilities: [r.responsibilities, r.deliverables ? `Deliverables: ${r.deliverables}` : ''].filter(Boolean).join('\n'),
          skills: [...r.capabilities.essential, ...r.capabilities.valuable].slice(0, 6).map((c) => ({ id: c.id, name: c.name })),
        })),
        workOrder: saved.workOrder,
        budgetCents: totalCents,
      };
    }
  } else if (from) {
    const src = await getProductBySlug(from);
    const copy = src ? await duplicateInput(user.id, src.id) : null;
    if (copy) {
      const all = (copy.seats as { role: unknown; rewardCents: unknown; label?: unknown }[]).filter((s) => isRole(s.role));
      const seats = all.filter((s) => !s.label);
      const specials = all.filter((s) => typeof s.label === 'string' && s.label).map((s) => ({ label: String(s.label), role: s.role as RoleKey }));
      initial = {
        draft: {
          name: String(copy.name),
          tagline: String(copy.tagline),
          url: String(copy.url ?? ''),
          description: String(copy.description),
          category: String(copy.category),
          audience: String(copy.audience),
          stage: String(copy.stage),
          question: String(copy.question),
          instructions: String(copy.instructions ?? ''),
          competitors: String(copy.competitors ?? ''),
          testScope: String(copy.testScope ?? ''),
          deadlineDays: 7,
          visibility: copy.visibility === 'private' ? 'private' : 'public',
          anonymous: Boolean(copy.anonymous),
        },
        roles: seats.map((s) => s.role as RoleKey),
        cents: seats.map((s) => Number(s.rewardCents) || 0),
        specials,
        workOrder: copy.workOrder === 'sequential' ? 'sequential' : 'parallel',
        budgetCents: Number(copy.budgetCents) || undefined,
      };
    }
  }
  return (
    <div className="wrap section tb-wrap">
      {preRole ? <p className="notice notice-ok small" style={{ marginBottom: 18 }}>Added <b>{preRole}</b>. Add at least two more roles.</p> : null}
      {fromPlan ? <p className="notice notice-ok small" style={{ marginBottom: 18 }}>Loaded your interactive project table with every role, budget, deliverable, and human capability. Review and publish below.</p> : initial ? <p className="notice small" style={{ marginBottom: 18 }}>Copied from your earlier project. Nothing is published until the last step.</p> : null}
      <SubmitWizard
        minCents={e.rewards.minCents}
        feeTiers={rules.feeTiers}
        minHourlyCents={e.rewards.minHourlyCents}
        rules={{ maxSeats: rules.maxSeats, presets: presetAmounts(rules), tiers: rules.tiers, hasCustom: Boolean(rules.custom), depositAboveCents: rules.depositAboveCents, depositPercent: rules.depositPercent }}
        country={profile?.country ?? ''}
        initial={initial}
        specs={specializationTitles().map((x) => x.title)}
        preRole={preRole}
      />
    </div>
  );
}
