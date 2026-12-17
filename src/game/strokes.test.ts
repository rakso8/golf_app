import { describe, expect, it } from 'vitest';
import { closestQualifyingStrokes, isBirdie, receivedStrokes, stablefordPoints } from './strokes.ts';

const INDEXES = Array.from({ length: 18 }, (_, i) => i + 1);
const perIndex = (slag: number) => INDEXES.map((i) => receivedStrokes(slag, i));

describe('receivedStrokes', () => {
  it('Slag 0: no extra strokes anywhere', () => {
    expect(perIndex(0).every((r) => r === 0)).toBe(true);
  });

  it('Slag 7: 1 on index 1–7, 0 elsewhere', () => {
    expect(perIndex(7)).toEqual([1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  });

  it('Slag 18: exactly 1 on every hole', () => {
    expect(perIndex(18).every((r) => r === 1)).toBe(true);
  });

  it('Slag 23: 2 on index 1–5, 1 elsewhere', () => {
    expect(perIndex(23)).toEqual([2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
  });

  it('Slag 36: exactly 2 on every hole', () => {
    expect(perIndex(36).every((r) => r === 2)).toBe(true);
  });

  it('Slag −1: one stroke given back on the easiest hole (index 18)', () => {
    const r = perIndex(-1);
    expect(r[17]).toBe(-1);
    expect(r.slice(0, 17).every((x) => x === 0)).toBe(true);
  });

  it('Slag −3: given back on index 16–18', () => {
    expect(perIndex(-3)).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, -1, -1]);
  });

  it('Slag −18: −1 on every hole', () => {
    expect(perIndex(-18).every((r) => r === -1)).toBe(true);
  });

  it('Slag −20: −2 on index 17–18, −1 elsewhere', () => {
    const r = perIndex(-20);
    expect(r.slice(16)).toEqual([-2, -2]);
    expect(r.slice(0, 16).every((x) => x === -1)).toBe(true);
  });

  it('over a full course the strokes always add up to Slag', () => {
    for (let slag = -40; slag <= 54; slag++) {
      expect(perIndex(slag).reduce((a, b) => a + b, 0)).toBe(slag);
    }
  });
});

describe('stablefordPoints', () => {
  it('par with no extra strokes = 2', () => {
    expect(stablefordPoints(4, 4, 0)).toBe(2);
  });

  it('each extra stroke adds one', () => {
    expect(stablefordPoints(4, 4, 1)).toBe(3);
    expect(stablefordPoints(4, 4, 2)).toBe(4);
  });

  it('negative extra strokes take one away', () => {
    expect(stablefordPoints(4, 4, -1)).toBe(1);
  });

  it('never below 0', () => {
    expect(stablefordPoints(9, 4, 0)).toBe(0);
    expect(stablefordPoints(20, 5, 2)).toBe(0);
  });

  it('Struken = 0, not entered = null', () => {
    expect(stablefordPoints('struken', 4, 2)).toBe(0);
    expect(stablefordPoints(null, 4, 2)).toBeNull();
  });

  it('eagle on a par 5 with one extra stroke = 5', () => {
    expect(stablefordPoints(3, 5, 1)).toBe(5);
  });
});

describe('isBirdie (real strokes)', () => {
  it('one under par is a birdie', () => {
    expect(isBirdie(3, 4)).toBe(true);
  });

  it('eagle and better count', () => {
    expect(isBirdie(3, 5)).toBe(true);
    expect(isBirdie(1, 4)).toBe(true);
  });

  it('par is not, regardless of handicap help', () => {
    expect(isBirdie(4, 4)).toBe(false);
  });

  it('Struken and not entered are never birdies', () => {
    expect(isBirdie('struken', 4)).toBe(false);
    expect(isBirdie(null, 4)).toBe(false);
  });
});

describe('closestQualifyingStrokes', () => {
  it('par 3 → 1, par 4 → 2, par 5 → 3', () => {
    expect([3, 4, 5].map(closestQualifyingStrokes)).toEqual([1, 2, 3]);
  });
});
