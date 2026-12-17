import { describe, expect, it } from 'vitest';
import { isHoleComplete, scoreHole } from './hole.ts';
import type { Closest, CourseHole, HoleEntry, RoundPlayer, Strokes } from './types.ts';

// Four players with Slag 0 on a par 4: poäng = 6 − strokes (min 0).
const PLAYERS: RoundPlayer[] = [
  { playerId: 'a', name: 'B1', team: 'bla', pairSlot: 1, slag: 0 },
  { playerId: 'b', name: 'B2', team: 'bla', pairSlot: 2, slag: 0 },
  { playerId: 'c', name: 'O1', team: 'orange', pairSlot: 1, slag: 0 },
  { playerId: 'd', name: 'O2', team: 'orange', pairSlot: 2, slag: 0 },
];
const PAR4: CourseHole = { par: 4, index: 1 };

function entry(strokes: [Strokes, Strokes, Strokes, Strokes], closest: Closest = 'ingen'): HoleEntry {
  return { strokes, closest, doubleCalledBy: null };
}
const score = (strokes: [Strokes, Strokes, Strokes, Strokes], closest: Closest = 'ingen', mult = 1) =>
  scoreHole(PAR4, PLAYERS, entry(strokes, closest), mult);

describe('Bästa individuella poäng', () => {
  it('one player on top wins it for their team', () => {
    expect(score([4, 5, 5, 5]).contests.bestIndividual).toBe('bla');
  });

  it('both teammates sharing the top score still win', () => {
    expect(score([4, 4, 5, 5]).contests.bestIndividual).toBe('bla');
  });

  it('players from both teams sharing the top score → nobody', () => {
    expect(score([4, 6, 4, 6]).contests.bestIndividual).toBeNull();
  });

  it('all four level → nobody', () => {
    expect(score([5, 5, 5, 5]).contests.bestIndividual).toBeNull();
  });
});

describe('Bästa lagpoäng', () => {
  it('higher team sum wins', () => {
    // Blå 2+1 = 3, Orange 3+0 = 3 → tie; individual best is Orange.
    const r = score([4, 5, 3, 7]);
    expect(r.teamPoints).toEqual({ bla: 3, orange: 3 });
    expect(r.contests.bestTeam).toBeNull();
    expect(r.contests.bestIndividual).toBe('orange');
  });

  it('team with the better sum wins even without the best player', () => {
    // Blå 2+2 = 4, Orange 3+0 = 3.
    const r = score([4, 4, 3, 7]);
    expect(r.contests.bestTeam).toBe('bla');
    expect(r.contests.bestIndividual).toBe('orange');
  });
});

describe('Närmast hål', () => {
  it('the tapped player wins it for their team', () => {
    expect(score([5, 5, 5, 5], 3).contests.closest).toBe('orange');
    expect(score([5, 5, 5, 5], 1).contests.closest).toBe('bla');
  });

  it('Ingen → no punkt', () => {
    const r = score([5, 5, 5, 5], 'ingen');
    expect(r.contests.closest).toBeNull();
    expect(r.complete).toBe(true);
  });
});

describe('Birdie', () => {
  it('one team birdie wins it', () => {
    expect(score([3, 5, 5, 5]).contests.birdie).toBe('bla');
  });

  it('both teams birdie → cancels', () => {
    expect(score([3, 5, 3, 5]).contests.birdie).toBeNull();
  });

  it('two birdies in the same team still give 1 punkt', () => {
    const r = score([3, 3, 5, 5], 'ingen');
    expect(r.contests.birdie).toBe('bla');
    // individual + team + birdie = 3, not 4
    expect(r.contestsWon.bla).toBe(3);
  });

  it('eagle counts as a birdie', () => {
    expect(score([2, 5, 5, 5]).contests.birdie).toBe('bla');
  });

  it('handicap birdie (net) does not count', () => {
    const helped = PLAYERS.map((p, i) => (i === 0 ? { ...p, slag: 18 } : p));
    const r = scoreHole(PAR4, helped, entry([4, 5, 5, 5]));
    expect(r.players[0].points).toBe(3);
    expect(r.players[0].birdie).toBe(false);
    expect(r.contests.birdie).toBeNull();
  });
});

describe('Struken', () => {
  it('Struken = 0 poäng, no birdie, and the hole can still be complete', () => {
    const r = score(['struken', 5, 5, 5], 'ingen');
    expect(r.players[0].points).toBe(0);
    expect(r.players[0].birdie).toBe(false);
    expect(r.complete).toBe(true);
    expect(r.teamPoints).toEqual({ bla: 1, orange: 2 });
    expect(r.contests.bestTeam).toBe('orange');
  });
});

describe('hole value', () => {
  it('only the difference counts', () => {
    // B1 has Slag 18, so a 4 gives 3 poäng (no birdie).
    // Blå: individual (B1 alone on 3) + closest; Orange: team (2+2 vs 3+0).
    const helped = PLAYERS.map((p, i) => (i === 0 ? { ...p, slag: 18 } : p));
    const r = scoreHole(PAR4, helped, entry([4, 8, 4, 4], 0));
    expect(r.contestsWon).toEqual({ bla: 2, orange: 1 });
    expect(r.difference).toBe(1);
    expect(r.value).toBe(1);
  });

  it('negative value means Orange won the hole', () => {
    const r = score([5, 5, 4, 5], 2);
    expect(r.value).toBe(-3);
  });

  it('a level hole is worth 0 (never −0)', () => {
    expect(Object.is(score([5, 5, 5, 5], 'ingen', 4).value, 0)).toBe(true);
  });

  it('sweep (all 4 contests) doubles; it needs a birdie', () => {
    const r = score([3, 5, 5, 5], 0);
    expect(r.sweep).toBe('bla');
    expect(r.value).toBe(8);
  });

  it('three contests without a birdie is not a sweep', () => {
    const r = score([4, 5, 5, 5], 0);
    expect(r.sweep).toBeNull();
    expect(r.value).toBe(3);
  });

  it('×4 doubling plus a sweep = 32', () => {
    expect(score([5, 5, 3, 5], 2, 4).value).toBe(-32);
    expect(score([3, 5, 5, 5], 0, 4).value).toBe(32);
  });
});

describe('incomplete holes', () => {
  it('missing strokes → incomplete, worth 0, but entered poäng still shown', () => {
    const r = score([3, null, 5, 5], 0);
    expect(r.complete).toBe(false);
    expect(r.value).toBe(0);
    expect(r.contests).toEqual({ bestIndividual: null, bestTeam: null, closest: null, birdie: null });
    expect(r.players[0].points).toBe(3);
    expect(r.players[0].birdie).toBe(true);
    expect(r.players[1].points).toBeNull();
  });

  it('Närmast not set → incomplete', () => {
    expect(isHoleComplete(entry([4, 4, 4, 4], null))).toBe(false);
    expect(score([3, 5, 5, 5], null).value).toBe(0);
  });

  it('all strokes plus Ingen → complete', () => {
    expect(isHoleComplete(entry([4, 'struken', 4, 4], 'ingen'))).toBe(true);
  });
});

describe('extra strokes on the hole', () => {
  it('reported per player for the dots', () => {
    const ps = PLAYERS.map((p, i) => ({ ...p, slag: [0, 18, 23, -1][i] }));
    const r = scoreHole({ par: 4, index: 18 }, ps, entry([4, 4, 4, 4]));
    expect(r.players.map((p) => p.received)).toEqual([0, 1, 1, -1]);
    expect(r.players.map((p) => p.points)).toEqual([2, 3, 3, 1]);
  });
});
