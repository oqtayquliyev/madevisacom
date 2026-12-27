// The consolidated table report: everything the five seats said, merged into
// one page. Pure function over rows already loaded; no I/O.
import { ROLES, type RoleKey } from './roles.ts';
import { fixItems, type TakeRow } from './takes.ts';
import type { ProductRow, SeatView } from './tables.ts';

export interface ReportSection {
  seat: SeatView;
  take: TakeRow;
  fixes: string[];
  pending: boolean;
}

export interface TableReport {
  sections: ReportSection[];
  averageScore: number | null;
  scoreSpread: number | null;
  agreement: 'agree' | 'split' | 'mixed' | null;
  topFixes: { role: RoleKey; text: string; seatPosition: number }[];
  conflict: { high: ReportSection; low: ReportSection } | null;
  opinions: ReportSection[];
  tested: ReportSection[];
  openSeats: number;
  summary: string;
}

export function buildReport(product: ProductRow, seats: SeatView[], takes: Map<string, TakeRow>): TableReport {
  const sections: ReportSection[] = seats
    .filter((s) => s.status === 'approved' || s.status === 'submitted')
    .map((s) => ({ seat: s, take: takes.get(s.id)!, fixes: fixItems(takes.get(s.id)?.fixes ?? ''), pending: s.status === 'submitted' }))
    .filter((x) => Boolean(x.take));

  const scores = sections.map((s) => s.take.score).filter((n): n is number => typeof n === 'number');
  const averageScore = scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : null;
  const scoreSpread = scores.length > 1 ? Math.max(...scores) - Math.min(...scores) : null;
  const agreement = scoreSpread === null ? null : scoreSpread <= 2 ? 'agree' : scoreSpread >= 5 ? 'split' : 'mixed';

  // Round-robin: each seat's most important fix first, then everyone's second, up to five.
  // Near-identical points from different seats are listed once.
  const topFixes: TableReport['topFixes'] = [];
  const seen = new Set<string>();
  const key = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  for (let depth = 0; topFixes.length < 5 && depth < 10; depth++) {
    for (const s of sections) {
      if (topFixes.length >= 5) break;
      const f = s.fixes[depth];
      if (f && !seen.has(key(f))) {
        seen.add(key(f));
        topFixes.push({ role: s.seat.role, text: f, seatPosition: s.seat.position });
      }
    }
  }

  let conflict: TableReport['conflict'] = null;
  if (scoreSpread !== null && scoreSpread >= 4) {
    const scored = sections.filter((s) => typeof s.take.score === 'number').sort((a, b) => (b.take.score ?? 0) - (a.take.score ?? 0));
    conflict = { high: scored[0], low: scored[scored.length - 1] };
  }

  const openSeats = seats.filter((s) => s.status === 'open' || s.status === 'taken' || s.status === 'revision').length;
  const n = sections.length;
  const summary =
    n === 0
      ? 'No takes yet. The report fills in as reviewers submit.'
      : `${n} of ${seats.length} seats have spoken${averageScore !== null ? `, averaging ${averageScore}/10` : ''}. ${
          agreement === 'agree'
            ? 'The table broadly agrees.'
            : agreement === 'split'
              ? 'The table is split: read the conflicting takes before acting.'
              : agreement === 'mixed'
                ? 'Opinions differ by seat.'
                : ''
        } Answering: “${product.question}”`;

  return {
    sections,
    averageScore,
    scoreSpread,
    agreement,
    topFixes,
    conflict,
    opinions: sections.filter((s) => s.take.basis === 'opinion'),
    tested: sections.filter((s) => s.take.basis !== 'opinion'),
    openSeats,
    summary,
  };
}

export function roleName(r: RoleKey): string {
  return ROLES[r].name;
}
