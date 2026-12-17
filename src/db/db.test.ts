import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { summarizeRound } from '../game/round.ts';
import { exampleRound, EXAMPLE_PLAYERS, KUNGSBACKA_HOLES } from '../game/testing/exampleRound.ts';
import type { Closest } from '../game/types.ts';
import {
  applyMerge,
  BackupError,
  buildBackup,
  parseBackup,
  previewMerge,
  replaceAll,
} from './backup.ts';
import { db } from './db.ts';
import {
  addCourse,
  addPlayer,
  callDouble,
  changeStrokes,
  createRound,
  deletePlayer,
  finishRound,
  toggleClosest,
  undoDouble,
  updatePlayer,
  validateCourse,
} from './repo.ts';
import { kungsbackaHoles, KUNGSBACKA_NAME } from './seed.ts';

beforeEach(async () => {
  // Tests only: start from a fresh database each time.
  await db.delete();
  await db.open();
});

const visibleCourses = async () => (await db.courses.toArray()).filter((c) => !c.deleted);

describe('seed', () => {
  it('creates Kungsbacka GK once, matching SPEC §6', async () => {
    const courses = await visibleCourses();
    expect(courses).toHaveLength(1);
    expect(courses[0].name).toBe(KUNGSBACKA_NAME);
    expect(courses[0].holes).toEqual(KUNGSBACKA_HOLES);
    // Note: the SPEC §6 table adds up to par 72 (the spec text says 71).
    expect(kungsbackaHoles().reduce((s, h) => s + h.par, 0)).toBe(72);
    // Re-opening doesn't seed again.
    db.close();
    await db.open();
    expect(await db.courses.count()).toBe(1);
  });
});

describe('players', () => {
  it('adds, edits and deletes with a marker', async () => {
    const p = await addPlayer('  Anna ', 12.4);
    expect(p.name).toBe('Anna');
    await updatePlayer(p.id, { name: 'Anna B', hcp: undefined });
    const edited = await db.players.get(p.id);
    expect(edited?.name).toBe('Anna B');
    expect(edited?.hcp).toBeUndefined();
    expect(edited!.updatedAt > p.updatedAt).toBe(true);
    await deletePlayer(p.id);
    const del = await db.players.get(p.id);
    expect(del?.deleted).toBe(true); // still there: a marker, not a hard delete
  });
});

describe('course validation', () => {
  it('accepts Kungsbacka and reports bad index/par in Swedish', () => {
    expect(validateCourse('K', kungsbackaHoles())).toEqual([]);
    const holes = kungsbackaHoles().map((h) => ({ ...h, index: h.index as number | null }));
    holes[1].index = 15; // duplicate of hole 1
    holes[2].par = 6 as 3;
    holes[3].index = null;
    const errs = validateCourse('', holes);
    expect(errs.join(' ')).toMatch(/namn/);
    expect(errs.join(' ')).toMatch(/Index 15 används flera gånger \(hål 1, 2\)/);
    expect(errs.join(' ')).toMatch(/Par måste vara 3, 4 eller 5 \(hål 3\)/);
    expect(errs.join(' ')).toMatch(/Index saknas på hål 4/);
  });
});

/** Play the §9 example round through the repository, the way the UI does. */
async function playExampleRound() {
  const course = (await visibleCourses())[0];
  const ids: string[] = [];
  for (const p of EXAMPLE_PLAYERS) ids.push((await addPlayer(p.name)).id);
  const round = await createRound({
    date: '2026-12-15',
    course,
    players: EXAMPLE_PLAYERS.map((p, i) => ({ ...p, playerId: ids[i] })),
    stakePerPunkt: 5,
  });
  const ex = exampleRound();
  for (let h = 1; h <= 18; h++) {
    const entry = ex.holes[h - 1];
    const par = course.holes[h - 1].par;
    if (entry.doubleCalledBy) await callDouble(round.id, h, entry.doubleCalledBy);
    for (let k = 0; k < 4; k++) {
      const target = entry.strokes[k] as number;
      await changeStrokes(round.id, h, k, 'par');
      for (let n = par; n < target; n++) await changeStrokes(round.id, h, k, 'inc');
      for (let n = par; n > target; n--) await changeStrokes(round.id, h, k, 'dec');
    }
    await toggleClosest(round.id, h, entry.closest as Exclude<Closest, null>);
  }
  return { round, ids, course };
}

describe('rounds', () => {
  it('plays the §9 example round through the repository: Blå wins by 34', async () => {
    const { round, ids, course } = await playExampleRound();
    const saved = (await db.rounds.get(round.id))!;
    const s = summarizeRound(saved);
    expect(s.finalScore).toBe(34);
    expect(s.canFinish).toBe(true);
    await finishRound(round.id);
    expect((await db.rounds.get(round.id))?.status).toBe('finished');
    // Slag remembered per course.
    expect((await db.players.get(ids[2]))?.lastSlagByCourse[course.id]).toBe(23);
  });

  it('stroke entry: struken toggles, ± from struken goes to par, closest toggles off, undo double', async () => {
    const course = (await visibleCourses())[0];
    const ids: string[] = [];
    for (const p of EXAMPLE_PLAYERS) ids.push((await addPlayer(p.name)).id);
    const r = await createRound({
      date: '2026-12-15',
      course,
      players: EXAMPLE_PLAYERS.map((p, i) => ({ ...p, playerId: ids[i] })),
      stakePerPunkt: null,
    });
    await changeStrokes(r.id, 1, 0, 'struken');
    expect((await db.rounds.get(r.id))!.holes[0].strokes[0]).toBe('struken');
    await changeStrokes(r.id, 1, 0, 'inc');
    expect((await db.rounds.get(r.id))!.holes[0].strokes[0]).toBe(3);
    await changeStrokes(r.id, 1, 0, 'dec');
    await changeStrokes(r.id, 1, 0, 'dec');
    await changeStrokes(r.id, 1, 0, 'dec');
    expect((await db.rounds.get(r.id))!.holes[0].strokes[0]).toBe(1); // never below 1
    await toggleClosest(r.id, 1, 2);
    await toggleClosest(r.id, 1, 2);
    expect((await db.rounds.get(r.id))!.holes[0].closest).toBeNull();
    await callDouble(r.id, 1, 'orange');
    await undoDouble(r.id, 1);
    expect((await db.rounds.get(r.id))!.holes[0].doubleCalledBy).toBeNull();
  });
});

describe('backup', () => {
  it('refuses foreign, newer and broken files', () => {
    expect(() => parseBackup('not json')).toThrow(BackupError);
    expect(() => parseBackup('{"app":"other","formatVersion":1}')).toThrow(/inte en säkerhetskopia/);
    expect(() => parseBackup('{"app":"umbriago","formatVersion":2,"players":[],"courses":[],"rounds":[]}')).toThrow(/nyare version/);
    expect(() => parseBackup('{"app":"umbriago","formatVersion":1,"players":[{"name":"x"}],"courses":[],"rounds":[]}')).toThrow(/saknar id/);
  });

  it('export → replace all restores everything', async () => {
    await playExampleRound();
    const text = JSON.stringify(await buildBackup());
    const file = parseBackup(text);
    await addPlayer('Extra'); // will be gone after replace
    await replaceAll(file);
    expect(await db.players.count()).toBe(4);
    const r = (await db.rounds.toArray())[0];
    expect(summarizeRound(r).finalScore).toBe(34);
  });

  it('merge: newer updatedAt wins, markers included, preview counts first', async () => {
    const a = await addPlayer('Anna');
    const b = await addPlayer('Björn');
    const file = parseBackup(JSON.stringify(await buildBackup()));

    // On "this device": Anna edited later (should win), Björn untouched.
    await updatePlayer(a.id, { name: 'Anna lokal' });
    // In "the file": Björn deleted later, plus a new player and a new course.
    const later = new Date(Date.now() + 60_000).toISOString();
    file.players = file.players.map((p) => (p.id === b.id ? { ...p, deleted: true, updatedAt: later } : p));
    file.players.push({ id: 'new-1', name: 'Cilla', lastSlagByCourse: {}, createdAt: later, updatedAt: later, deleted: false });
    const c = await addCourse('Test', kungsbackaHoles());
    file.courses.push({ ...c, id: 'course-2', name: 'Annan bana' });

    const preview = await previewMerge(file);
    expect(preview.players).toEqual({ new: 1, updated: 0, unchanged: 1, deleted: 1 });
    expect(preview.courses.new).toBe(1);
    // Preview writes nothing.
    expect(await db.players.count()).toBe(2);

    await applyMerge(file);
    expect((await db.players.get(a.id))?.name).toBe('Anna lokal');
    expect((await db.players.get(b.id))?.deleted).toBe(true);
    expect((await db.players.get('new-1'))?.name).toBe('Cilla');
    expect(await db.courses.get('course-2')).toBeTruthy();
  });
});
