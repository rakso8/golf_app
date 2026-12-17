// The Dexie (IndexedDB) database. Only src/db/ talks to Dexie directly;
// the screens use the repository functions in repo.ts and the hooks in hooks.ts.
//
// RULE (SPEC.md §2): never clear or recreate this database once the app is in
// use. Schema changes are new `this.version(n).stores(...).upgrade(...)` steps
// that keep existing data.

import Dexie, { type Table } from 'dexie';
import type { Course, Meta, Player, Round } from '../game/types.ts';
import { seedCourses } from './seed.ts';

export class UmbriagoDB extends Dexie {
  players!: Table<Player, string>;
  courses!: Table<Course, string>;
  rounds!: Table<Round, string>;
  meta!: Table<Meta, string>;

  constructor(name = 'umbriago') {
    super(name);
    this.version(1).stores({
      players: 'id, updatedAt',
      courses: 'id, updatedAt',
      rounds: 'id, status, date, updatedAt',
      meta: 'key',
    });
    // Runs once, when the database is first created (never again).
    this.on('populate', (tx) => {
      tx.table('courses').bulkAdd(seedCourses());
    });
  }
}

export const db = new UmbriagoDB();
