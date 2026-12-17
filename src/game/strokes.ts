// Per-player, per-hole calculations (SPEC.md §5).

import type { Strokes } from './types.ts';

/**
 * Extra handicap strokes a player receives on a hole.
 *
 * - Slag ≥ 0: floor(S / 18) on every hole, plus 1 more on holes with
 *   index ≤ S mod 18. Example: 23 → 1 everywhere, 2 on index 1–5.
 * - Slag < 0 (plus handicap): strokes are given back, easiest holes first.
 *   With P = −S: −(floor(P / 18) + (index > 18 − P mod 18 ? 1 : 0)).
 */
export function receivedStrokes(slag: number, index: number): number {
  if (slag >= 0) {
    return Math.floor(slag / 18) + (index <= slag % 18 ? 1 : 0);
  }
  const p = -slag;
  const given = Math.floor(p / 18) + (index > 18 - (p % 18) ? 1 : 0);
  return given === 0 ? 0 : -given; // avoid −0
}

/**
 * Stableford poäng: max(0, 2 + par + received − strokes).
 * Struken (picked up) = 0. Returns null when nothing is entered yet.
 */
export function stablefordPoints(
  strokes: Strokes,
  par: number,
  received: number,
): number | null {
  if (strokes === null) return null;
  if (strokes === 'struken') return 0;
  return Math.max(0, 2 + par + received - strokes);
}

/**
 * Birdie on real strokes (no handicap help): one under par or better.
 * An eagle counts the same. Struken or not entered → false.
 */
export function isBirdie(strokes: Strokes, par: number): boolean {
  return typeof strokes === 'number' && strokes <= par - 1;
}

/**
 * Strokes a ball may have used to qualify for Närmast hål:
 * par 3 → 1, par 4 → 2, par 5 → 3.
 */
export function closestQualifyingStrokes(par: number): number {
  return par - 2;
}
