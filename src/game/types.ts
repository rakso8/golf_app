// Shared data types (SPEC.md §6). Used by the calculation module now and by
// the database layer (src/db/) later, so keep them in sync with the spec.

export type Team = 'bla' | 'orange';

export const TEAMS: readonly Team[] = ['bla', 'orange'];

/** Swedish display names for the teams. */
export const TEAM_LABEL: Record<Team, string> = {
  bla: 'Blå',
  orange: 'Orange',
};

export interface SyncedRecord {
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
  deleted: boolean;
}

export interface Player extends SyncedRecord {
  // store: players  'id, updatedAt'
  id: string;
  name: string;
  hcp?: number; // optional, informational only in Stage 1
  lastSlagByCourse: Record<string, number>; // courseId → last Slag used (prefill)
}

export interface CourseHole {
  par: 3 | 4 | 5;
  index: number; // 1..18, each once per course
}

export interface Course extends SyncedRecord {
  // store: courses  'id, updatedAt'
  id: string;
  name: string;
  holes: CourseHole[]; // exactly 18
}

export interface RoundPlayer {
  playerId: string;
  name: string; // copy at round start
  team: Team;
  pairSlot: 1 | 2; // Blå 1 ↔ Orange 1, Blå 2 ↔ Orange 2 (settlement)
  slag: number; // may be negative
}

/** Strokes on one hole: a number, 'struken' (picked up) or null (not entered yet). */
export type Strokes = number | 'struken' | null;

/** Index into Round.players (0..3), 'ingen' (nobody qualified) or null (not set yet). */
export type Closest = 0 | 1 | 2 | 3 | 'ingen' | null;

export interface HoleEntry {
  strokes: [Strokes, Strokes, Strokes, Strokes]; // same order as Round.players
  closest: Closest;
  doubleCalledBy: Team | null;
}

export interface Round extends SyncedRecord {
  // store: rounds  'id, status, date, updatedAt'
  id: string;
  date: string; // YYYY-MM-DD
  status: 'active' | 'finished';
  course: { courseId: string; name: string; holes: CourseHole[] }; // snapshot
  players: RoundPlayer[]; // exactly 4, order: Blå1, Blå2, Orange1, Orange2
  stakePerPunkt: number | null;
  holes: HoleEntry[]; // exactly 18
  currentHole: number; // 1..18, where to resume
  finishedAt?: string;
}

export interface Meta {
  // store: meta  'key'  (device-local, not in backups)
  key: string; // e.g. 'lastBackupAt'
  value: unknown;
}

/**
 * The parts of a Round the calculations need. Every function in src/game
 * accepts this, so a full Round works too.
 */
export type RoundInput = {
  course: { holes: CourseHole[] };
  players: RoundPlayer[];
  holes: HoleEntry[];
};

export const HOLE_COUNT = 18;
export const PLAYER_COUNT = 4;
