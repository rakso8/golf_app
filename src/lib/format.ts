import type { Round } from '../game/types.ts';
import { summarizeRound } from '../game/round.ts';
import { TEAM_LABEL, type Team } from '../game/types.ts';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];

/** "2026-12-15" → "15 dec 2026" */
export function formatDate(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** ISO timestamp → "15 dec 2026" in local time. */
export function formatIsoDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** Whole days between an ISO timestamp and now. */
export function daysSince(iso: string): number {
  return Math.floor((Date.now() - Date.parse(iso)) / 86_400_000);
}

/** CSS class suffix for a team: 'b' | 'o' | 'n' (neutral). */
export function teamClass(team: Team | null): 'b' | 'o' | 'n' {
  return team === 'bla' ? 'b' : team === 'orange' ? 'o' : 'n';
}

/** Leading team for a score (positive = Blå). */
export function scoreTeam(score: number): Team | null {
  return score > 0 ? 'bla' : score < 0 ? 'orange' : null;
}

/** "Blå vann med 12" / "Orange vann med 6" / "Lika" for a finished round. */
export function resultText(round: Round): { text: string; team: Team | null } {
  const s = summarizeRound(round).finalScore;
  const team = scoreTeam(s);
  return { text: team ? `${TEAM_LABEL[team]} vann med ${Math.abs(s)}` : 'Lika', team };
}

export function parTotal(holes: { par: number }[]): number {
  return holes.reduce((s, h) => s + h.par, 0);
}

/** "1 punkt" / "4 punkter" */
export function punkter(n: number): string {
  return `${n} ${Math.abs(n) === 1 ? 'punkt' : 'punkter'}`;
}

/** Parse a Swedish number input ("12,4", "-3"). Empty → undefined, invalid → NaN. */
export function parseNum(s: string): number | undefined {
  const t = s.trim().replace(',', '.').replace('−', '-');
  if (!t) return undefined;
  return Number(t);
}
