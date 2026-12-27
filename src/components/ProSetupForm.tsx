'use client';
// The professional profile form. It never clears what you typed: it submits without a form reset, marks every missing
// or wrong box red, shows how complete the profile is, and ends with a "profile in review" popup.
import { useEffect, useRef, useState, useTransition, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { FormState } from '@/app/actions/types.ts';

const PRIMARY: { name: string; label: string; ok: (v: string) => boolean; msg: string }[] = [
  { name: 'headline', label: 'Headline', ok: (v) => v.trim().length >= 10, msg: 'Write a headline of at least 10 characters.' },
  { name: 'specializations', label: 'Roles', ok: (v) => v.trim().length > 0, msg: 'Pick at least one role.' },
  { name: 'bio', label: 'Overview', ok: (v) => v.trim().length >= 40, msg: 'Write at least 40 characters about your work.' },
];
const EXTRA = ['linkedin', 'country', 'years', 'hourly', 'rate', 'portfolioUrl'];

function value(form: HTMLFormElement, name: string): string {
  const el = form.elements.namedItem(name);
  if (!el) return '';
  if (el instanceof RadioNodeList) return Array.from(el as unknown as HTMLInputElement[]).map((x) => x.value).join('\n');
  return (el as HTMLInputElement).value ?? '';
}

function score(form: HTMLFormElement): number {
  let pts = 0;
  for (const f of PRIMARY) if (f.ok(value(form, f.name))) pts += 20; // 60 for the primary three
  const extras = EXTRA.filter((n) => value(form, n).trim()).length;
  const pics = form.querySelectorAll('.pics-item, .pics img').length > 0 ? 1 : 0;
  pts += Math.round(((extras + pics) / (EXTRA.length + 1)) * 40);
  return Math.min(100, pts);
}

export function ProSetupForm({ action, children, submitLabel, inReview }: { action: (prev: FormState, fd: FormData) => Promise<FormState>; children: ReactNode; submitLabel: string; inReview: boolean }) {
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  const [pct, setPct] = useState(0);
  const [ready, setReady] = useState(false);
  const [bad, setBad] = useState<Record<string, string>>({});
  const [err, setErr] = useState('');
  const [done, setDone] = useState<string | null>(null);

  // Recompute completeness as the person types or picks (hidden inputs change without input events).
  useEffect(() => {
    const f = ref.current;
    if (!f) return;
    const tick = () => {
      const v = score(f);
      setPct(v);
      setReady(PRIMARY.every((x) => x.ok(value(f, x.name))));
      const tag = f.querySelector('.ps-left');
      if (tag) tag.textContent = v >= 100 ? 'Complete' : `+${100 - v}% left`;
    };
    tick();
    const t = setInterval(tick, 600);
    return () => clearInterval(t);
  }, []);

  // Red boxes: put .is-bad on each failing input (or its picker) and clear it as soon as it is fixed.
  useEffect(() => {
    const f = ref.current;
    if (!f) return;
    f.querySelectorAll('.is-bad').forEach((el) => el.classList.remove('is-bad'));
    for (const name of Object.keys(bad)) {
      const el = f.elements.namedItem(name) as HTMLElement | null;
      const box = (el instanceof RadioNodeList ? null : el?.closest('[data-box]')) ?? f.querySelector(`[data-box="${name}"]`);
      (box ?? el)?.classList?.add('is-bad');
    }
  }, [bad]);

  const check = (f: HTMLFormElement) => {
    const out: Record<string, string> = {};
    for (const p of PRIMARY) if (!p.ok(value(f, p.name))) out[p.name] = p.msg;
    return out;
  };

  const onInput = () => {
    if (!Object.keys(bad).length || !ref.current) return;
    const now = check(ref.current);
    const still = Object.fromEntries(Object.entries(bad).filter(([k]) => now[k] || !PRIMARY.some((p) => p.name === k)));
    if (Object.keys(still).length !== Object.keys(bad).length) setBad(still);
  };

  return (
    <form
      ref={ref}
      className="ps-form"
      noValidate
      onInput={onInput}
      onSubmit={(e) => {
        e.preventDefault();
        const f = e.currentTarget;
        const miss = check(f);
        setErr('');
        if (Object.keys(miss).length) {
          setBad(miss);
          setErr(`Fill in the red boxes: ${PRIMARY.filter((p) => miss[p.name]).map((p) => p.label).join(', ')}.`);
          f.querySelector('.is-bad, [name="' + Object.keys(miss)[0] + '"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
        const fd = new FormData(f);
        start(async () => {
          const r = await action({}, fd);
          if (r.error) {
            setErr(r.error);
            if (r.field) setBad({ [r.field]: r.error });
            return;
          }
          setBad({});
          setDone(r.next ?? '/tables');
        });
      }}
    >
      <div className="ps-progress" aria-label={`Profile ${pct}% complete`}>
        <div className="ps-progress-top">
          <b>Profile {pct}% complete</b>
          <span>{pct < 60 ? 'Fill the three primary boxes to apply' : pct < 100 ? 'Ready to apply. Details below help you get hired' : 'Complete. Nice work'}</span>
        </div>
        <div className="ps-bar">
          <i style={{ width: `${pct}%` }} />
        </div>
      </div>
      {children}
      {err ? (
        <p className="notice notice-bad small" role="alert">
          {err}
        </p>
      ) : null}
      <div className="ps-submit">
        <button type="submit" className={`btn btn-lg ${ready ? 'ps-go' : 'ps-wait'}`} disabled={pending} aria-disabled={!ready}>
          {pending ? 'Saving…' : ready ? submitLabel : 'Save profile'}
        </button>
        <span className="hint">{ready ? 'Your primary boxes are done. Save to start applying.' : 'Fill the three primary boxes to unlock applying. Nothing you typed is lost.'}</span>
      </div>
      {done ? (
        <div className="pt-overlay" role="dialog" aria-modal="true" aria-labelledby="ps-done-t">
          <div className="pt-pop">
            <span className="ps-done-ico" aria-hidden="true">✓</span>
            <b id="ps-done-t">{inReview ? 'Profile saved' : 'Your profile is in review'}</b>
            <span className="pt-sub">
              {inReview ? 'Your changes are live on your profile.' : 'We review new professional profiles within a few hours. We email you as soon as it is approved, and you can browse projects meanwhile.'}
            </span>
            <button
              type="button"
              className="btn btn-ink"
              onClick={() => {
                router.push(done);
                router.refresh();
              }}
            >
              Close
            </button>
          </div>
        </div>
      ) : null}
    </form>
  );
}
