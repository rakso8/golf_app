// SPEC.md §9: the full example round must reproduce the corrected numbers.

import { describe, expect, it } from 'vitest';
import { scoreText, summarizeRound } from './round.ts';
import { paymentText, settle } from './settlement.ts';
import { exampleRound } from './testing/exampleRound.ts';

const EXPECTED_RUNNING = [3, 6, 7, 4, 4, -4, -6, 0, 6, 12, 8, 14, -18, -30, -26, -30, 2, 34];

describe('§9 example round (Kungsbacka GK)', () => {
  const summary = summarizeRound(exampleRound());
  const hole = (n: number) => summary.holes[n - 1];

  it('produces the expected running score after every hole', () => {
    expect(summary.holes.map((h) => h.scoreAfter)).toEqual(EXPECTED_RUNNING);
  });

  it('ends with Blå winning by 34 and can be finished', () => {
    expect(summary.finalScore).toBe(34);
    expect(scoreText(summary.finalScore)).toBe('Blå 34 upp');
    expect(summary.canFinish).toBe(true);
  });

  it('warns on the hole-7 double (Orange was ahead after hole 6)', () => {
    expect(hole(6).scoreAfter).toBe(-4);
    expect(hole(7).doubleCalledBy).toBe('orange');
    expect(hole(7).doubleWarnings).toEqual(['not-behind']);
  });

  it('does not warn on the hole-13 double (Orange was behind after hole 12)', () => {
    expect(hole(12).scoreAfter).toBe(14);
    expect(hole(13).doubleWarnings).toEqual([]);
  });

  it('only warned doubles are flagged', () => {
    const warned = summary.holes.filter((h) => h.doubleWarnings.length > 0).map((h) => h.hole);
    expect(warned).toEqual([7]);
  });

  it('applies the doubling multiplier from the hole it is called on', () => {
    expect(summary.holes.map((h) => h.multiplier)).toEqual([
      1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 4, 4, 4, 4, 4, 4,
    ]);
  });

  it('uses the corrected poäng where the sheet was wrong', () => {
    expect(hole(5).players[3].points).toBe(3); // sheet: 2
    expect(hole(11).players[3].points).toBe(2); // sheet: 1
    expect(hole(16).players[1].points).toBe(3); // sheet: 2
  });

  it('hole 6: Spelare 4 (Orange) sweeps, worth 8 to Orange', () => {
    expect(hole(6).sweep).toBe('orange');
    expect(hole(6).players[3].birdie).toBe(true);
    expect(hole(6).value).toBe(-8);
  });

  it('hole 8: Blå wins 3 contests', () => {
    expect(hole(8).contestsWon).toEqual({ bla: 3, orange: 0 });
    expect(hole(8).value).toBe(3 * 2);
  });

  it('hole 17: Spelare 2 real birdie gives a Blå sweep at ×4 (= 32)', () => {
    expect(hole(17).players[1].birdie).toBe(true);
    expect(hole(17).sweep).toBe('bla');
    expect(hole(17).value).toBe(32);
  });

  it('settles 34 × 5 kr: each Orange player pays their paired Blå player 170 kr', () => {
    const s = settle(exampleRound().players, summary.finalScore, 5);
    expect(s.winner).toBe('bla');
    expect(s.margin).toBe(34);
    expect(s.payments.map(paymentText)).toEqual([
      'Spelare 3 → Spelare 1: 170 kr',
      'Spelare 4 → Spelare 2: 170 kr',
    ]);
  });
});
