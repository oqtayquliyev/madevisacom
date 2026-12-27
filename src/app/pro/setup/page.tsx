import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser, safeNext } from '@/lib/session.ts';
import { getProfile } from '@/lib/users.ts';
import { specializationTitles } from '@/lib/humanJobs.ts';
import { SpecializationsInput, TagPicker } from '@/components/SpecializationsInput.tsx';
import { proGaps, LANGUAGES } from '@/lib/pros.ts';
import { COUNTRIES } from '@/lib/countries.ts';
import { ROLES, ROLE_KEYS } from '@/lib/roles.ts';
import { AppShell } from '@/components/AppShell.tsx';
import { PortfolioPicker } from '@/components/PortfolioPicker.tsx';
import { portfolioImages } from '@/lib/portfolio.ts';
import { suggestRoles } from '@/lib/roleMarket.ts';
import { proProfileAction } from '@/app/actions/market.ts';
import { ProSetupForm } from '@/components/ProSetupForm.tsx';
import { AvatarForm, SideSwitch } from '@/components/SettingsExtras.tsx';
import { ActionForm, SubmitButton } from '@/components/FormKit.tsx';
import { profileAction } from '@/app/actions/account.ts';

const flag = (code: string) => (/^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)) : '');
import { LinkedInIcon } from '@/components/ProBits.tsx';
import { HumanSkillPicker } from '@/components/human/HumanSkillPicker.tsx';
import { capLabel, hxIndex, suggestForSpecs, within } from '@/lib/human/store.ts';

export const metadata: Metadata = { title: 'Your professional profile', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function ProSetup({ searchParams }: { searchParams: Promise<{ next?: string; seat?: string; welcome?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  const user = await requireUser('/pro/setup');
  const p = (await getProfile(user.id))!;
  const gaps = proGaps(p);
  const langs = p.languages ? p.languages.split(',') : ['English'];
  await within(hxIndex(), 4000);
  const myTitles = p.specializations.length ? p.specializations : p.skills.map((r) => ROLES[r].name);
  const seen = new Set<string>();
  const roleTitles = [...ROLE_KEYS.map((k) => ROLES[k].name), ...specializationTitles().map((x) => x.title)]
    .filter((t) => (seen.has(t.toLowerCase()) ? false : (seen.add(t.toLowerCase()), true)))
    .sort((a, b) => a.localeCompare(b));
  return (
    <AppShell active="profile">
    <div className="wrap wrap-narrow section pro-setup">
      <h1 className="h2">{gaps.length ? 'Complete your profile to apply for projects' : 'Edit profile'}</h1>
      <p className="lead" style={{ marginTop: 8 }}>
        {gaps.length ? `Clients see it when you apply. Still needed: ${gaps.join(', ')}. It takes two minutes.` : 'Your profile is ready to apply. '}
        {gaps.length ? null : (
          <Link className="link" href={`/u/${p.handle}`}>
            See it as clients do
          </Link>
        )}
      </p>
      {/* Everything about how you appear lives here: photo, name and handle first, then the profile itself. */}
      <div className="pe-top">
        <section className="card stack pe-photo" id="photo">
          <h2 className="ps-h">Profile photo</h2>
          <AvatarForm name={p.name} avatarId={p.avatar_id} />
        </section>
        <ActionForm action={profileAction} className="card stack pe-name" id="name">
          <h2 className="ps-h">Name and profile link</h2>
          <label className="field">
            <span className="label">Name</span>
            <input className="input" name="name" defaultValue={p.name} maxLength={60} autoComplete="name" />
          </label>
          <label className="field">
            <span className="label">Handle</span>
            <input className="input" name="handle" defaultValue={p.handle} maxLength={24} />
            <span className="hint">Your profile lives at /u/{p.handle}</span>
          </label>
          <div>
            <SubmitButton pendingText="Saving…">Save</SubmitButton>
          </div>
        </ActionForm>
      </div>
      <section className="card stack pe-side" id="side">
        <h2 className="ps-h">Professional or client</h2>
        <SideSwitch current={p.account_type} />
        {p.account_type === 'pro' && p.pro_review !== 'approved' ? (
          <p className="notice small">{p.pro_review === 'rejected' ? 'Your professional profile needs changes before it can be listed. Check your notifications, then update your profile.' : 'Your professional profile is waiting for a MadeVisa review. You can take seats once it is approved.'}</p>
        ) : null}
      </section>
      <ProSetupForm action={proProfileAction} submitLabel={sp.seat ? 'Save and go back to the seat' : 'Save and apply to projects'} inReview={p.pro_review === 'approved' && Boolean(p.headline)}>
        <input type="hidden" name="next" value={next} />
        <section className="card ps-card">
          <h2 className="ps-h">
            Primary <span>Required to apply</span>
          </h2>
          <label className="field" data-box="headline">
            <span className="label">Headline *</span>
            <input className="input" name="headline" defaultValue={p.headline} maxLength={90} placeholder="Product designer for B2B SaaS onboarding" />
            <span className="ps-err">At least 10 characters: what you do and for whom.</span>
          </label>
          <div className="field" data-box="specializations">
            <span className="label">Roles you work as *</span>
            <SpecializationsInput name="specializations" initial={myTitles} specs={roleTitles} suggestions={suggestRoles(myTitles)} />
            <span className="ps-err">Pick at least one role.</span>
          </div>
          <div className="field" data-box="humanSkills">
            <span className="label">Human strengths you bring</span>
            <span className="tiny muted" style={{ display: 'block', marginBottom: 6 }}>Beyond the job title: the judgment, care or responsibility you contribute to a team. Clients see these next to your roles.</span>
            <HumanSkillPicker initial={p.human_skills.map((id) => ({ id, name: capLabel(id) }))} suggestions={await suggestForSpecs(myTitles, p.human_skills)} />
          </div>
          <label className="field" data-box="bio">
            <span className="label">Overview *</span>
            <textarea className="textarea" name="bio" defaultValue={p.bio} maxLength={1200} style={{ minHeight: 140 }} placeholder="What you are great at, the kind of products you have worked on, and how you like to work." />
            <span className="ps-err">At least 40 characters. Clients read this first.</span>
          </label>
        </section>

        <details className="card ps-card ps-more">
          <summary>
            <span>
              <b>More details</b> <em>Optional</em> <em className="ps-left" data-left="" />
            </span>
            <i>Profiles with a photo of their work, LinkedIn and rates get hired up to 3× more often. Each one adds to your score.</i>
          </summary>
          <div className="ps-grid">
            <label className="field ps-span" data-box="linkedin">
              <span className="label row" style={{ ['--gap' as string]: '6px', display: 'inline-flex' }}>
                <LinkedInIcon size={16} /> LinkedIn profile
              </span>
              <input className="input" name="linkedin" defaultValue={p.linkedin_url} inputMode="url" maxLength={200} placeholder="linkedin.com/in/your-name" />
              <span className="hint">Adds a verified badge clients trust.</span>
            </label>
            <label className="field" data-box="country">
              <span className="label">Country</span>
              <select className="select" name="country" defaultValue={p.country ?? ''}>
                <option value="">Choose…</option>
                {COUNTRIES.map(([code, name]) => (
                  <option key={code} value={code}>
                    {flag(code)} {name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field" data-box="years">
              <span className="label">Years of experience</span>
              <input className="input" name="years" type="number" min={0} max={60} defaultValue={p.years_experience ?? ''} placeholder="e.g. 5" />
            </label>
            <label className="field" data-box="hourly">
              <span className="label">Hourly rate ($/h)</span>
              <input className="input" name="hourly" inputMode="decimal" defaultValue={p.hourly_rate_cents ? String(p.hourly_rate_cents / 100) : ''} placeholder="e.g. 45" />
            </label>
            <label className="field" data-box="rate">
              <span className="label">Fixed price from ($)</span>
              <input className="input" name="rate" inputMode="decimal" defaultValue={p.rate_cents ? String(p.rate_cents / 100) : ''} placeholder="e.g. 300" />
            </label>
            <div className="field ps-span">
              <span className="label">Languages</span>
              <TagPicker name="languages" initial={langs} options={[...LANGUAGES]} max={8} placeholder="Add a language" />
            </div>
            <div className="field ps-span">
              <span className="label">Portfolio images</span>
              <PortfolioPicker initial={await portfolioImages(user.id)} />
            </div>
            <label className="field ps-span" data-box="portfolioUrl">
              <span className="label">Portfolio link</span>
              <input className="input" name="portfolioUrl" defaultValue={p.portfolio_url ?? ''} maxLength={300} placeholder="https://" />
            </label>
            <label className="check ps-span">
              <input type="checkbox" name="available" defaultChecked={Boolean(p.available)} />
              <span>Available for work</span>
            </label>
          </div>
        </details>
      </ProSetupForm>
    </div>
    </AppShell>
  );
}
