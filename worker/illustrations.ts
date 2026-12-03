// Custom 3D architectural interactive vector lineart illustrations for MadeVisa's pages.
// Built in pure inline SVG + layered CSS 3D depth planes using MadeVisa's monochrome lineart
// + multicolored twisted-loop spectrum (#00c8ff → #2563eb → #7c3aed → #ec4899 → #ff4757 → #00d6a3).
// Interactive pointer tilt & depth parallax are wired by client/ui.ts on `[data-art3d]`.

const SPECTRUM = (id: string) => `<linearGradient id="${id}" x1="0%" y1="0%" x2="100%" y2="100%">
  <stop offset="0%" stop-color="#00c8ff"/>
  <stop offset="22%" stop-color="#2563eb"/>
  <stop offset="46%" stop-color="#7c3aed"/>
  <stop offset="68%" stop-color="#ec4899"/>
  <stop offset="84%" stop-color="#ff4757"/>
  <stop offset="100%" stop-color="#00d6a3"/>
</linearGradient>`;

const SPECTRUM_H = (id: string) => `<linearGradient id="${id}" x1="0%" y1="50%" x2="100%" y2="50%">
  <stop offset="0%" stop-color="#00c8ff"/>
  <stop offset="28%" stop-color="#2563eb"/>
  <stop offset="52%" stop-color="#7c3aed"/>
  <stop offset="76%" stop-color="#ec4899"/>
  <stop offset="100%" stop-color="#00d6a3"/>
</linearGradient>`;

const ISO_GRID = `<g class="art-grid" stroke="currentColor" stroke-width="0.9" fill="none">
  <path d="M40 245 L260 135 L480 245 L260 355 Z"/>
  <path d="M95 217.5 L315 327.5 M150 190 L370 300 M205 162.5 L425 272.5"/>
  <path d="M95 272.5 L315 162.5 M150 300 L370 190 M205 327.5 L425 217.5"/>
</g>`;

function stage(name: string, label: string, back: string, mid: string, front: string, badge: string): string {
  return `<div class="mv-art3d mv-art3d-${name}" data-art3d role="img" aria-label="${label}">
  <div class="mv-art3d-glow" aria-hidden="true"></div>
  <div class="mv-art3d-stage" aria-hidden="true">
    <div class="mv-art3d-layer mv-art3d-back">${back}</div>
    <div class="mv-art3d-layer mv-art3d-mid">${mid}</div>
    <div class="mv-art3d-layer mv-art3d-front">${front}</div>
  </div>
  <div class="mv-art3d-hud" aria-hidden="true"><span>${badge}</span><span class="mv-art3d-hint">Move cursor · 3D</span></div>
</div>`;
}

/** 1. Visa Jobs (/jobs/visa-sponsorship): 3D isometric passport monolith + wireframe globe + live spectrum flight corridor. */
export function artVisaCorridor(): string {
  const back = `<svg viewBox="0 0 520 380" fill="none">
    ${ISO_GRID}
    <circle cx="350" cy="196" r="106" class="art-faint" stroke="currentColor" stroke-width="1" stroke-dasharray="4 6"/>
  </svg>`;

  const mid = `<svg viewBox="0 0 520 380" fill="none">
    <defs>${SPECTRUM('vg-spec')}${SPECTRUM_H('vg-arc')}</defs>
    <!-- 3D Isometric Passport Monolith (left) -->
    <g class="art-float-slow">
      <polygon points="104,104 196,68 232,86 140,122" class="art-fill-soft" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
      <polygon points="104,104 140,122 140,266 104,248" class="art-fill-mid" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
      <polygon points="140,122 232,86 232,230 140,266" class="art-fill-front" stroke="url(#vg-spec)" stroke-width="2" stroke-linejoin="round"/>
      <!-- Passport inner architectural crest & lines -->
      <ellipse cx="186" cy="156" rx="22" ry="26" transform="skewY(-21)" stroke="currentColor" stroke-width="1.4"/>
      <ellipse cx="186" cy="156" rx="10" ry="26" transform="skewY(-21)" stroke="currentColor" stroke-width="1.1" opacity="0.65"/>
      <line x1="164" y1="165" x2="208" y2="147" stroke="currentColor" stroke-width="1.1" opacity="0.65"/>
      <line x1="158" y1="224" x2="214" y2="202" stroke="url(#vg-spec)" stroke-width="2" stroke-linecap="round"/>
      <line x1="158" y1="238" x2="196" y2="223" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity="0.65"/>
    </g>

    <!-- 3D Wireframe Destination Globe (right) -->
    <g transform="translate(350 198)">
      <circle r="76" class="art-fill-soft" stroke="currentColor" stroke-width="1.7"/>
      <ellipse rx="76" ry="26" stroke="currentColor" stroke-width="1.2" opacity="0.5"/>
      <ellipse rx="76" ry="52" stroke="currentColor" stroke-width="1" opacity="0.32"/>
      <ellipse rx="34" ry="76" stroke="currentColor" stroke-width="1.25" opacity="0.58"/>
      <ellipse rx="60" ry="76" stroke="currentColor" stroke-width="1" opacity="0.32"/>
      <ellipse rx="96" ry="30" transform="rotate(-24)" stroke="url(#vg-spec)" stroke-width="2" stroke-dasharray="9 6" class="art-orbit"/>
    </g>
  </svg>`;

  const front = `<svg viewBox="0 0 520 380" fill="none">
    <defs>${SPECTRUM_H('vg-flight')}</defs>
    <!-- Animated Relocation Corridor Arc connecting Passport → Globe -->
    <path d="M 196 146 C 236 52, 336 54, 376 154" stroke="url(#vg-flight)" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="10 7" class="art-flow"/>
    <path d="M 196 146 C 236 52, 336 54, 376 154" stroke="url(#vg-flight)" stroke-width="1" opacity="0.28"/>

    <!-- Origin & Destination Pulsing Nodes -->
    <circle cx="196" cy="146" r="5" fill="#00c8ff"/>
    <circle cx="196" cy="146" r="12" stroke="#00c8ff" stroke-width="1.4" class="art-pulse"/>
    <circle cx="376" cy="154" r="5.5" fill="#00d6a3"/>
    <circle cx="376" cy="154" r="13" stroke="#00d6a3" stroke-width="1.4" class="art-pulse art-delay-1"/>

    <!-- Floating 3D Wireframe Route Plaques -->
    <g class="art-float-fast">
      <rect x="242" y="42" width="118" height="32" rx="4" class="art-chip-bg" stroke="url(#vg-flight)" stroke-width="1.5"/>
      <circle cx="258" cy="58" r="4" fill="#2563eb"/>
      <line x1="270" y1="54" x2="342" y2="54" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      <line x1="270" y1="63" x2="318" y2="63" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity="0.5"/>
    </g>
    <g class="art-float-slow">
      <rect x="330" y="282" width="132" height="36" rx="4" class="art-chip-bg" stroke="currentColor" stroke-width="1.4"/>
      <circle cx="348" cy="300" r="4.5" fill="#00d6a3"/>
      <line x1="362" y1="295" x2="442" y2="295" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      <line x1="362" y1="305" x2="416" y2="305" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity="0.5"/>
    </g>
  </svg>`;

  return stage('visa', 'Interactive 3D lineart passport and global relocation corridor illustration', back, mid, front, 'RELOCATION CORRIDOR · 3D');
}

/** 2. Work Visas (/destinations): 3D orbital armillary sphere with 3 tilted spectrum rings & destination route nodes. */
export function artWorkVisas(): string {
  const back = `<svg viewBox="0 0 520 380" fill="none">
    ${ISO_GRID}
    <circle cx="260" cy="186" r="136" class="art-faint" stroke="currentColor" stroke-width="1" stroke-dasharray="3 7"/>
  </svg>`;

  const mid = `<svg viewBox="0 0 520 380" fill="none">
    <defs>${SPECTRUM('wv-spec')}${SPECTRUM_H('wv-ring')}</defs>
    <g transform="translate(260 186)">
      <!-- Central Wireframe Sphere -->
      <circle r="86" class="art-fill-soft" stroke="currentColor" stroke-width="1.8"/>
      <ellipse rx="86" ry="24" stroke="currentColor" stroke-width="1.2" opacity="0.55"/>
      <ellipse rx="86" ry="56" stroke="currentColor" stroke-width="1" opacity="0.32"/>
      <ellipse rx="28" ry="86" stroke="currentColor" stroke-width="1.2" opacity="0.55"/>
      <ellipse rx="62" ry="86" stroke="currentColor" stroke-width="1" opacity="0.34"/>
      <line x1="0" y1="-112" x2="0" y2="112" stroke="currentColor" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.45"/>

      <!-- 3 Intersecting 3D Orbital Rings (MadeVisa Emblem Echo) -->
      <ellipse rx="146" ry="44" transform="rotate(-26)" stroke="url(#wv-spec)" stroke-width="2.2" class="art-orbit"/>
      <ellipse rx="140" ry="42" transform="rotate(28)" stroke="url(#wv-ring)" stroke-width="1.8" stroke-dasharray="10 6" class="art-orbit-rev"/>
      <ellipse rx="124" ry="38" transform="rotate(-68)" stroke="currentColor" stroke-width="1.35" opacity="0.55"/>
    </g>
  </svg>`;

  const front = `<svg viewBox="0 0 520 380" fill="none">
    <defs>${SPECTRUM('wv-dot')}</defs>
    <!-- Orbiting Destination Route Nodes -->
    <g class="art-float-fast">
      <circle cx="132" cy="126" r="6" fill="#00c8ff"/>
      <circle cx="132" cy="126" r="14" stroke="#00c8ff" stroke-width="1.4" class="art-pulse"/>
      <rect x="46" y="76" width="96" height="30" rx="4" class="art-chip-bg" stroke="currentColor" stroke-width="1.4"/>
      <line x1="60" y1="88" x2="124" y2="88" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      <line x1="60" y1="97" x2="104" y2="97" stroke="url(#wv-dot)" stroke-width="1.6" stroke-linecap="round"/>
    </g>
    <g class="art-float-slow">
      <circle cx="388" cy="134" r="6" fill="#ec4899"/>
      <circle cx="388" cy="134" r="14" stroke="#ec4899" stroke-width="1.4" class="art-pulse art-delay-1"/>
      <rect x="378" y="64" width="102" height="30" rx="4" class="art-chip-bg" stroke="url(#wv-dot)" stroke-width="1.5"/>
      <line x1="392" y1="76" x2="462" y2="76" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      <line x1="392" y1="85" x2="438" y2="85" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity="0.5"/>
    </g>
    <g class="art-float-fast">
      <circle cx="352" cy="264" r="6" fill="#00d6a3"/>
      <circle cx="352" cy="264" r="14" stroke="#00d6a3" stroke-width="1.4" class="art-pulse art-delay-2"/>
      <rect x="348" y="288" width="112" height="32" rx="4" class="art-chip-bg" stroke="currentColor" stroke-width="1.4"/>
      <line x1="364" y1="300" x2="442" y2="300" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      <line x1="364" y1="309" x2="414" y2="309" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity="0.5"/>
    </g>
    <!-- Connecting Vector Sightlines -->
    <path d="M 132 126 Q 260 156 388 134" stroke="url(#wv-dot)" stroke-width="1.8" stroke-dasharray="6 5" class="art-flow"/>
    <path d="M 132 126 Q 226 248 352 264" stroke="currentColor" stroke-width="1.3" stroke-dasharray="5 5" opacity="0.55"/>
  </svg>`;

  return stage('visas', 'Interactive 3D lineart orbital globe and international visa routes illustration', back, mid, front, '21 COUNTRY ROUTES · 3D');
}

/** 3. CV Match (/cv-match): 3D isometric stacked CV dossier sheets scanned by a hovering faceted optical prism. */
export function artCvPrism(): string {
  const back = `<svg viewBox="0 0 520 380" fill="none">
    ${ISO_GRID}
  </svg>`;

  const mid = `<svg viewBox="0 0 520 380" fill="none">
    <defs>${SPECTRUM('cv-spec')}${SPECTRUM_H('cv-beam')}</defs>
    <!-- Stacked 3D Isometric Resume Sheets -->
    <g>
      <!-- Sheet 3 (bottom) -->
      <polygon points="104,242 268,162 418,236 254,316" class="art-fill-soft" stroke="currentColor" stroke-width="1.3" opacity="0.45" stroke-linejoin="round"/>
      <!-- Sheet 2 (middle) -->
      <polygon points="104,224 268,144 418,218 254,298" class="art-fill-mid" stroke="currentColor" stroke-width="1.5" opacity="0.72" stroke-linejoin="round"/>
      <!-- Sheet 1 (top active CV sheet) -->
      <polygon points="104,206 268,126 418,200 254,280" class="art-fill-front" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>
      <!-- Isometric CV Layout Lineart on Top Sheet -->
      <ellipse cx="182" cy="198" rx="18" ry="11" stroke="url(#cv-spec)" stroke-width="1.8"/>
      <line x1="212" y1="184" x2="292" y2="145" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
      <line x1="226" y1="192" x2="286" y2="162" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.55"/>
      <line x1="168" y1="224" x2="314" y2="154" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.6"/>
      <line x1="186" y1="234" x2="338" y2="160" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.6"/>
      <line x1="204" y1="244" x2="324" y2="186" stroke="url(#cv-spec)" stroke-width="2" stroke-linecap="round"/>
      <line x1="224" y1="254" x2="352" y2="192" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.5"/>
    </g>

    <!-- Spectrum Scanline Sweeping Across the CV Sheet -->
    <g class="art-scan">
      <line x1="146" y1="186" x2="296" y2="260" stroke="url(#cv-beam)" stroke-width="3" stroke-linecap="round"/>
      <polygon points="146,186 296,260 272,272 122,198" fill="url(#cv-beam)" opacity="0.16"/>
    </g>
  </svg>`;

  const front = `<svg viewBox="0 0 520 380" fill="none">
    <defs>${SPECTRUM('cv-prism')}</defs>
    <!-- Hovering 3D Faceted Optical Wireframe Prism -->
    <g class="art-float-slow">
      <!-- Projection Light Cone -->
      <polygon points="260,126 172,202 346,202" fill="url(#cv-prism)" opacity="0.09"/>
      <line x1="260" y1="126" x2="184" y2="202" stroke="url(#cv-prism)" stroke-width="1.2" stroke-dasharray="4 5" opacity="0.7"/>
      <line x1="260" y1="126" x2="338" y2="202" stroke="url(#cv-prism)" stroke-width="1.2" stroke-dasharray="4 5" opacity="0.7"/>
      <!-- Triangular Prism Geometry -->
      <polygon points="260,34 196,130 264,154" class="art-fill-front" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
      <polygon points="260,34 328,124 264,154" class="art-fill-mid" stroke="url(#cv-prism)" stroke-width="2.2" stroke-linejoin="round"/>
      <line x1="196" y1="130" x2="328" y2="124" stroke="currentColor" stroke-width="1.1" stroke-dasharray="4 4" opacity="0.5"/>
      <circle cx="260" cy="34" r="4.5" fill="#00c8ff"/>
      <circle cx="264" cy="154" r="4.5" fill="#ec4899"/>
    </g>

    <!-- Illuminated Match Nodes -->
    <circle cx="236" cy="222" r="5" fill="#00d6a3"/>
    <circle cx="236" cy="222" r="12" stroke="#00d6a3" stroke-width="1.4" class="art-pulse"/>
    <circle cx="310" cy="184" r="5" fill="#2563eb"/>
    <circle cx="310" cy="184" r="12" stroke="#2563eb" stroke-width="1.4" class="art-pulse art-delay-1"/>
  </svg>`;

  return stage('cv', 'Interactive 3D lineart optical prism analyzing local resume sheets', back, mid, front, 'LOCAL PRISM ENGINE · 3D');
}

/** 4. Job Market (/job-market): 3D isometric ascending wireframe monolith columns + animated spectrum velocity ribbon. */
export function artJobMarket(): string {
  const back = `<svg viewBox="0 0 520 380" fill="none">
    ${ISO_GRID}
  </svg>`;

  // Helper for crisp isometric 3D wireframe bar column
  const isoBar = (cx: number, baseY: number, h: number, accent = false, delay = 0) => {
    const w = 22;
    const d = 11;
    const topY = baseY - h;
    const strokeTop = accent ? 'url(#jm-spec)' : 'currentColor';
    const sw = accent ? '2' : '1.5';
    return `<g class="art-bar-breath" style="animation-delay:${delay}s">
      <polygon points="${cx},${topY - d} ${cx + w},${topY} ${cx},${topY + d} ${cx - w},${topY}" class="art-fill-front" stroke="${strokeTop}" stroke-width="${sw}" stroke-linejoin="round"/>
      <polygon points="${cx - w},${topY} ${cx},${topY + d} ${cx},${baseY + d} ${cx - w},${baseY}" class="art-fill-mid" stroke="${strokeTop}" stroke-width="1.4" stroke-linejoin="round"/>
      <polygon points="${cx},${topY + d} ${cx + w},${topY} ${cx + w},${baseY} ${cx},${baseY + d}" class="art-fill-soft" stroke="${strokeTop}" stroke-width="1.4" stroke-linejoin="round"/>
    </g>`;
  };

  const mid = `<svg viewBox="0 0 520 380" fill="none">
    <defs>${SPECTRUM('jm-spec')}</defs>
    <!-- Back Row Isometric Columns -->
    ${isoBar(166, 214, 48, false, 0)}
    ${isoBar(222, 196, 74, false, 0.25)}
    ${isoBar(278, 178, 96, true, 0.5)}
    ${isoBar(334, 160, 118, false, 0.75)}
    <!-- Front Row Ascending Isometric Columns -->
    ${isoBar(128, 266, 44, false, 0.15)}
    ${isoBar(184, 276, 76, true, 0.35)}
    ${isoBar(240, 286, 112, false, 0.55)}
    ${isoBar(296, 296, 148, true, 0.75)}
    ${isoBar(352, 306, 192, true, 0.95)}
    ${isoBar(408, 284, 218, true, 1.15)}
  </svg>`;

  const front = `<svg viewBox="0 0 520 380" fill="none">
    <defs>${SPECTRUM_H('jm-line')}</defs>
    <!-- Live Spectrum Velocity Curve Tracing Above Peaks -->
    <path d="M 118 206 C 170 184, 206 168, 240 154 C 280 138, 316 116, 352 96 C 378 82, 396 68, 418 50" stroke="url(#jm-line)" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="12 6" class="art-flow"/>
    <!-- Peak Signal Nodes -->
    <circle cx="184" cy="186" r="4.5" fill="#00c8ff"/>
    <circle cx="296" cy="134" r="5" fill="#7c3aed"/>
    <circle cx="352" cy="96" r="5.5" fill="#ec4899"/>
    <circle cx="418" cy="50" r="6" fill="#00d6a3"/>
    <circle cx="418" cy="50" r="14" stroke="#00d6a3" stroke-width="1.5" class="art-pulse"/>
    <!-- Floating Axis Telemetry Tag -->
    <g class="art-float-fast">
      <rect x="64" y="56" width="124" height="36" rx="4" class="art-chip-bg" stroke="url(#jm-line)" stroke-width="1.5"/>
      <line x1="80" y1="70" x2="148" y2="70" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
      <line x1="80" y1="80" x2="122" y2="80" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity="0.5"/>
      <circle cx="168" cy="74" r="5" fill="#00d6a3"/>
    </g>
  </svg>`;

  return stage('market', 'Interactive 3D lineart ascending data monoliths and live hiring trend wave', back, mid, front, 'LIVE HIRING SIGNALS · 3D');
}

/** 5. Book (/book): 3D isometric hardcover monograph with fanning floating wireframe pages & refracting optical cube. */
export function artBookMonograph(): string {
  const back = `<svg viewBox="0 0 520 380" fill="none">
    ${ISO_GRID}
  </svg>`;

  const mid = `<svg viewBox="0 0 520 380" fill="none">
    <defs>${SPECTRUM('bk-spec')}${SPECTRUM_H('bk-ray')}</defs>
    <!-- 3D Isometric Hardcover Monograph Base -->
    <g class="art-float-slow">
      <!-- Bottom cover thickness -->
      <polygon points="82,226 232,150 364,216 214,292" class="art-fill-mid" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
      <polygon points="82,226 214,292 214,310 82,244" class="art-fill-soft" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
      <polygon points="214,292 364,216 364,234 214,310" class="art-fill-front" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
      <!-- Top Hardcover Face -->
      <polygon points="82,212 232,136 364,202 214,278" class="art-fill-front" stroke="url(#bk-spec)" stroke-width="2.1" stroke-linejoin="round"/>
      <!-- Architectural Cover Grid Lines -->
      <line x1="138" y1="214" x2="236" y2="164" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
      <line x1="156" y1="224" x2="232" y2="186" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.55"/>
      <line x1="180" y1="244" x2="294" y2="186" stroke="url(#bk-spec)" stroke-width="1.8" stroke-linecap="round"/>
    </g>

    <!-- Fanning Floating Wireframe Pages Lifting Upward -->
    <g class="art-float-fast">
      <polygon points="122,164 256,96 352,144 218,212" class="art-fill-soft" stroke="currentColor" stroke-width="1.35" opacity="0.7" stroke-linejoin="round"/>
      <polygon points="134,132 268,64 364,112 230,180" class="art-fill-front" stroke="url(#bk-spec)" stroke-width="1.7" stroke-linejoin="round"/>
      <line x1="172" y1="134" x2="268" y2="86" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" opacity="0.7"/>
      <line x1="188" y1="143" x2="286" y2="94" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" opacity="0.45"/>
      <line x1="204" y1="152" x2="274" y2="116" stroke="url(#bk-ray)" stroke-width="1.8" stroke-linecap="round"/>
    </g>
  </svg>`;

  const front = `<svg viewBox="0 0 520 380" fill="none">
    <defs>${SPECTRUM('bk-cube')}</defs>
    <!-- Floating 3D Faceted Wireframe Optical Cube (right) -->
    <g class="art-float-slow">
      <!-- Refracted Spectrum Rays -->
      <line x1="396" y1="144" x2="478" y2="178" stroke="#00c8ff" stroke-width="1.8" stroke-dasharray="6 5" class="art-flow"/>
      <line x1="396" y1="156" x2="472" y2="204" stroke="#ec4899" stroke-width="1.8" stroke-dasharray="6 5" class="art-flow"/>
      <line x1="396" y1="168" x2="458" y2="228" stroke="#00d6a3" stroke-width="1.8" stroke-dasharray="6 5" class="art-flow"/>
      <!-- Isometric Cube Wireframe -->
      <polygon points="396,86 446,112 396,138 346,112" class="art-fill-front" stroke="url(#bk-cube)" stroke-width="2" stroke-linejoin="round"/>
      <polygon points="346,112 396,138 396,192 346,166" class="art-fill-mid" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
      <polygon points="396,138 446,112 446,166 396,192" class="art-fill-soft" stroke="url(#bk-cube)" stroke-width="1.7" stroke-linejoin="round"/>
      <line x1="396" y1="86" x2="396" y2="192" stroke="currentColor" stroke-width="1" stroke-dasharray="3 4" opacity="0.45"/>
      <circle cx="396" cy="86" r="4.5" fill="#7c3aed"/>
      <circle cx="396" cy="138" r="4.5" fill="#00c8ff"/>
    </g>
  </svg>`;

  return stage('book', 'Interactive 3D lineart hardcover monograph with floating pages and refracting prism cube', back, mid, front, '40+ INDUSTRIES · 3D');
}
