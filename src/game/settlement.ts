// Money settlement at the end of a round (SPEC.md §4.8).

import { leaderOf } from './round.ts';
import type { RoundPlayer, Team } from './types.ts';

export interface Payment {
  fromIndex: number; // index into Round.players (the paying, losing player)
  toIndex: number; // index into Round.players (the paired winner)
  from: string; // name
  to: string; // name
  amount: number; // kr
}

export interface Settlement {
  winner: Team | null; // null = level
  margin: number; // final margin in punkter (always ≥ 0)
  /** Empty when level, or when there's no stake (null or 0). */
  payments: Payment[];
}

/**
 * Each player of the losing team pays the full amount (margin × stake)
 * to their paired opponent (same pairSlot).
 *
 * Example: Blå wins by 21 at 5 kr → each Orange player pays 105 kr to their
 * Blå partner-slot opponent.
 */
export function settle(
  players: RoundPlayer[],
  finalScore: number,
  stakePerPunkt: number | null,
): Settlement {
  const winner = leaderOf(finalScore);
  const margin = Math.abs(finalScore);
  const payments: Payment[] = [];

  if (winner && stakePerPunkt) {
    const amount = margin * stakePerPunkt;
    players.forEach((loser, fromIndex) => {
      if (loser.team === winner) return;
      const toIndex = players.findIndex(
        (p) => p.team === winner && p.pairSlot === loser.pairSlot,
      );
      if (toIndex < 0) return;
      payments.push({
        fromIndex,
        toIndex,
        from: loser.name,
        to: players[toIndex].name,
        amount,
      });
    });
  }

  return { winner, margin, payments };
}

/** "Spelare 3 → Spelare 1: 105 kr" */
export function paymentText(p: Payment): string {
  return `${p.from} → ${p.to}: ${p.amount} kr`;
}
