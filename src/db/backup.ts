// Backup file: export, validation, merge (with preview) and replace all
// (SPEC.md §6 "Backup format").

import type { Course, Player, Round } from '../game/types.ts';
import { HOLE_COUNT, PLAYER_COUNT } from '../game/types.ts';
import { db } from './db.ts';
import { setLastBackupAt } from './repo.ts';
import { nowIso } from './util.ts';

export const BACKUP_APP = 'umbriago';
export const BACKUP_FORMAT_VERSION = 1;

export interface BackupFile {
  app: typeof BACKUP_APP;
  formatVersion: number;
  exportedAt: string;
  players: Player[];
  courses: Course[];
  rounds: Round[];
}

export type RecordKind = 'players' | 'courses' | 'rounds';
export const RECORD_KINDS: RecordKind[] = ['players', 'courses', 'rounds'];

/** Thrown for files we can't import. The message is Swedish, for the screen. */
export class BackupError extends Error {}

// ---------------------------------------------------------------- export

/** Everything in the three data tables, deleted markers included. */
export async function buildBackup(): Promise<BackupFile> {
  const [players, courses, rounds] = await Promise.all([
    db.players.toArray(),
    db.courses.toArray(),
    db.rounds.toArray(),
  ]);
  return {
    app: BACKUP_APP,
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    players,
    courses,
    rounds,
  };
}

export function backupFileName(date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `umbriago-${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}.backup.json`;
}

export type ExportResult = 'shared' | 'downloaded' | 'cancelled';

/**
 * Export a backup. On a phone/tablet with file sharing: the share sheet
 * (→ "Spara i Filer" / iCloud Drive). Elsewhere: a normal download.
 * Sets lastBackupAt on success.
 */
export async function exportBackup(): Promise<ExportResult> {
  const data = await buildBackup();
  const name = backupFileName();
  const json = JSON.stringify(data, null, 2);
  const file = new File([json], name, { type: 'application/json' });

  const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name });
      await setLastBackupAt(nowIso());
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
      // Sharing failed for another reason: fall back to a download.
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  await setLastBackupAt(nowIso());
  return 'downloaded';
}

// ---------------------------------------------------------------- import: parse + validate

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';

function baseRecord(r: unknown, what: string): Record<string, unknown> {
  if (!isObj(r) || !isStr(r.id) || !r.id || !isStr(r.updatedAt)) {
    throw new BackupError(`Filen är skadad: en post bland ${what} saknar id eller ändringstid.`);
  }
  return r;
}

function normalizeSynced<T>(r: Record<string, unknown>): T {
  return {
    ...r,
    createdAt: isStr(r.createdAt) ? r.createdAt : (r.updatedAt as string),
    deleted: r.deleted === true,
  } as T;
}

function checkPlayer(raw: unknown): Player {
  const r = baseRecord(raw, 'spelarna');
  if (!isStr(r.name)) throw new BackupError('Filen är skadad: en spelare saknar namn.');
  const p = normalizeSynced<Player>(r);
  if (!isObj(p.lastSlagByCourse)) p.lastSlagByCourse = {};
  return p;
}

function checkHoles(holes: unknown, what: string) {
  if (!Array.isArray(holes) || holes.length !== HOLE_COUNT || !holes.every((h) => isObj(h) && typeof h.par === 'number' && typeof h.index === 'number')) {
    throw new BackupError(`Filen är skadad: ${what} har inte 18 hål med par och index.`);
  }
}

function checkCourse(raw: unknown): Course {
  const r = baseRecord(raw, 'banorna');
  if (!isStr(r.name)) throw new BackupError('Filen är skadad: en bana saknar namn.');
  if (!(r.deleted === true)) checkHoles(r.holes, `banan ”${r.name}”`);
  return normalizeSynced<Course>(r);
}

function checkRound(raw: unknown): Round {
  const r = baseRecord(raw, 'rundorna');
  const deleted = r.deleted === true;
  if (!deleted) {
    if (!isStr(r.date) || (r.status !== 'active' && r.status !== 'finished')) {
      throw new BackupError('Filen är skadad: en runda saknar datum eller status.');
    }
    if (!isObj(r.course)) throw new BackupError('Filen är skadad: en runda saknar bana.');
    checkHoles(r.course.holes, 'en rundas bana');
    if (!Array.isArray(r.players) || r.players.length !== PLAYER_COUNT) {
      throw new BackupError('Filen är skadad: en runda har inte 4 spelare.');
    }
    if (!Array.isArray(r.holes) || r.holes.length !== HOLE_COUNT || !r.holes.every((h) => isObj(h) && Array.isArray(h.strokes) && h.strokes.length === 4)) {
      throw new BackupError('Filen är skadad: en runda har inte 18 hål.');
    }
  }
  return normalizeSynced<Round>(r);
}

/** Upgrade an older backup format to the current one (only v1 exists so far). */
function upgrade(data: Record<string, unknown>): Record<string, unknown> {
  // Future: if (data.formatVersion === 1) { ...convert...; data.formatVersion = 2; }
  return data;
}

/** Parse and check a backup file's text. Throws BackupError with a Swedish message. */
export function parseBackup(text: string): BackupFile {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new BackupError('Filen går inte att läsa. Är det verkligen en säkerhetskopia från Umbriago?');
  }
  if (!isObj(data) || data.app !== BACKUP_APP) {
    throw new BackupError('Det här är inte en säkerhetskopia från Umbriago.');
  }
  const v = data.formatVersion;
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 1) {
    throw new BackupError('Filen har ett okänt format.');
  }
  if (v > BACKUP_FORMAT_VERSION) {
    throw new BackupError('Filen kommer från en nyare version av appen. Uppdatera appen och försök igen.');
  }
  const up = upgrade(data);
  for (const k of RECORD_KINDS) {
    if (!Array.isArray(up[k])) throw new BackupError(`Filen är skadad: listan ”${k}” saknas.`);
  }
  return {
    app: BACKUP_APP,
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: isStr(up.exportedAt) ? up.exportedAt : '',
    players: (up.players as unknown[]).map(checkPlayer),
    courses: (up.courses as unknown[]).map(checkCourse),
    rounds: (up.rounds as unknown[]).map(checkRound),
  };
}

// ---------------------------------------------------------------- merge

export interface MergeCounts {
  new: number; // not on this device yet
  updated: number; // newer in the file
  unchanged: number; // same or older in the file (nothing happens)
  deleted: number; // deleted in the file (newer), still here on this device
}

export type MergePreview = Record<RecordKind, MergeCounts>;

interface Synced {
  id: string;
  updatedAt: string;
  deleted: boolean;
}

type Decision = 'new' | 'updated' | 'unchanged' | 'deleted';

/** What happens to one incoming record. Writes happen for every decision except 'unchanged'. */
function decide(incoming: Synced, local: Synced | undefined): { decision: Decision; write: boolean } {
  if (!local) {
    // A record that's already deleted elsewhere: store the marker, but nothing visible changes.
    return incoming.deleted ? { decision: 'unchanged', write: true } : { decision: 'new', write: true };
  }
  if (incoming.updatedAt <= local.updatedAt) return { decision: 'unchanged', write: false };
  if (incoming.deleted && !local.deleted) return { decision: 'deleted', write: true };
  if (incoming.deleted && local.deleted) return { decision: 'unchanged', write: true };
  return { decision: 'updated', write: true };
}

async function plan(file: BackupFile) {
  const result = {} as Record<RecordKind, { counts: MergeCounts; writes: Synced[] }>;
  for (const kind of RECORD_KINDS) {
    const table = db.table<Synced, string>(kind);
    const incoming = file[kind] as unknown as Synced[];
    const locals = await table.bulkGet(incoming.map((r) => r.id));
    const counts: MergeCounts = { new: 0, updated: 0, unchanged: 0, deleted: 0 };
    const writes: Synced[] = [];
    incoming.forEach((rec, i) => {
      const { decision, write } = decide(rec, locals[i]);
      counts[decision]++;
      if (write) writes.push(rec);
    });
    result[kind] = { counts, writes };
  }
  return result;
}

/** Counts per type of what a merge would do. Writes nothing. */
export async function previewMerge(file: BackupFile): Promise<MergePreview> {
  const p = await plan(file);
  return {
    players: p.players.counts,
    courses: p.courses.counts,
    rounds: p.rounds.counts,
  };
}

/** Merge: per record id, the newer updatedAt wins (deleted markers included). */
export async function applyMerge(file: BackupFile): Promise<MergePreview> {
  return db.transaction('rw', db.players, db.courses, db.rounds, async () => {
    const p = await plan(file);
    for (const kind of RECORD_KINDS) {
      if (p[kind].writes.length) await db.table(kind).bulkPut(p[kind].writes);
    }
    return { players: p.players.counts, courses: p.courses.counts, rounds: p.rounds.counts };
  });
}

/** Replace all: clear the three data tables and load the file, in one transaction. */
export async function replaceAll(file: BackupFile): Promise<void> {
  await db.transaction('rw', db.players, db.courses, db.rounds, async () => {
    await Promise.all([db.players.clear(), db.courses.clear(), db.rounds.clear()]);
    await db.players.bulkAdd(file.players);
    await db.courses.bulkAdd(file.courses);
    await db.rounds.bulkAdd(file.rounds);
  });
}

/** Visible (not deleted) records per type in a file, for the confirm text. */
export function visibleCounts(file: BackupFile): Record<RecordKind, number> {
  return {
    players: file.players.filter((r) => !r.deleted).length,
    courses: file.courses.filter((r) => !r.deleted).length,
    rounds: file.rounds.filter((r) => !r.deleted).length,
  };
}
