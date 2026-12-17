// First-run seed data (SPEC.md §6): the course Kungsbacka GK.

import type { Course, CourseHole } from '../game/types.ts';
import { newId, nowIso } from './util.ts';

export const KUNGSBACKA_NAME = 'Kungsbacka GK';

const PAR = [3, 4, 5, 4, 4, 5, 3, 4, 4, 4, 4, 5, 3, 4, 4, 5, 4, 3] as const;
const INDEX = [15, 7, 11, 17, 1, 9, 13, 3, 5, 6, 2, 12, 16, 10, 18, 4, 8, 14];

export function kungsbackaHoles(): CourseHole[] {
  return PAR.map((par, i) => ({ par, index: INDEX[i] }));
}

export function seedCourses(): Course[] {
  const t = nowIso();
  return [
    {
      id: newId(),
      name: KUNGSBACKA_NAME,
      holes: kungsbackaHoles(),
      createdAt: t,
      updatedAt: t,
      deleted: false,
    },
  ];
}
