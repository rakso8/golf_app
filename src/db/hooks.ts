// React hooks that read from the database and re-render on every change.

import { useLiveQuery } from 'dexie-react-hooks';
import type { Course, Player, Round } from '../game/types.ts';
import { db } from './db.ts';
import { LAST_BACKUP_KEY } from './repo.ts';

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'sv');

/** Players that aren't deleted, sorted by name. undefined while loading. */
export function usePlayers(): Player[] | undefined {
  return useLiveQuery(async () => (await db.players.toArray()).filter((p) => !p.deleted).sort(byName));
}

export function useCourses(): Course[] | undefined {
  return useLiveQuery(async () => (await db.courses.toArray()).filter((c) => !c.deleted).sort(byName));
}

/** A course by id (deleted ones too, so an open edit screen doesn't vanish). null = not found. */
export function useCourse(id: string | undefined): Course | null | undefined {
  return useLiveQuery(async () => (id ? ((await db.courses.get(id)) ?? null) : null), [id]);
}

/** A round by id. null = not found or deleted. */
export function useRound(id: string | undefined): Round | null | undefined {
  return useLiveQuery(async () => {
    if (!id) return null;
    const r = await db.rounds.get(id);
    return r && !r.deleted ? r : null;
  }, [id]);
}

/** Active rounds (normally 0 or 1), newest first. */
export function useActiveRounds(): Round[] | undefined {
  return useLiveQuery(async () =>
    (await db.rounds.where('status').equals('active').toArray())
      .filter((r) => !r.deleted)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  );
}

/** Finished rounds, newest first. */
export function useFinishedRounds(): Round[] | undefined {
  return useLiveQuery(async () =>
    (await db.rounds.where('status').equals('finished').toArray())
      .filter((r) => !r.deleted)
      .sort((a, b) => b.date.localeCompare(a.date) || (b.finishedAt ?? '').localeCompare(a.finishedAt ?? '')),
  );
}

/** ISO time of the last export, null if never. undefined while loading. */
export function useLastBackupAt(): string | null | undefined {
  return useLiveQuery(async () => {
    const m = await db.meta.get(LAST_BACKUP_KEY);
    return typeof m?.value === 'string' ? m.value : null;
  });
}

/** Whether there's anything worth backing up (a player or a round). */
export function useHasUserData(): boolean | undefined {
  return useLiveQuery(async () => (await db.players.count()) + (await db.rounds.count()) > 0);
}
