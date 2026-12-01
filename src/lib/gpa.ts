/** `min` = lowest module % that earns this grade (null = no cutoff). */
export type Grade = { label: string; points: number; min?: number | null };
/** One assessment: weight and score are percentages; a null score = not taken yet. */
export type Part = { id: string; name: string; weight: number | null; score: number | null };
/** `grade` is the hand-picked grade; a complete breakdown overrides it unless autoGrade is false. */
export type Module = { id: string; name: string; credits: number | null; grade: string; parts?: Part[]; autoGrade?: boolean };
export type Semester = { id: string; name: string; modules: Module[] };
export type Totals = { credits: number; points: number; earned: number; pending: number };

/** Pass/fail grades: S earns credits, U doesn't; neither touches GPA. '' = not graded yet. */
export const PASS = 'S';
export const FAIL = 'U';

const table = (rows: [string, number, number][]): Grade[] => rows.map(([label, points, min]) => ({ label, points, min }));

const US_4 = table([
  ['A', 4, 93], ['A-', 3.7, 90], ['B+', 3.3, 87], ['B', 3, 83], ['B-', 2.7, 80], ['C+', 2.3, 77],
  ['C', 2, 73], ['C-', 1.7, 70], ['D+', 1.3, 67], ['D', 1, 60], ['F', 0, 0],
]);

const COMMON_5 = table([
  ['A+', 5, 90], ['A', 5, 85], ['A-', 4.5, 80], ['B+', 4, 75], ['B', 3.5, 70], ['B-', 3, 65],
  ['C+', 2.5, 60], ['C', 2, 55], ['D+', 1.5, 50], ['D', 1, 45], ['F', 0, 0],
]);

/** Typical tables, not any specific school's policy. Custom maxima scale the 4.0 table. */
export function preset(max: number): Grade[] {
  if (max === 4) return US_4.map((g) => ({ ...g }));
  if (max === 5) return COMMON_5.map((g) => ({ ...g }));
  return US_4.map((g) => ({ ...g, points: Math.round((g.points * max) / 4 * 100) / 100 }));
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
    const grade = gradeOf(m, grades);
    if (grade === '') t.pending += c;
    else if (grade === PASS) t.earned += c;
    else if (grade === FAIL) continue;
    else {
      const g = grades.find((g) => g.label === grade);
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

const num = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number(v));
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

/** Weighted progress through a module's assessments, all in percentage points. */
export function breakdown(parts: Part[] = []) {
  let weight = 0, done = 0, earned = 0;
  for (const p of parts) {
    const w = num(p.weight);
    if (w === null || !(w > 0)) continue;
    weight += w;
    const sc = num(p.score);
    if (sc === null) continue;
    done += w;
    earned += (w * sc) / 100;
  }
  const full = near(weight, 100);
  return { weight, done, earned, left: weight - done, full, complete: full && near(done, weight), average: done > 0 ? (earned / done) * 100 : null };
}
export type Breakdown = ReturnType<typeof breakdown>;

/** Highest grade whose cutoff `pct` reaches. */
export function fromPercent(pct: number, grades: Grade[]): Grade | undefined {
  return grades
    .filter((g) => num(g.min) !== null)
    .sort((a, b) => num(b.min)! - num(a.min)!)
    .find((g) => pct >= num(g.min)! - 1e-9);
}

/** The grade a complete breakdown earns, when auto-grading is on. */
export function autoGrade(m: Module, grades: Grade[]): string | undefined {
  if (m.autoGrade === false || !m.parts?.length) return undefined;
  const b = breakdown(m.parts);
  return b.complete ? fromPercent(b.earned, grades)?.label : undefined;
}

export const gradeOf = (m: Module, grades: Grade[]): string => autoGrade(m, grades) ?? m.grade;

/** Average % needed on the assessments not taken yet to finish on `min`%. */
export const neededFor = (min: number, b: Breakdown): number | null =>
  b.full && b.left > 0 ? ((min - b.earned) / b.left) * 100 : null;
