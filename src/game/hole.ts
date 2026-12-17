// One hole: completeness, the 4 contests, sweep and hole value
// (SPEC.md §4.3, §4.4, §5).

import { isBirdie, receivedStrokes, stablefordPoints } from './strokes.ts';
import type { CourseHole, HoleEntry, RoundPlayer, Team } from './types.ts';

/** Winner of each of the 4 contests; null = nobody wins that punkt. */
export interface ContestWinners {
  bestIndividual: Team | null; // Bästa individuella poäng
  bestTeam: Team | null; // Bästa lagpoäng
  closest: Team | null; // Närmast hål
  birdie: Team | null; // Birdie
}

export const CONTEST_KEYS = ['bestIndividual', 'bestTeam', 'closest', 'birdie'] as const;

export interface PlayerHoleResult {
  received: number; // extra strokes on this hole (dots in the UI)
  points: number | null; // Stableford poäng; null = strokes not entered yet
  birdie: boolean; // real-stroke birdie or better
}

export interface HoleScore {
  /** Per player, same order as the round's players. Available even if the hole isn't complete. */
  players: PlayerHoleResult[];
  /** All 4 strokes entered (or Struken) and Närmast hål set. */
  complete: boolean;
  /** Contest winners. All null when the hole isn't complete. */
  contests: ContestWinners;
  /** Contests won per team (0 when incomplete). */
  contestsWon: Record<Team, number>;
  /** Team poäng (sum of both players; missing strokes count 0). */
  teamPoints: Record<Team, number>;
  /** The team that won all 4 contests, if any. */
  sweep: Team | null;
  /** Blå contests won − Orange contests won (0 when incomplete). */
  difference: number;
  /** Doubling multiplier in force on this hole (1, 2 or 4; more only if doubles are mis-recorded). */
  multiplier: number;
  /** difference × multiplier × (2 if sweep). Positive = Blå. 0 when incomplete. */
  value: number;
}

/** A hole is complete when all 4 players have strokes (or Struken) and Närmast hål is set. */
export function isHoleComplete(entry: HoleEntry): boolean {
  return entry.strokes.every((s) => s !== null) && entry.closest !== null;
}

/** The opposing team. */
export function otherTeam(team: Team): Team {
  return team === 'bla' ? 'orange' : 'bla';
}

/**
 * Winner when each team either "has it" or not: one team only → that team;
 * both or neither → nobody.
 */
function soleTeam(bla: boolean, orange: boolean): Team | null {
  if (bla && !orange) return 'bla';
  if (orange && !bla) return 'orange';
  return null;
}

function higher(bla: number, orange: number): Team | null {
  if (bla > orange) return 'bla';
  if (orange > bla) return 'orange';
  return null;
}

/**
 * Score one hole.
 *
 * @param courseHole par and index of the hole
 * @param players    the 4 round players (order matches entry.strokes)
 * @param entry      what the scorekeeper entered
 * @param multiplier doubling multiplier in force on this hole (default 1)
 */
export function scoreHole(
  courseHole: CourseHole,
  players: RoundPlayer[],
  entry: HoleEntry,
  multiplier = 1,
): HoleScore {
  const { par, index } = courseHole;

  const playerResults: PlayerHoleResult[] = players.map((p, i) => {
    const received = receivedStrokes(p.slag, index);
    const strokes = entry.strokes[i];
    return {
      received,
      points: stablefordPoints(strokes, par, received),
      birdie: isBirdie(strokes, par),
    };
  });

  const teamPoints: Record<Team, number> = { bla: 0, orange: 0 };
  players.forEach((p, i) => {
    teamPoints[p.team] += playerResults[i].points ?? 0;
  });

  const complete = isHoleComplete(entry);
  const noContests: ContestWinners = {
    bestIndividual: null,
    bestTeam: null,
    closest: null,
    birdie: null,
  };

  if (!complete) {
    return {
      players: playerResults,
      complete,
      contests: noContests,
      contestsWon: { bla: 0, orange: 0 },
      teamPoints,
      sweep: null,
      difference: 0,
      multiplier,
      value: 0,
    };
  }

  // 1. Best individual poäng: the top score must be held by one team only.
  const points = playerResults.map((r) => r.points ?? 0);
  const top = Math.max(...points);
  const topTeams = new Set(players.filter((_, i) => points[i] === top).map((p) => p.team));
  const bestIndividual = soleTeam(topTeams.has('bla'), topTeams.has('orange'));

  // 2. Best team poäng.
  const bestTeam = higher(teamPoints.bla, teamPoints.orange);

  // 3. Closest to the hole ('ingen' = nobody).
  const closest = entry.closest === 'ingen' ? null : players[entry.closest as number].team;

  // 4. Birdie: cancels if both teams have one.
  const birdieTeams = new Set(players.filter((_, i) => playerResults[i].birdie).map((p) => p.team));
  const birdie = soleTeam(birdieTeams.has('bla'), birdieTeams.has('orange'));

  const contests: ContestWinners = { bestIndividual, bestTeam, closest, birdie };
  const contestsWon: Record<Team, number> = { bla: 0, orange: 0 };
  for (const key of CONTEST_KEYS) {
    const w = contests[key];
    if (w) contestsWon[w] += 1;
  }

  const sweep: Team | null =
    contestsWon.bla === 4 ? 'bla' : contestsWon.orange === 4 ? 'orange' : null;
  const difference = contestsWon.bla - contestsWon.orange;
  const value = difference * multiplier * (sweep ? 2 : 1);

  return {
    players: playerResults,
    complete,
    contests,
    contestsWon,
    teamPoints,
    sweep,
    difference,
    multiplier,
    // Avoid -0 when difference is 0.
    value: value === 0 ? 0 : value,
  };
}
