import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preset, tally, gpa, required, add, empty, breakdown, fromPercent, gradeOf, neededFor, type Module } from './gpa.ts';

const m = (credits: number | null, grade: string): Module => ({ id: '', name: '', credits, grade });

test('credit-weighted GPA, pass/fail and ungraded handling', () => {
  const g = preset(4);
  const t = tally([m(4, 'A'), m(2, 'B'), m(4, 'S'), m(2, 'U'), m(3, ''), m(3, 'F'), m(null, 'A')], g);
  assert.equal(t.credits, 9); // A, B, F count toward GPA
  assert.equal(t.points, 4 * 4 + 2 * 3 + 0);
  assert.equal(t.earned, 4 + 2 + 4); // A, B, S; F and U earn nothing
  assert.equal(t.pending, 3);
  assert.equal(gpa(t)!.toFixed(4), (22 / 9).toFixed(4));
  assert.equal(gpa(empty()), null);
});

test('5.0 preset and custom scaling', () => {
  assert.equal(preset(5).find((x) => x.label === 'A-')!.points, 4.5);
  assert.equal(preset(10).find((x) => x.label === 'A')!.points, 10);
});

test('required average', () => {
  const t = add(empty(), tally([m(10, 'B')], preset(4))); // 10 credits at 3.0
  assert.equal(required(3.5, t, 10), 4); // need straight A over 10 more
  assert.ok(required(3.9, t, 10)! > 4); // unreachable
  assert.ok(required(2, t, 10)! <= 2);
  assert.equal(required(3.5, t, 0), null);
});

test('assessment breakdown, auto grade and needed score', () => {
  const g = preset(5);
  const parts = [
    { id: '', name: 'Quiz', weight: 20, score: 90 },
    { id: '', name: 'CA', weight: 30, score: 80 },
    { id: '', name: 'Exam', weight: 50, score: null },
  ];
  const b = breakdown(parts);
  assert.equal(b.earned, 42); // 18 + 24
  assert.equal(b.left, 50);
  assert.ok(b.full && !b.complete);
  assert.equal(neededFor(85, b), 86); // (85 - 42) / 50
  assert.equal(neededFor(0, b)! <= 0, true); // F is already secured
  assert.ok(neededFor(90, b)! <= 100 && neededFor(95, b)! > 100);

  const m = { ...{ id: '', name: '', credits: 4, grade: 'B' }, parts: parts.map((p) => ({ ...p, score: p.score ?? 86 })) };
  assert.equal(gradeOf(m, g), 'A+'); // 85% complete -> A+ on the 5.0 preset
  assert.equal(gradeOf({ ...m, autoGrade: false }, g), 'B'); // manual override wins
  assert.equal(gradeOf({ ...m, parts: parts }, g), 'B'); // incomplete breakdown -> manual grade
  assert.equal(tally([m], g).points, 4 * 5);
  assert.equal(fromPercent(84.99, g)!.label, 'A');
  assert.equal(fromPercent(39.99, g)!.label, 'F');
  assert.equal(neededFor(85, breakdown([{ id: '', name: '', weight: 90, score: null }])), null); // weights must total 100
});
