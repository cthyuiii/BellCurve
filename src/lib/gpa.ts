export type Grade = { label: string; points: number };
export type Module = { id: string; name: string; credits: number | null; grade: string };
export type Semester = { id: string; name: string; modules: Module[] };
export type Totals = { credits: number; points: number; earned: number; pending: number };

/** Pass/fail grades: S earns credits, U doesn't; neither touches GPA. '' = not graded yet. */
export const PASS = 'S';
export const FAIL = 'U';

const US_4: Grade[] = [
  ['A', 4], ['A-', 3.7], ['B+', 3.3], ['B', 3], ['B-', 2.7], ['C+', 2.3],
  ['C', 2], ['C-', 1.7], ['D+', 1.3], ['D', 1], ['F', 0],
].map(([label, points]) => ({ label, points }) as Grade);

const COMMON_5: Grade[] = [
  ['A+', 5], ['A', 5], ['A-', 4.5], ['B+', 4], ['B', 3.5], ['B-', 3],
  ['C+', 2.5], ['C', 2], ['D+', 1.5], ['D', 1], ['F', 0],
].map(([label, points]) => ({ label, points }) as Grade);

/** Typical tables, not any specific school's policy. Custom maxima scale the 4.0 table. */
export function preset(max: number): Grade[] {
  if (max === 4) return US_4.map((g) => ({ ...g }));
  if (max === 5) return COMMON_5.map((g) => ({ ...g }));
  return US_4.map((g) => ({ label: g.label, points: Math.round((g.points * max) / 4 * 100) / 100 }));
}

export const empty = (): Totals => ({ credits: 0, points: 0, earned: 0, pending: 0 });

export function add(a: Totals, b: Totals): Totals {
  return { credits: a.credits + b.credits, points: a.points + b.points, earned: a.earned + b.earned, pending: a.pending + b.pending };
}

export function tally(modules: Module[], grades: Grade[]): Totals {
  const t = empty();
  for (const m of modules) {
    const c = Number(m.credits);
    if (!(c > 0)) continue;
    if (m.grade === '') t.pending += c;
    else if (m.grade === PASS) t.earned += c;
    else if (m.grade === FAIL) continue;
    else {
      const g = grades.find((g) => g.label === m.grade);
      if (!g) { t.pending += c; continue; } // grade removed from the table: treat as ungraded
      t.credits += c;
      t.points += c * g.points;
      if (g.points > 0) t.earned += c;
    }
  }
  return t;
}

export const gpa = (t: Totals): number | null => (t.credits > 0 ? t.points / t.credits : null);

/** Average grade points needed over `more` GPA-counted credits to finish at `target`. */
// ponytail: assumes every remaining credit is graded (not pass/fail); fine for a planner.
export function required(target: number, t: Totals, more: number): number | null {
  if (!(more > 0)) return null;
  return (target * (t.credits + more) - t.points) / more;
}
