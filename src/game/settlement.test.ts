import { describe, expect, it } from 'vitest';
import { paymentText, settle } from './settlement.ts';
import { EXAMPLE_PLAYERS } from './testing/exampleRound.ts';

describe('settle', () => {
  it('spec example: Blå wins by 21 at 5 kr → each Orange player pays 105 kr', () => {
    const s = settle(EXAMPLE_PLAYERS, 21, 5);
    expect(s).toMatchObject({ winner: 'bla', margin: 21 });
    expect(s.payments.map(paymentText)).toEqual([
      'Spelare 3 → Spelare 1: 105 kr',
      'Spelare 4 → Spelare 2: 105 kr',
    ]);
    expect(s.payments.map((p) => [p.fromIndex, p.toIndex])).toEqual([
      [2, 0],
      [3, 1],
    ]);
  });

  it('Orange wins: Blå players pay their paired Orange player', () => {
    const s = settle(EXAMPLE_PLAYERS, -6, 10);
    expect(s).toMatchObject({ winner: 'orange', margin: 6 });
    expect(s.payments.map(paymentText)).toEqual([
      'Spelare 1 → Spelare 3: 60 kr',
      'Spelare 2 → Spelare 4: 60 kr',
    ]);
  });

  it('pairs by pairSlot, not by list position', () => {
    const shuffled = [EXAMPLE_PLAYERS[3], EXAMPLE_PLAYERS[0], EXAMPLE_PLAYERS[2], EXAMPLE_PLAYERS[1]];
    const s = settle(shuffled, 2, 1);
    expect(s.payments.map(paymentText).sort()).toEqual([
      'Spelare 3 → Spelare 1: 2 kr',
      'Spelare 4 → Spelare 2: 2 kr',
    ]);
  });

  it('no stake: winner and margin, but no payments', () => {
    expect(settle(EXAMPLE_PLAYERS, 34, null)).toEqual({ winner: 'bla', margin: 34, payments: [] });
    expect(settle(EXAMPLE_PLAYERS, 34, 0)).toEqual({ winner: 'bla', margin: 34, payments: [] });
  });

  it('level: nobody pays', () => {
    expect(settle(EXAMPLE_PLAYERS, 0, 5)).toEqual({ winner: null, margin: 0, payments: [] });
  });

  it('decimal stakes work', () => {
    expect(settle(EXAMPLE_PLAYERS, 3, 2.5).payments[0].amount).toBe(7.5);
  });
});
