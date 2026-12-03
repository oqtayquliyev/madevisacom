import { ago, arrowCircle, button, dialog, esc, layout, SITE } from '../html';
import { job, sameCompany, type Env, type JobRow } from '../db';
import { jobCircleFlags } from '../../shared/flags';
import { jobPath, JOB_ID_RE } from '../../shared/jobs';
import { badges, countryName, countrySlug, guideByCode, isNewJob, jobList, placeOf, shortAgoParts } from '../parts';

const JD_ICONS = {
  location:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11.2a6.5 6.5 0 1 1 13 0C18.5 15.4 12 21 12 21Z"/><circle cx="12" cy="9.8" r="2.4"/></svg>',
  mode:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
  visa:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2.8" width="16" height="18.4" rx="2.5"/><circle cx="12" cy="10.2" r="3"/><path d="M8.5 16.8h7"/></svg>',
  salary:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 12h.01M18 12h.01"/></svg>',
  briefcase:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M3 12.5h18"/></svg>',
  layers:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 9 4.8-9 4.8-9-4.8L12 3Z"/><path d="m3 12.6 9 4.8 9-4.8"/><path d="m3 17.4 9 4.8 9-4.8"/></svg>',
  globe:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3.5 9.2h17M3.5 14.8h17"/></svg>',
  copy:
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
  doc:
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h7l5 5v13a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 6 21V4.5A1.5 1.5 0 0 1 7 3Z"/><path d="M14 3v5h5M9.5 13h5M9.5 17h3.5"/></svg>',
  arrow:
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>',
};

function toneOf(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return h % 6;
}

/** /jobs/<company>/<title>-<id> and the old one-part form /jobs/<slug>-<id>. */
export async function jobPage(env: Env, url: URL, lastSegment: string): Promise<Response> {
  const id = lastSegment.split('-').pop() ?? '';
  const j = JOB_ID_RE.test(id) ? await job(env, id) : null;
  if (!j) return closed(env, url);
  const canonical = jobPath(j);
  if (decodeURIComponent(url.pathname) !== canonical) return Response.redirect(`${url.origin}${canonical}`, 301);

  const place = placeOf(j);
  const guide = j.country ? guideByCode.get(j.country) : undefined;
  const cLabel = j.country ? countryName.get(j.country) ?? j.country : '';
  const fresh = isNewJob(j.posted_at);
  const isRemote = Boolean(j.remote || j.arrangement === 'remote');
  const arrangement = j.arrangement ? j.arrangement.replace('onsite', 'On-site').replace(/^./, (c) => c.toUpperCase()) : j.remote ? 'Remote' : 'On-site';
  const timing = shortAgoParts(j.posted_at);
  const tone = toneOf(j.id || j.title);

  const host = (() => {
    try {
      return new URL(j.url).hostname.replace(/^www\./, '');
    } catch {
      return 'company site';
    }
  })();

  const applyBtn = (where: string) =>
    `<a class="btn-apply jd-apply-btn" href="${esc(j.url)}" target="_blank" rel="noopener nofollow" data-apply="${where}"><span class="btn-apply-text"><span>Apply directly</span><small>on ${esc(host)}</small></span>${arrowCircle()}</a>`;

  const crumbs = `<nav class="job-crumbs jd-crumbs" aria-label="Breadcrumb">
    <a href="/">← All jobs</a>
    ${cLabel && j.country ? `<span aria-hidden="true">/</span><a href="/jobs/in/${countrySlug(j.country)}">${esc(cLabel)}</a>` : ''}
    <span aria-hidden="true">/</span>
    <a href="/?company=${encodeURIComponent(j.company)}">${esc(j.company)}</a>
  </nav>`;

  const tagMarkup = badges(j);

  // Only include concrete, meaningful role facts — zero "Not stated" boilerplate.
  const facts: { icon: string; label: string; value: string; cls?: string }[] = [
    { icon: JD_ICONS.location, label: 'Location', value: j.location || place },
    { icon: JD_ICONS.mode, label: 'Work mode', value: arrangement, cls: isRemote ? 'jd-fact-remote' : '' },
  ];
  if (j.visa === 'offered') {
    facts.push({ icon: JD_ICONS.visa, label: 'Visa sponsorship', value: 'Sponsorship offered', cls: 'jd-fact-visa' });
  } else if (j.visa === 'not_offered') {
    facts.push({ icon: JD_ICONS.visa, label: 'Work authorization', value: 'Existing right to work', cls: 'jd-fact-warn' });
  }
  if (j.salary) {
    facts.push({ icon: JD_ICONS.salary, label: 'Compensation', value: j.salary, cls: 'jd-fact-salary' });
  }
  if (j.employment) {
    facts.push({ icon: JD_ICONS.briefcase, label: 'Contract', value: j.employment });
  }
  if (j.experience) {
    facts.push({ icon: JD_ICONS.layers, label: 'Level', value: j.experience });
  }
  if (j.department) {
    facts.push({ icon: JD_ICONS.layers, label: 'Team', value: j.department });
  }
  facts.push({ icon: JD_ICONS.globe, label: 'Careers page', value: host });

  const hero = `<section class="jd-hero tone-${tone}${fresh ? ' is-new' : ''}">
    <div class="jc-notch jd-notch" aria-label="Posted ${esc(timing.full)}" title="Posted ${esc(timing.full)}">
      <span class="jc-time-circle jd-time-circle"><b>${esc(timing.val)}</b><small>${esc(timing.unit)}</small></span>
    </div>
    <div class="jd-hero-inner">
      <div class="jd-hero-top-meta">
        <a class="jd-company-link" href="/?company=${encodeURIComponent(j.company)}">${esc(j.company)}</a>
        <span class="jd-loc-inline">${jobCircleFlags(j.country, isRemote, cLabel, 26)}<span>${esc(place)}</span></span>
        ${tagMarkup ? `<span class="jd-tags">${tagMarkup}</span>` : ''}
      </div>

      <h1 class="jd-title">${esc(j.title)}</h1>

      <div class="jd-facts-grid">
        ${facts
          .map(
            (f) => `<div class="jd-fact ${f.cls ?? ''}">
          <span class="jd-fact-ico" aria-hidden="true">${f.icon}</span>
          <div class="jd-fact-txt">
            <span class="jd-fact-k">${esc(f.label)}</span>
            <strong class="jd-fact-v">${esc(f.value)}</strong>
          </div>
        </div>`
          )
          .join('')}
      </div>

      <div class="jd-hero-cta-row">
        ${applyBtn('top')}
        <button class="jd-sec-btn" type="button" data-copy="${esc(SITE + canonical)}">${JD_ICONS.copy}<span>Copy link</span></button>
        <a class="jd-sec-btn" href="/?company=${encodeURIComponent(j.company)}"><span>More at ${esc(j.company)}</span>${JD_ICONS.arrow}</a>
      </div>
    </div>
  </section>`;

  const rawDesc = j.description
    ? j.description.replace(/<a /g, '<a rel="nofollow noopener" target="_blank" ')
    : `<p>The full job description is hosted directly on <b>${esc(j.company)}</b>’s careers page. Click <b>Apply directly</b> above to read every detail and apply.</p>`;

  const descSection = `<article class="jd-article">
    <header class="jd-article-head">
      <div class="jd-article-kicker">
        <span class="jd-article-ico" aria-hidden="true">${JD_ICONS.doc}</span>
        <h2>Role description</h2>
      </div>
      <span class="jd-article-date">Posted ${esc(ago(j.posted_at))} · ${esc(j.posted_at.slice(0, 10))}</span>
    </header>
    <div class="jd-prose notepad" id="job-desc">${rawDesc}</div>
    <footer class="jd-apply-footer tone-${tone}">
      <div class="jd-apply-footer-copy">
        <span class="jd-footer-kicker">Direct company application</span>
        <h3>Apply for ${esc(j.title)} at ${esc(j.company)}</h3>
      </div>
      <div class="jd-apply-footer-actions">
        ${applyBtn('bottom')}
      </div>
    </footer>
  </article>`;

  const visaStrip = guide
    ? `<a class="jd-visa-strip" href="/destinations/${esc(guide.slug)}">
      <div class="jd-visa-strip-l">
        ${jobCircleFlags(guide.code, false, guide.name, 34)}
        <div>
          <strong>Relocating to ${esc(guide.name)}?</strong>
          <span>${esc(guide.blurb)}</span>
        </div>
      </div>
      <span class="jd-visa-strip-go">Explore ${esc(guide.name)} work visas ${JD_ICONS.arrow}</span>
    </a>`
    : '';

  const others = await sameCompany(env, j.company, j.id, 6);
  const similar = others.length
    ? `<section class="jd-more-section">
      <div class="dest-region-head">
        <h2 class="dest-region-h">More open roles at ${esc(j.company)}</h2>
        <span class="dest-region-n">${others.length} open</span>
      </div>
      ${jobList(others)}
    </section>`
    : '';

  const mobileApplyBar = `<div class="mobile-apply-bar" role="region" aria-label="Apply for this role">
  <div class="mab-info">
    <strong class="mab-title">${esc(j.title)}</strong>
    <span class="mab-co">${esc(j.company)} · ${esc(host)}</span>
  </div>
  <a class="btn-apply mab-btn" href="${esc(j.url)}" target="_blank" rel="noopener nofollow" data-apply="mobile-sticky"><span>Apply now</span>${arrowCircle()}</a>
</div>`;

  const ld = jobPostingLd(j, canonical);
  return layout({
    title: `${j.title} at ${j.company} — ${place} | MadeVisa`,
    description: `${j.title} at ${j.company}, ${place}.${j.visa === 'offered' ? ' Visa sponsorship stated.' : ''} Posted ${ago(j.posted_at)}. Read the role description and apply directly on the company’s site.`,
    path: canonical,
    active: '/',
    body: `<div class="jd-page">${crumbs}${hero}${descSection}${visaStrip}${similar}</div>${mobileApplyBar}`,
    jsonLd: [ld],
  });
}

function jobPostingLd(j: JobRow, path: string) {
  const plain = (j.description ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const ld: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: j.title,
    description: j.description || plain || j.title,
    datePosted: j.posted_at,
    validThrough: new Date(Date.parse(j.posted_at) + 45 * 86_400_000).toISOString(),
    hiringOrganization: { '@type': 'Organization', name: j.company },
    url: `${SITE}${path}`,
    directApply: false,
  };
  if (j.country || j.city) {
    ld.jobLocation = { '@type': 'Place', address: { '@type': 'PostalAddress', ...(j.city ? { addressLocality: j.city } : {}), ...(j.country ? { addressCountry: j.country } : {}) } };
  }
  if (j.remote) {
    ld.jobLocationType = 'TELECOMMUTE';
    if (j.country) ld.applicantLocationRequirements = { '@type': 'Country', name: countryName.get(j.country) ?? j.country };
  }
  if (j.employment) {
    const map: Record<string, string> = { 'Full time': 'FULL_TIME', 'Part time': 'PART_TIME', Internship: 'INTERN', 'Contract / Freelance': 'CONTRACTOR' };
    if (map[j.employment]) ld.employmentType = map[j.employment];
  }
  return ld;
}

/** A job that has closed (or an old link from before November 2026). 410 tells search engines it's gone. */
export async function closed(_env: Env, url: URL): Promise<Response> {
  const guess = decodeURIComponent(url.pathname.split('/')[2] ?? '').replace(/-/g, ' ');
  const body = `<div class="center-col">${dialog(
    'Job not found',
    'error',
    `<h1 class="dialog-h1">This job has closed</h1><p>The company took this job down, or it’s an old link. MadeVisa only keeps jobs that are still on the company’s page and were posted in the last two weeks.</p>`,
    `${guess && url.pathname.split('/').length > 3 ? button(`Jobs at “${esc(guess)}”`, `/?q=${encodeURIComponent(guess)}`) : ''}${button('Browse fresh jobs', '/', 'btn-default')}`
  )}</div>`;
  return layout({ title: 'This job has closed | MadeVisa', description: 'This job is no longer available.', path: url.pathname, body, noindex: true, status: 410, active: '/' });
}
