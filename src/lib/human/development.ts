// Human Capability Development Platform engine:
// - Real role-linked development pathways (from hx_roles + hx_role_caps + hx_capabilities)
// - Progression calculation (Levels 1-5 with anti-farming Mastery rule)
// - 4 Trending Human Capability Infographic datasets grounded in WhoIsMoth Role Market + WEF 2025 / ILO / O*NET
// - Personal Development Dashboard summary
// - Verifiable Digital Certificates (WIM-YYYY-XXXXXXXX)
import { getDb, nowIso } from '../db.ts';
import { randomId } from '../crypto.ts';
import { ROLES as RESEARCH } from '../humanJobs.ts';
import {
  ASSESSMENT_BY_SLUG,
  ASSESSMENT_SEED,
  CAPABILITY_LEVELS,
  FORMAT_LABELS,
  levelForScore,
  type AssessmentDef,
  type AttemptSummary,
} from './assessments.ts';
import {
  ensureHuman,
  hxIndex,
  roleBrief,
  roleCaps,
  similarRoles,
  type HxIndex,
  type RoleBrief,
} from './store.ts';
import { SOURCES } from './sources.ts';

export interface RoleOption {
  id: number;
  title: string;
  industry: string;
  outlook: string;
  exposure: string;
  classification: string;
}

export interface DevPathStep {
  order: number;
  capabilityId: string;
  capabilityName: string;
  familyId: string;
  familyName: string;
  familyColor: string;
  importance: 'essential' | 'valuable' | 'complementary';
  sourceRole: 'current' | 'target' | 'shared';
  aiExposure: string;
  explanation: string;
  targetLevel: number;
  targetLevelLabel: string;
  currentLevel: number;
  currentLevelLabel: string;
  bestScore: number | null;
  gap: number;
  status: 'mastered' | 'on_track' | 'gap' | 'untested';
  distinctTestsCompleted: number;
  recommendedAssessment: {
    slug: string;
    title: string;
    formatLabel: string;
    difficultyLabel: string;
    difficultyTier: number;
    durationMinutes: number;
  } | null;
}

export interface RoleDevelopmentPath {
  currentRole: RoleBrief & {
    daily: string;
    outcome: string;
    taskAutomation: boolean;
    skillsSummary: string;
  };
  targetRole: (RoleBrief & {
    daily: string;
    outcome: string;
    taskAutomation: boolean;
  }) | null;
  steps: DevPathStep[];
  relatedRoles: Array<{
    id: number;
    title: string;
    industry: string;
    outlook: string;
    exposure: string;
    sharedCount: number;
  }>;
  summary: {
    totalCapabilities: number;
    essentialCount: number;
    assessedCount: number;
    onTargetCount: number;
    averageGap: number;
    readinessPct: number;
    nextChallengeSlug: string | null;
    nextChallengeTitle: string | null;
  };
}

export interface CertificateRecord {
  id: string;
  certCode: string;
  holderName: string;
  capabilityId: string;
  capabilityName: string;
  assessmentSlug: string;
  assessmentTitle: string;
  assessmentVersion: string;
  methodology: string;
  achievedLevel: string;
  levelNum: number;
  score: number;
  attemptId: string;
  issuedAt: string;
}

export interface TrendingInfographicsData {
  citations: Array<{ id: string; title: string; publisher: string; published: string; url: string }>;
  humanAdvantage: {
    totalCapabilities: number;
    totalRoles: number;
    bands: Array<{ label: string; count: number; pct: number; note: string; tone: 'anchored' | 'complementary' | 'transforming' }>;
    topFamilies: Array<{ id: string; name: string; color: string; capabilityCount: number; roleDemand: number; assessmentCount: number }>;
  };
  professionChanging: {
    roleTitle: string;
    industry: string;
    outlook: string;
    exposure: string;
    classification: string;
    confidence: string;
    evidence: string;
    wefRisingSkills: Array<{
      skill: string;
      shareNote: string;
      familyId: string;
      mappedAssessmentSlug: string;
    }>;
  };
  skillGap: {
    roleTitle: string;
    items: Array<{
      capabilityId: string;
      capabilityName: string;
      importance: 'essential' | 'valuable' | 'complementary';
      currentLevel: number;
      targetLevel: number;
      gap: number;
      nextSlug: string | null;
    }>;
  };
  futureValueMatrix: {
    note: string;
    rows: Array<{
      capabilityId: string;
      capabilityName: string;
      familyName: string;
      familyColor: string;
      roleDemand: number;
      essentialDemand: number;
      importanceInRole: 'essential' | 'valuable' | 'complementary';
      aiExposure: string;
      evidenceConfidence: string;
      assessmentSlug: string | null;
    }>;
  };
}

export interface DashboardSummary {
  totalAttempts: number;
  distinctAssessmentsCompleted: number;
  totalAssessmentsAvailable: number;
  highestLevelNum: number;
  highestLevelLabel: string;
  averageScore: number;
  averageAccuracy: number;
  averageConsistency: number;
  averageAdaptability: number;
  certificatesCount: number;
  weeklyActivity: Array<{ day: string; date: string; attempts: number; bestScore: number | null }>;
  familyProgress: Array<{
    familyId: string;
    familyName: string;
    color: string;
    currentLevel: number;
    currentLevelLabel: string;
    bestScore: number | null;
    completedCount: number;
    availableCount: number;
  }>;
  recentTrend: Array<{
    id: string;
    slug: string;
    title: string;
    score: number;
    level: string;
    levelNum: number;
    createdAt: string;
  }>;
  recommendedNext: Array<{
    slug: string;
    title: string;
    reason: string;
    formatLabel: string;
    difficultyLabel: string;
    durationMinutes: number;
  }>;
}

const FEATURED_ROLE_QUERIES = [
  'UX Designer',
  'Product Manager',
  'Software Engineer',
  'Business Analyst',
  'Project Manager',
  'UX Researcher',
  'Marketing Manager',
  'Human Resources',
  'Customer Success',
];

export async function searchRolesForPathway(query: string, limit = 16): Promise<RoleOption[]> {
  await ensureHuman();
  const db = await getDb();
  const q = query.trim().toLowerCase().slice(0, 64).replace(/[%_]/g, '');
  const capped = Math.min(30, Math.max(4, limit));
  if (!q) {
    return getFeaturedRoles();
  }
  const rows = await db.all<RoleOption>(
    `SELECT id, title, industry, outlook, exposure, classification
     FROM hx_roles
     WHERE status = 'published' AND search LIKE ?
     ORDER BY CASE WHEN LOWER(title) LIKE ? THEN 0 ELSE 1 END, growth_rank DESC, title ASC
     LIMIT ?`,
    [`%${q}%`, `${q}%`, capped],
  );
  return rows.map((r) => ({ ...r, id: Number(r.id) }));
}

export async function getFeaturedRoles(): Promise<RoleOption[]> {
  await ensureHuman();
  const db = await getDb();
  const out: RoleOption[] = [];
  const seen = new Set<number>();

  for (const label of FEATURED_ROLE_QUERIES) {
    const q = label.toLowerCase();
    const row = await db.get<RoleOption>(
      `SELECT id, title, industry, outlook, exposure, classification
       FROM hx_roles
       WHERE status = 'published' AND (LOWER(title) LIKE ? OR search LIKE ?)
       ORDER BY CASE WHEN LOWER(title) LIKE ? THEN 0 ELSE 1 END, growth_rank DESC, title ASC
       LIMIT 1`,
      [`%${q}%`, `%${q}%`, `${q}%`],
    );
    if (row && !seen.has(Number(row.id))) {
      seen.add(Number(row.id));
      out.push({ ...row, id: Number(row.id) });
    }
  }

  if (out.length < 8) {
    const fallback = await db.all<RoleOption>(
      `SELECT id, title, industry, outlook, exposure, classification
       FROM hx_roles
       WHERE status = 'published'
       ORDER BY growth_rank DESC, title ASC
       LIMIT 12`,
    );
    for (const r of fallback) {
      const id = Number(r.id);
      if (!seen.has(id)) {
        seen.add(id);
        out.push({ ...r, id });
      }
      if (out.length >= 9) break;
    }
  }
  return out;
}

export async function saveUserDevPath(input: {
  userId?: string | null;
  sessionKey?: string;
  currentRoleId: number;
  currentRoleTitle: string;
  targetRoleId?: number | null;
  targetRoleTitle?: string | null;
}): Promise<boolean> {
  try {
    const db = await getDb();
    const now = nowIso();
    const userId = input.userId ?? null;
    const sessionKey = (input.sessionKey ?? 'anon').slice(0, 64);

    if (userId) {
      const existing = await db.get<{ id: string }>('SELECT id FROM hx_dev_paths WHERE user_id = ? LIMIT 1', [userId]);
      if (existing) {
        await db.run(
          `UPDATE hx_dev_paths
           SET current_role_id = ?, current_role_title = ?, target_role_id = ?, target_role_title = ?, session_key = ?, updated_at = ?
           WHERE id = ?`,
          [input.currentRoleId, input.currentRoleTitle, input.targetRoleId ?? null, input.targetRoleTitle ?? null, sessionKey, now, existing.id],
        );
        return true;
      }
    } else if (sessionKey && sessionKey !== 'anon') {
      const existing = await db.get<{ id: string }>('SELECT id FROM hx_dev_paths WHERE session_key = ? AND user_id IS NULL LIMIT 1', [sessionKey]);
      if (existing) {
        await db.run(
          `UPDATE hx_dev_paths
           SET current_role_id = ?, current_role_title = ?, target_role_id = ?, target_role_title = ?, updated_at = ?
           WHERE id = ?`,
          [input.currentRoleId, input.currentRoleTitle, input.targetRoleId ?? null, input.targetRoleTitle ?? null, now, existing.id],
        );
        return true;
      }
    }

    await db.run(
      `INSERT INTO hx_dev_paths (id, user_id, session_key, current_role_id, current_role_title, target_role_id, target_role_title, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [`path_${randomId(10)}`, userId, sessionKey, input.currentRoleId, input.currentRoleTitle, input.targetRoleId ?? null, input.targetRoleTitle ?? null, now],
    );
    return true;
  } catch {
    // Graceful fallback if hx_dev_paths isn't present yet.
    return false;
  }
}

export async function getUserDevPath(input: {
  userId?: string | null;
  sessionKey?: string;
}): Promise<{ currentRoleId: number; targetRoleId: number | null } | null> {
  try {
    const db = await getDb();
    let row: { current_role_id: number; target_role_id: number | null } | undefined;
    if (input.userId) {
      row = await db.get(
        'SELECT current_role_id, target_role_id FROM hx_dev_paths WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1',
        [input.userId],
      );
    }
    if (!row && input.sessionKey && input.sessionKey !== 'anon') {
      row = await db.get(
        'SELECT current_role_id, target_role_id FROM hx_dev_paths WHERE session_key = ? ORDER BY updated_at DESC LIMIT 1',
        [input.sessionKey.slice(0, 64)],
      );
    }
    if (!row) return null;
    return {
      currentRoleId: Number(row.current_role_id),
      targetRoleId: row.target_role_id ? Number(row.target_role_id) : null,
    };
  } catch {
    return null;
  }
}

function findMatchingAssessments(capabilityId: string, familyId: string): AssessmentDef[] {
  const direct = ASSESSMENT_SEED.filter((a) => a.capabilityIds.includes(capabilityId));
  if (direct.length > 0) return direct;
  return ASSESSMENT_SEED.filter((a) => a.familyId === familyId);
}

/**
 * Compute user's earned level for a capability/family with anti-farming rule:
 * Level 5 (Professional Mastery) requires >= 90 score AND either:
 *   (a) achieved on a difficultyTier >= 4 assessment, OR
 *   (b) achieved across at least 2 distinct assessments in the capability/family.
 * Repeating the exact same tier 1-3 test caps progression at Level 4 (Advanced).
 */
function computeEarnedCapabilityLevel(
  matchingAssessments: AssessmentDef[],
  attempts: AttemptSummary[],
): { level: number; label: string; bestScore: number | null; distinctCompleted: number; nextUnplayed: AssessmentDef | null } {
  const slugSet = new Set(matchingAssessments.map((a) => a.slug));
  const relevant = attempts.filter((at) => slugSet.has(at.assessmentSlug));
  if (relevant.length === 0) {
    return {
      level: 0,
      label: 'Untested',
      bestScore: null,
      distinctCompleted: 0,
      nextUnplayed: [...matchingAssessments].sort((a, b) => (a.difficultyTier ?? 2) - (b.difficultyTier ?? 2))[0] ?? null,
    };
  }

  const distinctSlugs = new Set(relevant.map((r) => r.assessmentSlug));
  const bestScore = Math.max(...relevant.map((r) => r.score));
  const rawLevel = levelForScore(bestScore);

  let effectiveLevel = rawLevel.level;
  if (effectiveLevel === 5) {
    const hasHighTierMastery = relevant.some((r) => {
      const def = ASSESSMENT_BY_SLUG.get(r.assessmentSlug);
      return r.score >= 90 && (def?.difficultyTier ?? 2) >= 4;
    });
    const hasMultiTestMastery = distinctSlugs.size >= 2 && bestScore >= 90;
    if (!hasHighTierMastery && !hasMultiTestMastery) {
      effectiveLevel = 4;
    }
  }

  const levelDef = CAPABILITY_LEVELS[Math.max(0, Math.min(4, effectiveLevel - 1))];
  // Recommend an unplayed assessment first, or the highest-tier assessment if all played.
  const unplayed = matchingAssessments
    .filter((a) => !distinctSlugs.has(a.slug))
    .sort((a, b) => (a.difficultyTier ?? 2) - (b.difficultyTier ?? 2));
  const nextPick =
    unplayed[0] ??
    [...matchingAssessments].sort((a, b) => (b.difficultyTier ?? 2) - (a.difficultyTier ?? 2))[0] ??
    null;

  return {
    level: effectiveLevel,
    label: levelDef.label,
    bestScore,
    distinctCompleted: distinctSlugs.size,
    nextUnplayed: nextPick,
  };
}

const TARGET_LEVEL_FOR_IMPORTANCE: Record<'essential' | 'valuable' | 'complementary', number> = {
  essential: 4,
  valuable: 3,
  complementary: 2,
};

export async function buildRoleDevelopmentPath(input: {
  currentRoleId?: number | null;
  targetRoleId?: number | null;
  attempts: AttemptSummary[];
}): Promise<RoleDevelopmentPath | null> {
  await ensureHuman();
  const idx = await hxIndex();

  let roleId = input.currentRoleId ?? null;
  if (!roleId) {
    const featured = await getFeaturedRoles();
    roleId = featured[0]?.id ?? null;
  }
  if (!roleId) return null;

  const current = await roleBrief(roleId);
  if (!current) return null;

  const target =
    input.targetRoleId && input.targetRoleId !== current.id ? await roleBrief(input.targetRoleId) : undefined;

  const [curCaps, tgtCaps, relRoles] = await Promise.all([
    roleCaps(current.id),
    target ? roleCaps(target.id) : Promise.resolve([]),
    similarRoles(current.id, { limit: 6 }),
  ]);

  const merged = new Map<
    string,
    {
      capabilityId: string;
      importance: 'essential' | 'valuable' | 'complementary';
      sourceRole: 'current' | 'target' | 'shared';
      explanation: string;
      cap: (typeof curCaps)[number]['cap'];
    }
  >();

  const impRank = { essential: 3, valuable: 2, complementary: 1 } as const;

  for (const rc of curCaps) {
    merged.set(rc.capability_id, {
      capabilityId: rc.capability_id,
      importance: rc.importance,
      sourceRole: 'current',
      explanation: rc.explanation,
      cap: rc.cap,
    });
  }

  for (const rc of tgtCaps) {
    const existing = merged.get(rc.capability_id);
    if (existing) {
      merged.set(rc.capability_id, {
        ...existing,
        sourceRole: 'shared',
        importance: impRank[rc.importance] > impRank[existing.importance] ? rc.importance : existing.importance,
      });
    } else {
      merged.set(rc.capability_id, {
        capabilityId: rc.capability_id,
        importance: rc.importance,
        sourceRole: 'target',
        explanation: rc.explanation,
        cap: rc.cap,
      });
    }
  }

  const familyMap = new Map(idx.families.map((f) => [f.id, f]));

  const rawSteps: Omit<DevPathStep, 'order'>[] = [...merged.values()].map((item) => {
    const fam = familyMap.get(item.cap.family_id);
    const matching = findMatchingAssessments(item.capabilityId, item.cap.family_id);
    const earned = computeEarnedCapabilityLevel(matching, input.attempts);
    const targetLevel = TARGET_LEVEL_FOR_IMPORTANCE[item.importance];
    const targetDef = CAPABILITY_LEVELS[targetLevel - 1];
    const gap = Math.max(0, targetLevel - earned.level);

    let status: DevPathStep['status'] = 'untested';
    if (earned.level >= 5) status = 'mastered';
    else if (earned.level >= targetLevel) status = 'on_track';
    else if (earned.level > 0) status = 'gap';

    const rec = earned.nextUnplayed;
    return {
      capabilityId: item.capabilityId,
      capabilityName: item.cap.name,
      familyId: item.cap.family_id,
      familyName: fam?.name ?? item.cap.family_id,
      familyColor: fam?.color ?? '#ff5a1f',
      importance: item.importance,
      sourceRole: item.sourceRole,
      aiExposure: item.cap.ai_exposure || 'Low',
      explanation: item.explanation || item.cap.definition,
      targetLevel,
      targetLevelLabel: targetDef.label,
      currentLevel: earned.level,
      currentLevelLabel: earned.label,
      bestScore: earned.bestScore,
      gap,
      status,
      distinctTestsCompleted: earned.distinctCompleted,
      recommendedAssessment: rec
        ? {
            slug: rec.slug,
            title: rec.title,
            formatLabel: FORMAT_LABELS[rec.format ?? 'sjt'],
            difficultyLabel: rec.difficultyLabel ?? 'Independent',
            difficultyTier: rec.difficultyTier ?? 3,
            durationMinutes: rec.durationMinutes,
          }
        : null,
    };
  });

  // Order sequence: essential highest gap first -> target role transition gaps -> valuable -> complementary.
  rawSteps.sort((a, b) => {
    const impDiff = impRank[b.importance] - impRank[a.importance];
    if (impDiff !== 0) return impDiff;
    if (b.gap !== a.gap) return b.gap - a.gap;
    if (a.sourceRole === 'target' && b.sourceRole !== 'target') return -1;
    if (b.sourceRole === 'target' && a.sourceRole !== 'target') return 1;
    return a.capabilityName.localeCompare(b.capabilityName);
  });

  const steps: DevPathStep[] = rawSteps.slice(0, 12).map((s, i) => ({ ...s, order: i + 1 }));

  const assessedCount = steps.filter((s) => s.currentLevel > 0).length;
  const onTargetCount = steps.filter((s) => s.currentLevel >= s.targetLevel).length;
  const totalTarget = steps.reduce((acc, s) => acc + s.targetLevel, 0);
  const totalAchieved = steps.reduce((acc, s) => acc + Math.min(s.currentLevel, s.targetLevel), 0);
  const averageGap = steps.length ? Number((steps.reduce((acc, s) => acc + s.gap, 0) / steps.length).toFixed(1)) : 0;
  const readinessPct = totalTarget ? Math.round((totalAchieved / totalTarget) * 100) : 0;
  const nextStep = steps.find((s) => s.gap > 0 && s.recommendedAssessment) ?? steps.find((s) => s.recommendedAssessment) ?? null;

  const curResearch = RESEARCH.find((r) => r.id === Number(current.id));
  const tgtResearch = target ? RESEARCH.find((r) => r.id === Number(target.id)) : undefined;

  return {
    currentRole: {
      ...current,
      id: Number(current.id),
      daily: curResearch?.daily ?? '',
      outcome: curResearch?.outcome ?? current.outlook,
      taskAutomation: current.exposure === 'Very high' || current.exposure === 'High',
      skillsSummary: curResearch?.skills ?? '',
    },
    targetRole: target
      ? {
          ...target,
          id: Number(target.id),
          daily: tgtResearch?.daily ?? '',
          outcome: tgtResearch?.outcome ?? target.outlook,
          taskAutomation: target.exposure === 'Very high' || target.exposure === 'High',
        }
      : null,
    steps,
    relatedRoles: relRoles.map((r) => ({
      id: Number(r.id),
      title: r.title,
      industry: r.industry,
      outlook: r.outlook,
      exposure: r.exposure,
      sharedCount: r.shared,
    })),
    summary: {
      totalCapabilities: steps.length,
      essentialCount: steps.filter((s) => s.importance === 'essential').length,
      assessedCount,
      onTargetCount,
      averageGap,
      readinessPct,
      nextChallengeSlug: nextStep?.recommendedAssessment?.slug ?? null,
      nextChallengeTitle: nextStep?.recommendedAssessment?.title ?? null,
    },
  };
}

// World Economic Forum — The Future of Jobs Report 2025 (Jan 2025): top rising human skills reported by employers.
const WEF_2025_RISING_HUMAN_SKILLS = [
  {
    skill: 'Analytical thinking & systems reasoning',
    shareNote: 'Ranked #1 core skill by employers through 2030 (WEF 2025)',
    familyId: 'analytical-critical-thinking',
    mappedAssessmentSlug: 'source-verification-investigation',
  },
  {
    skill: 'Resilience, flexibility & agility',
    shareNote: 'Fastest-rising adaptive workplace capability (WEF 2025)',
    familyId: 'adaptability-resilience',
    mappedAssessmentSlug: 'cognitive-flexibility-reframing',
  },
  {
    skill: 'Leadership & social influence',
    shareNote: 'Top rising team-coordination capability across sectors (WEF 2025)',
    familyId: 'leadership-influence',
    mappedAssessmentSlug: 'leadership-under-uncertainty',
  },
  {
    skill: 'Creative thinking & original framing',
    shareNote: 'Rising employer priority as routine generation is automated (WEF 2025)',
    familyId: 'creativity-imagination',
    mappedAssessmentSlug: 'divergent-problem-reframing',
  },
  {
    skill: 'Empathy, active listening & stakeholder care',
    shareNote: 'Core interpersonal differentiator in client & team work (WEF 2025)',
    familyId: 'emotional-intelligence',
    mappedAssessmentSlug: 'emotional-shift-calibration',
  },
  {
    skill: 'Curiosity, lifelong learning & verification',
    shareNote: 'Essential for adapting workflows and auditing AI outputs (WEF 2025)',
    familyId: 'learning-curiosity',
    mappedAssessmentSlug: 'rapid-domain-transfer',
  },
];

export async function buildTrendingInfographicsData(
  pathway: RoleDevelopmentPath | null,
  idxArg?: HxIndex,
): Promise<TrendingInfographicsData> {
  const idx = idxArg ?? (await hxIndex());
  const db = await getDb();
  const totalRolesRow = await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM hx_roles WHERE status = 'published'");
  const totalRoles = Number(totalRolesRow?.n ?? RESEARCH.length);

  // A. The Human Advantage — real distribution across our published capabilities
  const totalCaps = idx.list.length;
  let anchored = 0;
  let complementary = 0;
  let transforming = 0;
  for (const cap of idx.list) {
    const exp = (cap.ai_exposure || 'Low').toLowerCase();
    if (exp.includes('low') || exp.includes('very low') || cap.basis === 'accountable' || cap.basis === 'authority') {
      anchored++;
    } else if (exp.includes('high')) {
      transforming++;
    } else {
      complementary++;
    }
  }
  const pct = (n: number) => (totalCaps > 0 ? Math.round((n / totalCaps) * 100) : 0);

  const familyStats = idx.families
    .map((f) => {
      const capsInFam = idx.list.filter((c) => c.family_id === f.id);
      const roleDemand = capsInFam.reduce((acc, c) => acc + c.roles, 0);
      const assessmentCount = ASSESSMENT_SEED.filter((a) => a.familyId === f.id).length;
      return {
        id: f.id,
        name: f.name,
        color: f.color,
        capabilityCount: capsInFam.length,
        roleDemand,
        assessmentCount,
      };
    })
    .sort((a, b) => b.roleDemand - a.roleDemand)
    .slice(0, 8);

  const citedIds = new Set(['wef-foj-2025', 'ilo-wp96', 'oecd-eo-2023', 'onet']);
  const citations = SOURCES.filter((s) => citedIds.has(s.id)).map((s) => ({
    id: s.id,
    title: s.title,
    publisher: s.publisher,
    published: s.published,
    url: s.url,
  }));

  // C. Skill Gap & D. Future Value Matrix (strictly separated metrics, never one fake AI-proof score)
  const steps = pathway?.steps ?? [];
  const matrixRows = steps.slice(0, 8).map((s) => {
    const cap = idx.caps.get(s.capabilityId);
    return {
      capabilityId: s.capabilityId,
      capabilityName: s.capabilityName,
      familyName: s.familyName,
      familyColor: s.familyColor,
      roleDemand: cap?.roles ?? 0,
      essentialDemand: cap?.essential ?? 0,
      importanceInRole: s.importance,
      aiExposure: s.aiExposure,
      evidenceConfidence: pathway?.currentRole.confidence ?? 'Medium',
      assessmentSlug: s.recommendedAssessment?.slug ?? null,
    };
  });

  return {
    citations,
    humanAdvantage: {
      totalCapabilities: totalCaps,
      totalRoles,
      bands: [
        {
          label: 'Human-anchored capabilities',
          count: anchored,
          pct: pct(anchored),
          note: 'Low direct automation exposure; grounded in interpersonal trust, ethical accountability, or embodied judgment.',
          tone: 'anchored',
        },
        {
          label: 'AI-complementary capabilities',
          count: complementary,
          pct: pct(complementary),
          note: 'Moderate AI overlap where tools accelerate analysis while humans hold framing, verification, and synthesis.',
          tone: 'complementary',
        },
        {
          label: 'Task-transforming capabilities',
          count: transforming,
          pct: pct(transforming),
          note: 'Workflows rapidly shifting toward AI-assisted drafting and oversight; demands higher review rigor.',
          tone: 'transforming',
        },
      ],
      topFamilies: familyStats,
    },
    professionChanging: {
      roleTitle: pathway?.currentRole.title ?? 'UX Designer',
      industry: pathway?.currentRole.industry ?? 'Technology & Product',
      outlook: pathway?.currentRole.outlook ?? 'Growing',
      exposure: pathway?.currentRole.exposure ?? 'Moderate',
      classification: pathway?.currentRole.classification ?? 'Human-AI Hybrid',
      confidence: pathway?.currentRole.confidence ?? 'Medium',
      evidence: pathway?.currentRole.evidence ?? 'Cross-referenced against O*NET tasks, ILO exposure methodology, and WEF 2025.',
      wefRisingSkills: WEF_2025_RISING_HUMAN_SKILLS,
    },
    skillGap: {
      roleTitle: pathway?.currentRole.title ?? 'Selected Profession',
      items: steps.slice(0, 8).map((s) => ({
        capabilityId: s.capabilityId,
        capabilityName: s.capabilityName,
        importance: s.importance,
        currentLevel: s.currentLevel,
        targetLevel: s.targetLevel,
        gap: s.gap,
        nextSlug: s.recommendedAssessment?.slug ?? null,
      })),
    },
    futureValueMatrix: {
      note: 'Each indicator is shown separately—WhoIsMoth does not merge employer demand, AI task exposure, and personal score into a single "AI-proof" number.',
      rows: matrixRows,
    },
  };
}

export function buildDashboardSummary(
  attempts: AttemptSummary[],
  certificates: CertificateRecord[],
  pathway: RoleDevelopmentPath | null,
  idx: HxIndex,
): DashboardSummary {
  const distinctSlugs = new Set(attempts.map((a) => a.assessmentSlug));
  const avg = (arr: number[]) => (arr.length ? Math.round(arr.reduce((x, y) => x + y, 0) / arr.length) : 0);

  const highestLevelNum = attempts.length ? Math.max(...attempts.map((a) => a.levelNum || levelForScore(a.score).level)) : 0;
  const highestLevelLabel = highestLevelNum > 0 ? CAPABILITY_LEVELS[Math.min(4, highestLevelNum - 1)].label : 'Not yet assessed';

  // Weekly activity (last 7 calendar days UTC)
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weeklyActivity: DashboardSummary['weeklyActivity'] = [];
  const today = new Date();
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - offset));
    const dateStr = d.toISOString().slice(0, 10);
    const matching = attempts.filter((a) => a.createdAt.slice(0, 10) === dateStr);
    weeklyActivity.push({
      day: dayNames[d.getUTCDay()],
      date: dateStr,
      attempts: matching.length,
      bestScore: matching.length ? Math.max(...matching.map((m) => m.score)) : null,
    });
  }

  // Family progression map across all 15 families
  const familyProgress = idx.families.map((f) => {
    const famAssessments = ASSESSMENT_SEED.filter((a) => a.familyId === f.id);
    const earned = computeEarnedCapabilityLevel(famAssessments, attempts);
    return {
      familyId: f.id,
      familyName: f.name,
      color: f.color,
      currentLevel: earned.level,
      currentLevelLabel: earned.label,
      bestScore: earned.bestScore,
      completedCount: earned.distinctCompleted,
      availableCount: famAssessments.length,
    };
  });

  const recentTrend = [...attempts]
    .slice(0, 10)
    .reverse()
    .map((a) => ({
      id: a.id,
      slug: a.assessmentSlug,
      title: ASSESSMENT_BY_SLUG.get(a.assessmentSlug)?.title ?? a.assessmentSlug,
      score: a.score,
      level: a.level,
      levelNum: a.levelNum || levelForScore(a.score).level,
      createdAt: a.createdAt,
    }));

  // Recommended next challenges: prioritize pathway gaps, then unplayed core tests
  const recommendedNext: DashboardSummary['recommendedNext'] = [];
  const seenRec = new Set<string>();
  if (pathway) {
    for (const step of pathway.steps) {
      if (step.gap > 0 && step.recommendedAssessment && !seenRec.has(step.recommendedAssessment.slug)) {
        seenRec.add(step.recommendedAssessment.slug);
        recommendedNext.push({
          slug: step.recommendedAssessment.slug,
          title: step.recommendedAssessment.title,
          reason: `Closes Level ${step.currentLevel} → ${step.targetLevel} gap in ${step.capabilityName}`,
          formatLabel: step.recommendedAssessment.formatLabel,
          difficultyLabel: step.recommendedAssessment.difficultyLabel,
          durationMinutes: step.recommendedAssessment.durationMinutes,
        });
      }
      if (recommendedNext.length >= 4) break;
    }
  }
  for (const a of ASSESSMENT_SEED) {
    if (recommendedNext.length >= 4) break;
    if (!distinctSlugs.has(a.slug) && !seenRec.has(a.slug)) {
      seenRec.add(a.slug);
      recommendedNext.push({
        slug: a.slug,
        title: a.title,
        reason: `Establish baseline in ${a.methodology}`,
        formatLabel: FORMAT_LABELS[a.format ?? 'sjt'],
        difficultyLabel: a.difficultyLabel ?? 'Independent',
        durationMinutes: a.durationMinutes,
      });
    }
  }

  return {
    totalAttempts: attempts.length,
    distinctAssessmentsCompleted: distinctSlugs.size,
    totalAssessmentsAvailable: ASSESSMENT_SEED.length,
    highestLevelNum,
    highestLevelLabel,
    averageScore: avg(attempts.map((a) => a.score)),
    averageAccuracy: avg(attempts.map((a) => a.accuracyPct || a.score)),
    averageConsistency: avg(attempts.map((a) => a.consistencyPct || a.score)),
    averageAdaptability: avg(attempts.map((a) => a.adaptabilityPct || a.score)),
    certificatesCount: certificates.length,
    weeklyActivity,
    familyProgress,
    recentTrend,
    recommendedNext,
  };
}

// ---------- Verifiable Digital Certificates ----------

function generateCertCode(): string {
  const year = new Date().getUTCFullYear();
  const suffix = randomId(8)
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 8)
    .toUpperCase();
  return `WIM-${year}-${suffix}`;
}

export async function issueCertificate(input: {
  userId?: string | null;
  sessionKey?: string;
  holderName: string;
  attemptId: string;
  assessmentSlug?: string;
}): Promise<{ certificate: CertificateRecord } | { error: string; status: number }> {
  await ensureHuman();
  const db = await getDb();
  const cleanName = input.holderName.trim().replace(/\s+/g, ' ').slice(0, 80);
  if (cleanName.length < 2) {
    return { error: 'Enter your full name (at least 2 characters) to issue a certificate.', status: 400 };
  }

  const attempt = await db.get<{
    id: string;
    assessment_id: string;
    user_id: string | null;
    session_key: string;
    score: number;
    level_label: string;
    created_at: string;
  }>('SELECT id, assessment_id, user_id, session_key, score, level_label, created_at FROM hx_assessment_attempts WHERE id = ?', [
    input.attemptId,
  ]);

  if (!attempt) {
    return { error: 'Assessment attempt not found.', status: 404 };
  }

  // Ownership check: caller must own the attempt via userId or sessionKey.
  const ownerMatches =
    (input.userId && attempt.user_id && attempt.user_id === input.userId) ||
    (input.sessionKey && attempt.session_key === input.sessionKey.slice(0, 64));
  if (!ownerMatches) {
    return { error: 'This attempt does not belong to your current session.', status: 403 };
  }

  const score = Number(attempt.score);
  if (score < 60) {
    return { error: 'A minimum score of 60/100 (Level 2 Developing or higher) is required to issue a completion certificate.', status: 400 };
  }

  // Return existing certificate if already issued for this attempt
  const existing = await db.get<Record<string, unknown>>('SELECT * FROM hx_certificates WHERE attempt_id = ? LIMIT 1', [attempt.id]);
  if (existing) {
    return { certificate: mapCertRow(existing) };
  }

  const def = ASSESSMENT_SEED.find((a) => a.id === attempt.assessment_id);
  if (!def) {
    return { error: 'Assessment definition not found.', status: 404 };
  }

  const idx = await hxIndex();
  const primaryCapId = def.capabilityIds[0] ?? def.familyId;
  const primaryCapName = idx.caps.get(primaryCapId)?.name ?? def.title;
  const lvl = levelForScore(score);
  const id = `cert_${randomId(10)}`;
  const certCode = generateCertCode();
  const now = nowIso();
  const achievedLevel = attempt.level_label || lvl.label;

  await db.run(
    `INSERT INTO hx_certificates
       (id, cert_code, user_id, session_key, holder_name, capability_id, capability_name, assessment_slug, assessment_title, assessment_version, methodology, achieved_level, level_num, score, attempt_id, issued_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      certCode,
      input.userId ?? null,
      (input.sessionKey ?? attempt.session_key ?? 'anon').slice(0, 64),
      cleanName,
      primaryCapId,
      primaryCapName,
      def.slug,
      def.title,
      def.version ?? 'v2.0',
      def.methodology,
      achievedLevel,
      lvl.level,
      score,
      attempt.id,
      now,
    ],
  );

  return {
    certificate: {
      id,
      certCode,
      holderName: cleanName,
      capabilityId: primaryCapId,
      capabilityName: primaryCapName,
      assessmentSlug: def.slug,
      assessmentTitle: def.title,
      assessmentVersion: def.version ?? 'v2.0',
      methodology: def.methodology,
      achievedLevel,
      levelNum: lvl.level,
      score,
      attemptId: attempt.id,
      issuedAt: now,
    },
  };
}

function mapCertRow(r: Record<string, unknown>): CertificateRecord {
  return {
    id: String(r.id),
    certCode: String(r.cert_code),
    holderName: String(r.holder_name),
    capabilityId: String(r.capability_id),
    capabilityName: String(r.capability_name),
    assessmentSlug: String(r.assessment_slug),
    assessmentTitle: String(r.assessment_title),
    assessmentVersion: String(r.assessment_version ?? 'v2.0'),
    methodology: String(r.methodology),
    achievedLevel: String(r.achieved_level),
    levelNum: Number(r.level_num ?? 2),
    score: Number(r.score ?? 0),
    attemptId: String(r.attempt_id),
    issuedAt: String(r.issued_at),
  };
}

export async function getCertificateByCode(certCode: string): Promise<CertificateRecord | null> {
  try {
    const db = await getDb();
    const clean = certCode.trim().toUpperCase().slice(0, 32);
    if (!clean) return null;
    const row = await db.get<Record<string, unknown>>('SELECT * FROM hx_certificates WHERE cert_code = ? LIMIT 1', [clean]);
    return row ? mapCertRow(row) : null;
  } catch {
    return null;
  }
}

export async function listCertificates(input: {
  userId?: string | null;
  sessionKey?: string;
  limit?: number;
}): Promise<CertificateRecord[]> {
  try {
    const db = await getDb();
    const limit = Math.min(40, Math.max(1, input.limit ?? 20));
    const where: string[] = [];
    const params: unknown[] = [];

    if (input.userId && input.sessionKey && input.sessionKey !== 'anon') {
      where.push('(user_id = ? OR session_key = ?)');
      params.push(input.userId, input.sessionKey.slice(0, 64));
    } else if (input.userId) {
      where.push('user_id = ?');
      params.push(input.userId);
    } else if (input.sessionKey && input.sessionKey !== 'anon') {
      where.push('session_key = ?');
      params.push(input.sessionKey.slice(0, 64));
    } else {
      return [];
    }

    const rows = await db.all<Record<string, unknown>>(
      `SELECT * FROM hx_certificates WHERE ${where.join(' AND ')} ORDER BY issued_at DESC LIMIT ?`,
      [...params, limit],
    );
    return rows.map(mapCertRow);
  } catch {
    return [];
  }
}
