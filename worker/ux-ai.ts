// Server-side Gemini AI Engine for the MadeVisa Admin UX Case Study & Evidence Center.
// Strictly uses @google/genai on the server, never exposes API keys to the browser,
// and propagates honest errors if GEMINI_API_KEY is missing or fails (no fake AI fallbacks).

import { GoogleGenAI, Type } from '@google/genai';
import type { Env } from './db';
import { PRODUCT_INVENTORY, type IndeedSlide, type LiveMetrics } from './ux-inventory';

const MODEL = 'gemini-4-hydrogen';

export function getGeminiApiKey(env: Env): string {
  const fromEnv = (env.GEMINI_API_KEY ?? '').trim();
  if (fromEnv) return fromEnv;
  if (typeof process !== 'undefined' && process.env?.GEMINI_API_KEY) {
    return String(process.env.GEMINI_API_KEY).trim();
  }
  return '';
}

function getClient(env: Env): GoogleGenAI {
  const apiKey = getGeminiApiKey(env);
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY to your Cloudflare Worker secrets (or .dev.vars locally) to enable AI Product Analysis and Case Study Writing.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const TRUTH_SYSTEM_INSTRUCTION = `You are a Principal UX Designer and Design Systems Lead helping the creator of MadeVisa (madevisa.com) craft an honest, rigorous, portfolio-grade UX Case Study tailored for an Indeed UX/UI Designer contract interview.

NON-NEGOTIABLE TRUTHFULNESS RULES:
1. Ground EVERY verified product claim strictly in the provided VERIFIED_INVENTORY and LIVE_D1_METRICS JSON.
2. NEVER invent features, user accounts/registrations, conversion lifts, A/B test results, user interview quotes, Figma links, or team members that do not exist in the provided data.
3. Explicitly distinguish:
   - VERIFIED functionality (observed directly in codebase or D1)
   - INFERRED / AI HYPOTHESES (clearly labeled as hypotheses or proposals)
   - MISSING INFORMATION / UNAVAILABLE METRICS (honestly acknowledged)
4. MadeVisa uses Cloudflare Workers + Cloudflare D1 (NOT Supabase) and intentionally has NO candidate accounts/login.
5. Write in crisp, natural, senior product-designer prose. Zero generic marketing clichés, zero filler buzzwords, concrete UX reasoning.`;

function compactContext(metrics: LiveMetrics) {
  return {
    verifiedInventory: {
      productName: PRODUCT_INVENTORY.productName,
      domain: PRODUCT_INVENTORY.domain,
      stack: PRODUCT_INVENTORY.stack,
      routes: PRODUCT_INVENTORY.routes,
      searchAndFiltering: PRODUCT_INVENTORY.searchAndFiltering,
      candidateJourney: PRODUCT_INVENTORY.candidateJourney,
      missingPlatformFeatures: PRODUCT_INVENTORY.missingPlatformFeatures,
      designSystem: {
        typography: PRODUCT_INVENTORY.designSystem.typography,
        colors: PRODUCT_INVENTORY.designSystem.colors,
        components: PRODUCT_INVENTORY.designSystem.components,
        breakpoints: PRODUCT_INVENTORY.designSystem.breakpoints,
      },
      seoArchitecture: PRODUCT_INVENTORY.seoArchitecture,
    },
    liveD1Metrics: {
      dataSource: metrics.dataSource,
      dateRange: metrics.dateRange,
      totals: metrics.totals,
      percentages: metrics.percentages,
      topCountries: metrics.topCountries.slice(0, 8),
      platforms: metrics.platforms.slice(0, 8),
      unavailableMetrics: metrics.unavailableMetrics.map((u) => `${u.metric}: ${u.reason}`),
    },
  };
}

export async function aiRunProductAnalysis(env: Env, metrics: LiveMetrics): Promise<Record<string, unknown>> {
  const ai = getClient(env);
  const ctx = compactContext(metrics);

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Analyze the real MadeVisa product based ONLY on the verified inventory and live D1 metrics below. Return a structured JSON analysis suitable for an Indeed UX/UI Designer portfolio case study.\n\nCONTEXT:\n${JSON.stringify(ctx)}`,
    config: {
      systemInstruction: TRUTH_SYSTEM_INSTRUCTION,
      temperature: 0.35,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          whatItDoes: { type: Type.STRING },
          problemSolved: { type: Type.STRING },
          targetUsers: { type: Type.STRING },
          mainJourneys: { type: Type.STRING },
          keyFeatures: { type: Type.STRING },
          techArchitecture: { type: Type.STRING },
          creatorContribution: { type: Type.STRING },
          verifiedItems: { type: Type.ARRAY, items: { type: Type.STRING } },
          inferredItems: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingItems: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'whatItDoes',
          'problemSolved',
          'targetUsers',
          'mainJourneys',
          'keyFeatures',
          'techArchitecture',
          'creatorContribution',
          'verifiedItems',
          'inferredItems',
          'missingItems',
        ],
      },
    },
  });

  const text = (response.text ?? '').trim();
  if (!text) throw new Error('Gemini returned an empty product analysis response.');
  return JSON.parse(text) as Record<string, unknown>;
}

export async function aiWriteCaseStudySection(
  env: Env,
  slug: string,
  sectionTitle: string,
  metrics: LiveMetrics,
  evidenceSummaries: { title: string; category: string; description: string; verificationStatus: string }[],
  existingContent: Record<string, unknown>,
  authorNotes: string
): Promise<Record<string, unknown>> {
  const ai = getClient(env);
  const ctx = compactContext(metrics);

  const prompt = `Draft / refine the UX Case Study section "${sectionTitle}" (slug: "${slug}") for the creator's Indeed UX/UI Designer application.

Use the verified MadeVisa codebase inventory, live D1 metrics, uploaded evidence items, existing content, and author notes below.
Keep the same top-level JSON structure as existingContent (preserving structured arrays/objects where present) while elevating clarity, specificity, and UX craft.
Clearly label any inferred UX hypotheses or proposed experiments so they can never be mistaken for completed research or live A/B tests.

EVIDENCE ATTACHED TO THIS SECTION:
${JSON.stringify(evidenceSummaries)}

AUTHOR NOTES / GUIDANCE:
${authorNotes || 'None provided.'}

EXISTING SECTION JSON SHAPE TO MATCH AND IMPROVE:
${JSON.stringify(existingContent)}

VERIFIED PRODUCT CONTEXT:
${JSON.stringify(ctx)}

Return ONLY valid JSON matching the exact keys of EXISTING SECTION JSON SHAPE (you may include a concise "aiEditorialNote" string summarizing what was strengthened and what evidence is still needed).`;

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      systemInstruction: TRUTH_SYSTEM_INSTRUCTION,
      temperature: 0.4,
      responseMimeType: 'application/json',
    },
  });

  const text = (response.text ?? '').trim();
  if (!text) throw new Error('Gemini returned an empty response while drafting this section.');
  return JSON.parse(text) as Record<string, unknown>;
}

export async function aiSuggestDesignImprovements(
  env: Env,
  feature: string,
  problem: string,
  currentDecision: string,
  metrics: LiveMetrics
): Promise<{ suggestions: string[]; rationale: string; indeedAngle: string }> {
  const ai = getClient(env);
  const ctx = compactContext(metrics);

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Provide a crisp, senior UX critique and concrete improvement suggestions for this MadeVisa feature/decision.
Feature: ${feature}
Problem: ${problem}
Current Design Decision: ${currentDecision}

Verified Product Context:
${JSON.stringify(ctx)}`,
    config: {
      systemInstruction: TRUTH_SYSTEM_INSTRUCTION,
      temperature: 0.4,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          rationale: { type: Type.STRING },
          indeedAngle: { type: Type.STRING },
        },
        required: ['suggestions', 'rationale', 'indeedAngle'],
      },
    },
  });

  const text = (response.text ?? '').trim();
  if (!text) throw new Error('Gemini returned an empty critique response.');
  return JSON.parse(text) as { suggestions: string[]; rationale: string; indeedAngle: string };
}

export async function aiOrganizeEvidence(
  env: Env,
  items: { id: string; title: string; description: string; category: string; relatedFeature: string; evidenceType: string }[]
): Promise<{ mappings: { id: string; sectionSlug: string; category: string; reason: string }[] }> {
  const ai = getClient(env);
  const validSlugs = ['overview', 'analysis', 'research', 'search', 'journey', 'design-system', 'decisions', 'handoff', 'analytics', 'experiments'];

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Assign each UX evidence artifact below to the single best MadeVisa case study section slug from this exact allowed list: ${validSlugs.join(', ')}. Also refine its category (screenshot | figma | before_after | research | metric | code_ref | pdf) and give a 1-sentence reason.\n\nEVIDENCE ITEMS:\n${JSON.stringify(items)}`,
    config: {
      systemInstruction: TRUTH_SYSTEM_INSTRUCTION,
      temperature: 0.2,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          mappings: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                sectionSlug: { type: Type.STRING },
                category: { type: Type.STRING },
                reason: { type: Type.STRING },
              },
              required: ['id', 'sectionSlug', 'category', 'reason'],
            },
          },
        },
        required: ['mappings'],
      },
    },
  });

  const text = (response.text ?? '').trim();
  if (!text) throw new Error('Gemini returned an empty organization response.');
  const parsed = JSON.parse(text) as { mappings: { id: string; sectionSlug: string; category: string; reason: string }[] };
  parsed.mappings = (parsed.mappings ?? []).map((m) => ({
    ...m,
    sectionSlug: validSlugs.includes(m.sectionSlug) ? m.sectionSlug : 'overview',
  }));
  return parsed;
}

export async function aiBuildIndeedDeck(
  env: Env,
  sections: Record<string, Record<string, unknown>>,
  metrics: LiveMetrics,
  evidenceSummary: { title: string; sectionSlug: string; category: string }[],
  manualMetrics: { name: string; value: string; unit: string; dateRange: string; source: string }[],
  decisions: { title: string; feature: string; problem: string; rationale: string }[]
): Promise<IndeedSlide[]> {
  const ai = getClient(env);
  const ctx = compactContext(metrics);

  const slideTitles = [
    '1. Title & Context',
    '2. Problem Statement',
    '3. Product Overview & Role',
    '4. User Research & UX Hypotheses',
    '5. Candidate Journey',
    '6. Search & Filtering Experience',
    '7. Job Discovery & Job Details UX',
    '8. Responsive Experience',
    '9. Design System & Components',
    '10. Key Design Decisions & Iterations',
    '11. Development & Engineering Collaboration',
    '12. Analytics & Real Product Data',
    '13. Proposed Experiments & UX Roadmap',
    '14. Key Takeaways & Fit for Indeed',
  ];

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Create the exact 14-slide presentation deck titled "Indeed UX Designer Application | MadeVisa Case Study".
You MUST output exactly 14 slides numbered 1 to 14 matching these exact slide topics in order:
${slideTitles.join('\n')}

Each slide must have:
- number (1..14)
- title (concise slide title)
- subtitle (1-line framing)
- headline (strong, concrete 1-sentence takeaway)
- bullets (3 to 4 crisp, factual bullets — no buzzword fluff)
- evidenceCue (which real screenshot/diagram/artifact from the Evidence Library to place on this slide)
- speakerNotes (2-3 sentences the designer can say live in an Indeed portfolio review)
- tag ("Verified" | "Hypothesis" | "Proposed")

NEVER include private admin emails or internal ops secrets. NEVER invent metrics or research that do not exist.

CASE STUDY SECTIONS:
${JSON.stringify(sections)}

VERIFIED EVIDENCE ITEMS:
${JSON.stringify(evidenceSummary)}

MANUAL METRICS (WITH SOURCE & DATE):
${JSON.stringify(manualMetrics)}

DESIGN DECISIONS:
${JSON.stringify(decisions)}

VERIFIED PRODUCT CONTEXT & D1 METRICS:
${JSON.stringify(ctx)}`,
    config: {
      systemInstruction: TRUTH_SYSTEM_INSTRUCTION,
      temperature: 0.35,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          slides: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                number: { type: Type.INTEGER },
                title: { type: Type.STRING },
                subtitle: { type: Type.STRING },
                headline: { type: Type.STRING },
                bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
                evidenceCue: { type: Type.STRING },
                speakerNotes: { type: Type.STRING },
                tag: { type: Type.STRING },
              },
              required: ['number', 'title', 'subtitle', 'headline', 'bullets', 'evidenceCue', 'speakerNotes', 'tag'],
            },
          },
        },
        required: ['slides'],
      },
    },
  });

  const text = (response.text ?? '').trim();
  if (!text) throw new Error('Gemini returned an empty slide deck response.');
  const parsed = JSON.parse(text) as { slides: IndeedSlide[] };
  if (!Array.isArray(parsed.slides) || parsed.slides.length === 0) {
    throw new Error('Gemini did not return a valid 14-slide deck.');
  }
  return parsed.slides.map((s, idx) => ({
    ...s,
    number: idx + 1,
    tag: s.tag === 'Hypothesis' || s.tag === 'Proposed' ? s.tag : 'Verified',
  }));
}
