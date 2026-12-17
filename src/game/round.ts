// Whole-round calculations: doubling, running score, warnings, tee order,
// finishing (SPEC.md §4.5–§4.7, §5).

import { scoreHole, type HoleScore } from './hole.ts';
import { HOLE_COUNT, TEAM_LABEL, type RoundInput, type Team } from './types.ts';

/** Which half a hole belongs to: 'front' = 1–9, 'back' = 10–18. */
export function halfOf(hole: number): 'front' | 'back' {
  return hole <= 9 ? 'front' : 'back';
}

/** Holes (1-based) in the same half as `hole`. */
function holesInHalf(hole: number): number[] {
  const start = halfOf(hole) === 'front' ? 1 : 10;
  return Array.from({ length: 9 }, (_, i) => start + i);
}

/** Doubling multiplier on hole h: 2^(number of doubles called on holes ≤ h). */
export function doublingMultiplier(round: RoundInput, hole: number): number {
  let doubles = 0;
  for (let h = 1; h <= hole; h++) {
    if (round.holes[h - 1]?.doubleCalledBy) doubles++;
  }
  return 2 ** doubles;
}

/** Why a recorded double no longer fits the rule. */
export type DoubleWarning =
  | 'not-behind' // the team wasn't behind after the previous hole (incl. level)
  | 'second-in-half'; // another double was already called earlier in this half

export interface HoleSummary extends HoleScore {
  hole: number; // 1..18
  /** Running score after this hole. Positive = Blå ahead. */
  scoreAfter: number;
  /** Running score before this hole (after hole − 1). */
  scoreBefore: number;
  doubleCalledBy: Team | null;
  /** Warnings for a recorded double on this hole (empty if none or no double). */
  doubleWarnings: DoubleWarning[];
  /** Who tees off first on this hole. */
  teeOrder: TeeOrder;
}

/** 'valfri' = any order (hole 1, or level ever since hole 1). */
export type TeeOrder = Team | 'valfri';

export interface RoundSummary {
  holes: HoleSummary[]; // always 18
  /** Score after hole 18 (incomplete holes count 0). Positive = Blå ahead. */
  finalScore: number;
  /** All 18 holes complete: "Avsluta runda" can be offered. */
  canFinish: boolean;
}

/** Team that is ahead for a given score, or null when level. */
export function leaderOf(score: number): Team | null {
  if (score > 0) return 'bla';
  if (score < 0) return 'orange';
  return null;
}

/** Team that is behind for a given score, or null when level. */
export function trailerOf(score: number): Team | null {
  if (score > 0) return 'orange';
  if (score < 0) return 'bla';
  return null;
}

/**
 * Score text: "Blå 7 upp", "Orange 3 upp" or "Lika".
 */
export function scoreText(score: number): string {
  const leader = leaderOf(score);
  if (!leader) return 'Lika';
  return `${TEAM_LABEL[leader]} ${Math.abs(score)} upp`;
}

/** Score after each hole 1..18 (index 0 = after hole 1). */
export function runningScores(round: RoundInput): number[] {
  return summarizeRound(round).holes.map((h) => h.scoreAfter);
}

/** Running score after hole h (0 for h = 0). */
export function scoreAfterHole(round: RoundInput, hole: number): number {
  if (hole <= 0) return 0;
  return runningScores(round)[Math.min(hole, HOLE_COUNT) - 1];
}

/**
 * Full calculation for a round: every hole's result, running score,
 * double warnings and tee order.
 */
export function summarizeRound(round: RoundInput): RoundSummary {
  const holes: HoleSummary[] = [];
  let score = 0;
  let multiplier = 1;
  let prevTee: TeeOrder = 'valfri';
  const doubleCalledIn = { front: false, back: false };

  for (let h = 1; h <= HOLE_COUNT; h++) {
    const entry = round.holes[h - 1];
    const courseHole = round.course.holes[h - 1];
    const scoreBefore = score;

    // Tee order: the leading team first; when level, same as the previous hole.
    const teeOrder: TeeOrder = h === 1 ? 'valfri' : (leaderOf(scoreBefore) ?? prevTee);
    prevTee = teeOrder;

    // Doubling: counts from the hole it's called on. Check the rule, but
    // count it either way (it happened on the course).
    const doubleWarnings: DoubleWarning[] = [];
    const caller = entry.doubleCalledBy;
    if (caller) {
      if (trailerOf(scoreBefore) !== caller) doubleWarnings.push('not-behind');
      if (doubleCalledIn[halfOf(h)]) doubleWarnings.push('second-in-half');
      doubleCalledIn[halfOf(h)] = true;
      multiplier *= 2;
    }

    const result = scoreHole(courseHole, round.players, entry, multiplier);
    score += result.value;

    holes.push({
      ...result,
      hole: h,
      scoreBefore,
      scoreAfter: score,
      doubleCalledBy: caller,
      doubleWarnings,
      teeOrder,
    });
  }

  return {
    holes,
    finalScore: score,
    canFinish: holes.every((h) => h.complete),
  };
}

/**
 * The team that may call a double on hole h, or null if nobody may.
 * Rule: only the team behind after hole h − 1 (nobody when level), and only
 * if no double is recorded on any other hole of h's half (1–9 / 10–18).
 * A double already recorded on h itself doesn't block (that's the undo case).
 */
export function teamAllowedToDouble(round: RoundInput, hole: number): Team | null {
  const blockedByOther = holesInHalf(hole).some(
    (h) => h !== hole && round.holes[h - 1]?.doubleCalledBy,
  );
  if (blockedByOther) return null;
  return trailerOf(scoreAfterHole(round, hole - 1));
}

/** May team T double on hole h? See teamAllowedToDouble. */
export function mayDouble(round: RoundInput, hole: number, team: Team): boolean {
  return teamAllowedToDouble(round, hole) === team;
}

/** Tee order for hole h. */
export function teeOrder(round: RoundInput, hole: number): TeeOrder {
  return summarizeRound(round).holes[hole - 1].teeOrder;
}

/** All 18 holes complete. */
export function canFinishRound(round: RoundInput): boolean {
  return summarizeRound(round).canFinish;
}
