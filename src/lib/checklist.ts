// The definition of done, derived from a seat's acceptance criteria. Pure, so client components can use it.

/** The definition of done: one line per requirement from the seat's acceptance criteria (newlines, semicolons or bullets). */
export function checklistItems(criteria: string): string[] {
  return criteria
    .split(/\n|;/)
    .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter((l) => l.length >= 3)
    .slice(0, 10);
}

/** Parses the ticked indexes ("0,2,3") and reports whether every item is ticked. */
export function checklistComplete(criteria: string, ticked: unknown): boolean {
  const items = checklistItems(criteria);
  if (!items.length) return true;
  const set = new Set(
    (Array.isArray(ticked) ? ticked : typeof ticked === 'string' ? ticked.split(',') : [])
      .map((v) => Number(v))
      .filter((n) => Number.isInteger(n) && n >= 0 && n < items.length),
  );
  return set.size === items.length;
}

export function normalizeChecklist(ticked: unknown, max: number): string {
  const set = new Set(
    (Array.isArray(ticked) ? ticked : typeof ticked === 'string' ? ticked.split(',') : [])
      .map((v) => Number(v))
      .filter((n) => Number.isInteger(n) && n >= 0 && n < max),
  );
  return [...set].sort((a, b) => a - b).join(',');
}
