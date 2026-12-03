import { arrowCircle, BOOK_TITLE, BOOK_URL, button, dialog, esc, icon, layout, win } from '../html';
import { textPages } from '../../content/pages';
import { BOOK_INSIDE, DEFAULT_BOOK_PROMO, GENERAL_INSIGHT } from '../../content/bookPromo';

export function cvMatch(): Response {
  const body = `<section class="cv-studio">
  <div class="cv-studio-grid">
    <div class="cv-studio-main">
      <div class="hero-kicker-line">
        <span>100% browser-local</span><span aria-hidden="true">·</span>
        <span>Zero server uploads</span><span aria-hidden="true">·</span>
        <span>Free forever</span>
      </div>
      <h1 class="page-hero-h1">See how well your CV fits every open role</h1>
      <p class="page-hero-lead">Add your CV once in this browser. Every job page on MadeVisa immediately breaks down your match across skills, seniority, languages, and education — with exact gaps to close.</p>

      <div class="cv-drop-card" id="cv-dropzone">
        <div id="cv-app">
          <div class="cv-drop-head">
            <span class="cv-drop-ico" aria-hidden="true">${icon('cv', 28)}</span>
            <div>
              <h2 class="wiz-h">Add your CV once</h2>
              <p class="cv-drop-sub">Drop a PDF, Word (.docx), .odt, .rtf or .txt file here — up to 5 MB. Your file never leaves your device.</p>
            </div>
          </div>
          <div class="field-row-stacked cv-file-box">
            <label for="cv-file">Choose or drop your CV file</label>
            <input type="file" id="cv-file" accept=".pdf,.docx,.odt,.rtf,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain">
          </div>
          <div class="cv-alt-row">
            <span>Prefer not to pick a file?</span>
            <a href="#" id="cv-paste-link" class="cv-paste-trigger">Paste CV text directly →</a>
          </div>
          <div id="cv-paste" hidden>
            <label for="cv-text" class="sr-only">CV text</label>
            <textarea id="cv-text" rows="8" placeholder="Paste the full text of your CV here…"></textarea>
            <p class="btn-row"><button type="button" class="jc-pill-btn" id="cv-paste-go">Analyze pasted CV</button></p>
          </div>
          <div id="cv-status"></div>
          <noscript><p class="empty">CV match runs locally in your browser and requires JavaScript.</p></noscript>
        </div>
      </div>
    </div>

    <div class="cv-studio-side">
      <div class="page-hero-visual cv-visual">
        <img src="/assets/3d/hero_cv_match.jpg" alt="3D optical glass prism scanning layered minimalist dossier sheets" width="800" height="600" referrerpolicy="no-referrer">
      </div>
      <div class="cv-pillars">
        <div class="cv-pillar">
          <span class="rc-num">01</span>
          <div>
            <h3>Skills &amp; stack overlap</h3>
            <p>Highlights required and nice-to-have skills found in your CV versus what the hiring team asks for.</p>
          </div>
        </div>
        <div class="cv-pillar">
          <span class="rc-num">02</span>
          <div>
            <h3>Role &amp; seniority fit</h3>
            <p>Compares your recent titles and years of experience against the role level stated in the ad.</p>
          </div>
        </div>
        <div class="cv-pillar">
          <span class="rc-num">03</span>
          <div>
            <h3>Strict local privacy</h3>
            <p>PDF and DOCX parsing runs inside your browser tab via localStorage — MadeVisa servers never receive your resume.</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>`;

  return layout({
    title: 'CV match — see how well your CV fits each job | MadeVisa',
    description: 'Add your CV once and see your match on every job abroad: skills, experience, languages and education. Your CV stays in your browser. Free.',
    path: '/cv-match',
    active: '/cv-match',
    body,
    scripts: ['/js/cv.js'],
  });
}

export function book(): Response {
  const promo = DEFAULT_BOOK_PROMO;
  const chapters = BOOK_INSIDE.map(
    (item, idx) => `<article class="book-chap">
  <span class="rc-num">${String(idx + 1).padStart(2, '0')}</span>
  <h3 class="book-chap-t">${esc(item)}</h3>
</article>`
  ).join('');

  const reviews = promo.reviews
    .filter((r) => r.published)
    .map(
      (r) => `<article class="review-card">
  <div class="review-top">
    <span class="review-stars" aria-label="${r.rating} out of 5 stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
    <span class="review-role">${esc(r.profession)}</span>
  </div>
  <p class="review-text">“${esc(r.text)}”</p>
  <strong class="review-author">${esc(r.name)}</strong>
</article>`
    )
    .join('');

  const pages = [1, 2, 3, 4, 5]
    .map(
      (n) => `<figure class="spread-frame"><img src="/book-preview/page-${n}.webp" alt="Preview page ${n} of ${esc(BOOK_TITLE)}" loading="lazy" width="240" referrerpolicy="no-referrer"><figcaption>Page 0${n}</figcaption></figure>`
    )
    .join('');

  const body = `<div class="book-editorial">
  <section class="page-hero book-hero">
    <div class="page-hero-grid book-hero-grid">
      <div class="page-hero-copy">
        <div class="hero-kicker-line">
          <span>Free MadeVisa Monograph</span><span aria-hidden="true">·</span>
          <span>40+ industries analyzed</span><span aria-hidden="true">·</span>
          <span>${promo.rating} / 5 (${promo.ratingCount} reviews)</span>
        </div>
        <h1 class="page-hero-h1">${esc(BOOK_TITLE)}</h1>
        <p class="book-stars-line" aria-label="Rated ${promo.rating} out of 5">
          <span class="review-stars">${'★'.repeat(Math.round(promo.rating))}${'☆'.repeat(5 - Math.round(promo.rating))}</span>
          <span>${promo.rating} average rating · Free PDF download</span>
        </p>
        <p class="page-hero-lead">${esc(GENERAL_INSIGHT)}</p>
        <div class="book-hero-cta">
          <a class="btn-apply book-dl-btn" href="${BOOK_URL}" target="_blank" rel="noopener">
            <span class="btn-apply-text"><span>Download free PDF</span><small>Free on Gumroad — enter $0</small></span>
            ${arrowCircle()}
          </a>
        </div>
        <p class="small book-note">Enter $0 on Gumroad to download immediately — or pay what you want to help keep MadeVisa free and independent.</p>
      </div>
      <div class="book-visual-stack">
        <div class="page-hero-visual book-3d-stage">
          <img src="/assets/3d/hero_book_edition.jpg" alt="3D editorial studio still life of hardcover monograph and optical prism on stone plinth" width="800" height="600" referrerpolicy="no-referrer">
        </div>
        <div class="book-cover-card">
          <img class="book-cover-img" src="/book-cover.webp" alt="Book cover: ${esc(BOOK_TITLE)}" width="160" referrerpolicy="no-referrer">
          <div class="book-cover-meta">
            <strong>Complete PDF Edition</strong>
            <span>40+ industries · Action plans &amp; workflows · Instant download</span>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="book-section">
    <div class="dest-region-head">
      <h2 class="dest-region-h">What’s inside the book</h2>
      <span class="dest-region-n">${BOOK_INSIDE.length} core chapters</span>
    </div>
    <div class="book-chapters">${chapters}</div>
  </section>

  <section class="book-section">
    <div class="dest-region-head">
      <h2 class="dest-region-h">Inside preview spreads</h2>
      <span class="dest-region-n">5 sample pages</span>
    </div>
    <div class="book-spreads">${pages}</div>
  </section>

  <section class="book-section">
    <div class="dest-region-head">
      <h2 class="dest-region-h">What readers say</h2>
      <span class="dest-region-n">${promo.rating} ★ across ${promo.ratingCount} readers</span>
    </div>
    <div class="book-reviews">${reviews}</div>
  </section>
</div>`;

  return layout({
    title: `${BOOK_TITLE} — Book | MadeVisa`,
    description: `${BOOK_TITLE}: how AI is changing 40+ industries, which responsibilities stay human, and how to adapt with remote work, freelancing and your own digital product.`,
    path: '/book',
    active: '/book',
    image: 'https://madevisa.com/book-cover.jpg',
    body,
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'Book', name: BOOK_TITLE, author: { '@type': 'Organization', name: 'MadeVisa' }, image: 'https://madevisa.com/book-cover.jpg', aggregateRating: { '@type': 'AggregateRating', ratingValue: promo.rating, reviewCount: promo.ratingCount } }],
  });
}

export function textPage(slug: string): Response | null {
  const p = textPages[slug];
  if (!p) return null;
  const sections = p.sections
    .map(
      (s) => `<h2 class="sec-h">${esc(s.heading)}</h2>${(s.paragraphs ?? []).map((x) => `<p>${x}</p>`).join('')}${s.bullets ? `<ul class="checks">${s.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}`
    )
    .join('');
  const others = Object.values(textPages)
    .filter((x) => x.slug !== slug)
    .map((x) => `<li><a href="/${x.slug}">${icon(x.icon)} ${esc(x.title)}</a></li>`)
    .join('');
  const body = `<div class="guide-wrap"><div class="guide-main">${win(
    esc(p.title),
    `<div class="notepad doc"><h1 class="job-h1">${esc(p.title)}</h1><p class="lead">${esc(p.intro)}</p>${sections}</div>`,
    { cls: 'white' }
  )}</div><aside class="guide-side xp-side">${win('More', `<ul class="tree">${others}</ul>`, {})}</aside></div>`;
  return layout({ title: `${p.title} | MadeVisa`, description: p.description, path: `/${p.slug}`, body });
}

export function notFound(path: string): Response {
  const body = `<div class="center-col">${dialog(
    'MadeVisa',
    'error',
    `<h1 class="dialog-h1">Page not found</h1><p>Cannot find <code>${esc(path)}</code>. Make sure the address is right, or start from one of these.</p>`,
    `${button('Jobs', '/', 'btn-default')}${button('Work visas', '/destinations')}${button('Home', '/')}`
  )}</div>`;
  return layout({ title: 'Page not found | MadeVisa', description: 'This page does not exist.', path, body, noindex: true, status: 404 });
}
