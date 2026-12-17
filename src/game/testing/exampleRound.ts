// SPEC.md §9: the example round from the rules sheet, used by the tests.

import type { Closest, CourseHole, HoleEntry, RoundInput, RoundPlayer, Strokes, Team } from '../types.ts';

/** Kungsbacka GK (SPEC.md §6 seed data). */
export const KUNGSBACKA_HOLES: CourseHole[] = (
  [
    [3, 15], [4, 7], [5, 11], [4, 17], [4, 1], [5, 9], [3, 13], [4, 3], [4, 5],
    [4, 6], [4, 2], [5, 12], [3, 16], [4, 10], [4, 18], [5, 4], [4, 8], [3, 14],
  ] as const
).map(([par, index]) => ({ par, index }));

export const EXAMPLE_PLAYERS: RoundPlayer[] = [
  { playerId: 'p1', name: 'Spelare 1', team: 'bla', pairSlot: 1, slag: 17 },
  { playerId: 'p2', name: 'Spelare 2', team: 'bla', pairSlot: 2, slag: 7 },
  { playerId: 'p3', name: 'Spelare 3', team: 'orange', pairSlot: 1, slag: 23 },
  { playerId: 'p4', name: 'Spelare 4', team: 'orange', pairSlot: 2, slag: 4 },
];

type Row = [s1: number, s2: number, s3: number, s4: number, closest: 1 | 2 | 3 | 4];

// Strokes S1..S4 and Närmast (player number 1–4), holes 1–18.
const ROWS: Row[] = [
  [3, 3, 4, 3, 2],
  [4, 4, 5, 4, 2],
  [5, 5, 5, 5, 1],
  [7, 5, 4, 4, 3],
  [4, 5, 5, 4, 2],
  [6, 5, 6, 4, 4],
  [4, 4, 3, 3, 2],
  [6, 3, 6, 4, 2],
  [5, 4, 7, 4, 2],
  [6, 4, 7, 5, 2],
  [6, 4, 5, 5, 3],
  [5, 5, 6, 5, 1],
  [4, 3, 4, 2, 4],
  [5, 6, 4, 4, 3],
  [4, 6, 9, 4, 1],
  [6, 5, 7, 5, 3],
  [5, 3, 6, 4, 1],
  [4, 2, 5, 3, 2],
];

const DOUBLES: Record<number, Team> = { 7: 'orange', 13: 'orange' };

export function exampleRound(): RoundInput {
  return {
    course: { holes: KUNGSBACKA_HOLES.map((h) => ({ ...h })) },
    players: EXAMPLE_PLAYERS.map((p) => ({ ...p })),
    holes: ROWS.map(([a, b, c, d, closest], i): HoleEntry => ({
      strokes: [a, b, c, d],
      closest: (closest - 1) as Closest,
      doubleCalledBy: DOUBLES[i + 1] ?? null,
    })),
  };
}

/** A round with nothing entered yet. */
export function emptyRound(players: RoundPlayer[] = EXAMPLE_PLAYERS): RoundInput {
  return {
    course: { holes: KUNGSBACKA_HOLES.map((h) => ({ ...h })) },
    players: players.map((p) => ({ ...p })),
    holes: Array.from({ length: 18 }, (): HoleEntry => ({
      strokes: [null, null, null, null] as [Strokes, Strokes, Strokes, Strokes],
      closest: null,
      doubleCalledBy: null,
    })),
  };
}
