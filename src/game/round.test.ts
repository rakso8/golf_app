import { describe, expect, it } from 'vitest';
import {
  canFinishRound,
  doublingMultiplier,
  mayDouble,
  runningScores,
  scoreAfterHole,
  scoreText,
  summarizeRound,
  teamAllowedToDouble,
  teeOrder,
} from './round.ts';
import { exampleRound } from './testing/exampleRound.ts';
import type { HoleEntry, RoundInput, RoundPlayer, Team } from './types.ts';

// All par 4, Slag 0, so outcomes are easy to read.
const PLAYERS: RoundPlayer[] = [
  { playerId: 'a', name: 'B1', team: 'bla', pairSlot: 1, slag: 0 },
  { playerId: 'b', name: 'B2', team: 'bla', pairSlot: 2, slag: 0 },
  { playerId: 'c', name: 'O1', team: 'orange', pairSlot: 1, slag: 0 },
  { playerId: 'd', name: 'O2', team: 'orange', pairSlot: 2, slag: 0 },
];

/** Blå wins 3 contests (no birdie): +3 × multiplier. */
const BLA3: HoleEntry = { strokes: [4, 5, 5, 5], closest: 0, doubleCalledBy: null };
/** Orange wins 3 contests: −3 × multiplier. */
const OR3: HoleEntry = { strokes: [5, 5, 4, 5], closest: 2, doubleCalledBy: null };
/** Nobody wins anything: 0. */
const LEVEL: HoleEntry = { strokes: [5, 5, 5, 5], closest: 'ingen', doubleCalledBy: null };
/** Not played yet. */
const EMPTY: HoleEntry = { strokes: [null, null, null, null], closest: null, doubleCalledBy: null };

/**
 * Build a round from a list of holes (missing holes are empty).
 * `doubles` maps hole number → calling team.
 */
function round(holes: HoleEntry[], doubles: Record<number, Team> = {}): RoundInput {
  return {
    course: { holes: Array.from({ length: 18 }, (_, i) => ({ par: 4 as const, index: i + 1 })) },
    players: PLAYERS,
    holes: Array.from({ length: 18 }, (_, i) => ({
      ...(holes[i] ?? EMPTY),
      doubleCalledBy: doubles[i + 1] ?? null,
    })),
  };
}

describe('scoreText', () => {
  it('formats leader and margin', () => {
    expect(scoreText(7)).toBe('Blå 7 upp');
    expect(scoreText(-3)).toBe('Orange 3 upp');
    expect(scoreText(0)).toBe('Lika');
  });
});

describe('running score', () => {
  it('adds up hole values', () => {
    expect(runningScores(round([BLA3, BLA3, OR3, LEVEL])).slice(0, 5)).toEqual([3, 6, 3, 3, 3]);
  });

  it('incomplete holes count 0 and the score carries over them', () => {
    const r = round([BLA3, EMPTY, BLA3]);
    expect(runningScores(r).slice(0, 3)).toEqual([3, 3, 6]);
    expect(summarizeRound(r).holes[1].complete).toBe(false);
  });

  it('scoreAfterHole(0) is level', () => {
    expect(scoreAfterHole(round([BLA3]), 0)).toBe(0);
    expect(scoreAfterHole(round([BLA3]), 1)).toBe(3);
  });
});

describe('doubling multiplier', () => {
  it('counts from the hole it is called on, for the rest of the round', () => {
    const r = round([], { 3: 'orange', 12: 'bla' });
    expect(doublingMultiplier(r, 2)).toBe(1);
    expect(doublingMultiplier(r, 3)).toBe(2);
    expect(doublingMultiplier(r, 11)).toBe(2);
    expect(doublingMultiplier(r, 12)).toBe(4);
    expect(doublingMultiplier(r, 18)).toBe(4);
  });

  it('applies to hole values', () => {
    // Orange behind after hole 1, doubles on 2 and wins it.
    const r = round([BLA3, OR3, OR3], { 2: 'orange' });
    expect(runningScores(r).slice(0, 3)).toEqual([3, -3, -9]);
  });
});

describe('who may double', () => {
  it('nobody on hole 1 (level)', () => {
    expect(teamAllowedToDouble(round([]), 1)).toBeNull();
  });

  it('only the team behind', () => {
    const r = round([BLA3]);
    expect(teamAllowedToDouble(r, 2)).toBe('orange');
    expect(mayDouble(r, 2, 'orange')).toBe(true);
    expect(mayDouble(r, 2, 'bla')).toBe(false);
  });

  it('nobody when level', () => {
    expect(teamAllowedToDouble(round([BLA3, OR3]), 3)).toBeNull();
    expect(teamAllowedToDouble(round([LEVEL]), 2)).toBeNull();
  });

  it('no second double in the same half, even if still behind', () => {
    const r = round([BLA3, BLA3, BLA3], { 2: 'orange' });
    expect(scoreAfterHole(r, 3)).toBeGreaterThan(0);
    expect(teamAllowedToDouble(r, 4)).toBeNull();
    expect(teamAllowedToDouble(r, 9)).toBeNull();
  });

  it('the other team cannot double either once the half’s double is used', () => {
    // Orange doubles on 2 and goes ahead; Blå is now behind but the front double is gone.
    const r = round([BLA3, OR3], { 2: 'orange' });
    expect(scoreAfterHole(r, 2)).toBe(-3);
    expect(teamAllowedToDouble(r, 3)).toBeNull();
  });

  it('a used front double does not block the back nine', () => {
    const holes = Array.from({ length: 9 }, () => BLA3);
    const r = round(holes, { 2: 'orange' });
    expect(teamAllowedToDouble(r, 10)).toBe('orange');
  });

  it('an unused front double is lost: still only one double on the back nine', () => {
    const holes = Array.from({ length: 9 }, () => BLA3);
    const before = round(holes);
    expect(teamAllowedToDouble(before, 10)).toBe('orange');
    const after = round(holes, { 10: 'orange' });
    expect(scoreAfterHole(after, 10)).toBeGreaterThan(0); // still behind (hole 10 not played)
    expect(teamAllowedToDouble(after, 11)).toBeNull();
    expect(doublingMultiplier(after, 18)).toBe(2);
  });

  it('a double recorded on this hole does not block itself (undo is possible)', () => {
    const r = round([BLA3], { 2: 'orange' });
    expect(teamAllowedToDouble(r, 2)).toBe('orange');
  });
});

describe('double warnings', () => {
  it('no warning when the rule is met', () => {
    const s = summarizeRound(round([BLA3], { 2: 'orange' }));
    expect(s.holes[1].doubleWarnings).toEqual([]);
  });

  it('warns when the calling team was level', () => {
    const s = summarizeRound(round([LEVEL], { 2: 'orange' }));
    expect(s.holes[1].doubleWarnings).toEqual(['not-behind']);
  });

  it('warns when the calling team was ahead, but the double still counts', () => {
    const s = summarizeRound(round([BLA3, BLA3], { 2: 'bla' }));
    expect(s.holes[1].doubleWarnings).toEqual(['not-behind']);
    expect(s.holes[1].multiplier).toBe(2);
    expect(s.holes[1].scoreAfter).toBe(3 + 6);
  });

  it('warns on a second double in the same half (only the later one)', () => {
    const s = summarizeRound(round([BLA3, BLA3, BLA3], { 2: 'orange', 3: 'orange' }));
    expect(s.holes[1].doubleWarnings).toEqual([]);
    expect(s.holes[2].doubleWarnings).toEqual(['second-in-half']);
    expect(s.holes[2].multiplier).toBe(4);
  });

  it('can carry both warnings', () => {
    const s = summarizeRound(round([BLA3, LEVEL], { 2: 'orange', 3: 'bla' }));
    expect(s.holes[2].doubleWarnings).toEqual(['not-behind', 'second-in-half']);
  });

  it('editing an earlier hole can make a valid double warn; the double stays put', () => {
    const valid = summarizeRound(round([BLA3], { 2: 'orange' }));
    expect(valid.holes[1].doubleWarnings).toEqual([]);
    const edited = summarizeRound(round([OR3], { 2: 'orange' }));
    expect(edited.holes[1].doubleCalledBy).toBe('orange');
    expect(edited.holes[1].doubleWarnings).toEqual(['not-behind']);
    expect(edited.holes[1].multiplier).toBe(2);
  });

  it('a double on an incomplete hole still sets the multiplier for later holes', () => {
    const s = summarizeRound(round([BLA3, EMPTY, OR3], { 2: 'orange' }));
    expect(s.holes[1].value).toBe(0);
    expect(s.holes[2].value).toBe(-6);
  });
});

describe('tee order', () => {
  it('hole 1: any order', () => {
    expect(teeOrder(round([]), 1)).toBe('valfri');
  });

  it('the leading team tees first', () => {
    const r = round([BLA3, OR3, OR3]);
    expect(teeOrder(r, 2)).toBe('bla');
    expect(teeOrder(r, 4)).toBe('orange');
  });

  it('when level, same as the previous hole', () => {
    const r = round([OR3, BLA3, LEVEL]);
    expect(teeOrder(r, 2)).toBe('orange'); // Orange 3 up
    expect(teeOrder(r, 3)).toBe('orange'); // level → same as hole 2
    expect(teeOrder(r, 4)).toBe('orange'); // still level
  });

  it('level ever since hole 1 stays "any order"', () => {
    const r = round([LEVEL, LEVEL]);
    expect(teeOrder(r, 2)).toBe('valfri');
    expect(teeOrder(r, 3)).toBe('valfri');
  });
});

describe('finishing', () => {
  it('needs all 18 holes complete', () => {
    expect(canFinishRound(round([]))).toBe(false);
    const seventeen = Array.from({ length: 17 }, () => LEVEL);
    expect(canFinishRound(round(seventeen))).toBe(false);
    expect(canFinishRound(round([...seventeen, LEVEL]))).toBe(true);
  });

  it('the §9 example round can be finished', () => {
    expect(canFinishRound(exampleRound())).toBe(true);
  });

  it('a missing Närmast on one hole blocks finishing', () => {
    const r = exampleRound();
    r.holes[10] = { ...r.holes[10], closest: null };
    expect(canFinishRound(r)).toBe(false);
  });
});
