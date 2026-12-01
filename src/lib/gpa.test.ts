import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preset, tally, gpa, required, add, empty, type Module } from './gpa.ts';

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
