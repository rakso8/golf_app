// Repository: every read and write the app does goes through here.
// Each edit saves immediately and bumps `updatedAt`. Deleting only sets
// `deleted: true` (a marker), so a merge import on another device learns
// about the deletion too (SPEC.md §2, §6).

import type {
  Closest,
  Course,
  CourseHole,
  HoleEntry,
  Player,
  Round,
  RoundPlayer,
  Strokes,
  Team,
} from '../game/types.ts';
import { HOLE_COUNT } from '../game/types.ts';
import { db } from './db.ts';
import { newId, nowIso } from './util.ts';

// ---------------------------------------------------------------- players

export async function addPlayer(name: string, hcp?: number): Promise<Player> {
  const t = nowIso();
  const player: Player = {
    id: newId(),
    name: name.trim(),
    lastSlagByCourse: {},
    createdAt: t,
    updatedAt: t,
    deleted: false,
  };
  if (hcp !== undefined) player.hcp = hcp;
  await db.players.add(player);
  return player;
}

export async function updatePlayer(
  id: string,
  patch: { name?: string; hcp?: number | undefined },
): Promise<void> {
  await db.transaction('rw', db.players, async () => {
    const p = await db.players.get(id);
    if (!p) return;
    if (patch.name !== undefined) p.name = patch.name.trim();
    if ('hcp' in patch) {
      if (patch.hcp === undefined) delete p.hcp;
      else p.hcp = patch.hcp;
    }
    p.updatedAt = nowIso();
    await db.players.put(p);
  });
}

export async function deletePlayer(id: string): Promise<void> {
  await db.players.update(id, { deleted: true, updatedAt: nowIso() });
}

// ---------------------------------------------------------------- courses

export async function addCourse(name: string, holes: CourseHole[]): Promise<Course> {
  const t = nowIso();
  const course: Course = {
    id: newId(),
    name: name.trim(),
    holes: holes.map((h) => ({ par: h.par, index: h.index })),
    createdAt: t,
    updatedAt: t,
    deleted: false,
  };
  await db.courses.add(course);
  return course;
}

export async function updateCourse(id: string, name: string, holes: CourseHole[]): Promise<void> {
  await db.courses.update(id, {
    name: name.trim(),
    holes: holes.map((h) => ({ par: h.par, index: h.index })),
    updatedAt: nowIso(),
  });
}

export async function deleteCourse(id: string): Promise<void> {
  await db.courses.update(id, { deleted: true, updatedAt: nowIso() });
}

/** Problems with a course's holes, in Swedish; empty when valid. */
export function validateCourse(name: string, holes: { par: number; index: number | null }[]): string[] {
  const errors: string[] = [];
  if (!name.trim()) errors.push('Banan behöver ett namn.');
  if (holes.length !== HOLE_COUNT) errors.push('En bana ska ha 18 hål.');
  const badPar = holes.map((h, i) => (h.par >= 3 && h.par <= 5 ? 0 : i + 1)).filter(Boolean);
  if (badPar.length) errors.push(`Par måste vara 3, 4 eller 5 (hål ${badPar.join(', ')}).`);
  const missing = holes.map((h, i) => (h.index == null ? i + 1 : 0)).filter(Boolean);
  if (missing.length) errors.push(`Index saknas på hål ${missing.join(', ')}.`);
  const outOfRange = holes
    .map((h, i) => (h.index != null && (h.index < 1 || h.index > 18 || !Number.isInteger(h.index)) ? i + 1 : 0))
    .filter(Boolean);
  if (outOfRange.length) errors.push(`Index måste vara 1–18 (hål ${outOfRange.join(', ')}).`);
  const seen = new Map<number, number[]>();
  holes.forEach((h, i) => {
    if (h.index == null) return;
    seen.set(h.index, [...(seen.get(h.index) ?? []), i + 1]);
  });
  const dupes = [...seen.entries()].filter(([, hs]) => hs.length > 1);
  for (const [idx, hs] of dupes) errors.push(`Index ${idx} används flera gånger (hål ${hs.join(', ')}).`);
  // 18 values, all present, in range and unique ⇒ every index 1–18 used exactly once.
  return errors;
}

// ---------------------------------------------------------------- rounds

export function emptyHoles(): HoleEntry[] {
  return Array.from({ length: HOLE_COUNT }, () => ({
    strokes: [null, null, null, null] as [Strokes, Strokes, Strokes, Strokes],
    closest: null,
    doubleCalledBy: null,
  }));
}

export interface NewRoundInput {
  date: string; // YYYY-MM-DD
  course: Course;
  players: RoundPlayer[]; // order: Blå1, Blå2, Orange1, Orange2
  stakePerPunkt: number | null;
}

/**
 * Start a round. Remembers each player's Slag for this course as next
 * time's suggestion.
 */
export async function createRound(input: NewRoundInput): Promise<Round> {
  const t = nowIso();
  const round: Round = {
    id: newId(),
    date: input.date,
    status: 'active',
    course: {
      courseId: input.course.id,
      name: input.course.name,
      holes: input.course.holes.map((h) => ({ par: h.par, index: h.index })),
    },
    players: input.players.map((p) => ({ ...p })),
    stakePerPunkt: input.stakePerPunkt,
    holes: emptyHoles(),
    currentHole: 1,
    createdAt: t,
    updatedAt: t,
    deleted: false,
  };
  await db.transaction('rw', db.rounds, db.players, async () => {
    await db.rounds.add(round);
    for (const rp of input.players) {
      const p = await db.players.get(rp.playerId);
      if (!p) continue;
      p.lastSlagByCourse = { ...p.lastSlagByCourse, [input.course.id]: rp.slag };
      p.updatedAt = nowIso();
      await db.players.put(p);
    }
  });
  return round;
}

/** Read-modify-write one round in a transaction and bump updatedAt. */
async function mutateRound(id: string, fn: (r: Round) => void): Promise<void> {
  await db.transaction('rw', db.rounds, async () => {
    const r = await db.rounds.get(id);
    if (!r) return;
    fn(r);
    r.updatedAt = nowIso();
    await db.rounds.put(r);
  });
}

async function mutateHole(id: string, hole: number, fn: (e: HoleEntry, r: Round) => void) {
  await mutateRound(id, (r) => {
    fn(r.holes[hole - 1], r);
  });
}

export type StrokeOp = 'par' | 'inc' | 'dec' | 'struken';

export const MIN_STROKES = 1;
export const MAX_STROKES = 20;

/**
 * Change one player's strokes on a hole.
 * - 'par': empty → par (the first tap).
 * - 'inc' / 'dec': ±1 (from Struken: back to par).
 * - 'struken': toggle Struken on/off (off = empty again).
 */
export async function changeStrokes(id: string, hole: number, player: number, op: StrokeOp) {
  await mutateHole(id, hole, (e, r) => {
    const par = r.course.holes[hole - 1].par;
    const cur = e.strokes[player];
    let next: Strokes = cur;
    switch (op) {
      case 'par':
        next = par;
        break;
      case 'inc':
        next = typeof cur === 'number' ? Math.min(MAX_STROKES, cur + 1) : par;
        break;
      case 'dec':
        next = typeof cur === 'number' ? Math.max(MIN_STROKES, cur - 1) : par;
        break;
      case 'struken':
        next = cur === 'struken' ? null : 'struken';
        break;
    }
    e.strokes[player] = next;
  });
}

/** Set Närmast hål. Choosing the value that is already set clears it. */
export async function toggleClosest(id: string, hole: number, value: Exclude<Closest, null>) {
  await mutateHole(id, hole, (e) => {
    e.closest = e.closest === value ? null : value;
  });
}

export async function callDouble(id: string, hole: number, team: Team) {
  await mutateHole(id, hole, (e) => {
    e.doubleCalledBy = team;
  });
}

export async function undoDouble(id: string, hole: number) {
  await mutateHole(id, hole, (e) => {
    e.doubleCalledBy = null;
  });
}

/**
 * Remember where to resume. Moving between holes isn't an edit, so this
 * doesn't bump updatedAt.
 */
export async function setCurrentHole(id: string, hole: number) {
  await db.rounds.update(id, { currentHole: hole });
}

export async function finishRound(id: string) {
  await mutateRound(id, (r) => {
    r.status = 'finished';
    r.finishedAt = nowIso();
  });
}

/** Abandon an active round or delete a finished one (deleted marker). */
export async function deleteRound(id: string) {
  await mutateRound(id, (r) => {
    r.deleted = true;
  });
}

// ---------------------------------------------------------------- meta

export const LAST_BACKUP_KEY = 'lastBackupAt';

export async function getLastBackupAt(): Promise<string | null> {
  const m = await db.meta.get(LAST_BACKUP_KEY);
  return typeof m?.value === 'string' ? m.value : null;
}

export async function setLastBackupAt(iso: string) {
  await db.meta.put({ key: LAST_BACKUP_KEY, value: iso });
}

// ---------------------------------------------------------------- storage

/** Ask the browser to keep our data even when storage runs low (SPEC.md §2). */
export async function requestPersistentStorage(): Promise<boolean | null> {
  try {
    if (!navigator.storage?.persist) return null;
    if (await navigator.storage.persisted?.()) return true;
    return await navigator.storage.persist();
  } catch {
    return null;
  }
}
