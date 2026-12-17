// Banor → ändra / ny bana (SPEC.md §7.9): name + 18 rows of par / index.

import { useEffect, useState } from 'react';
import { confirmDialog } from '../components/Dialog.tsx';
import { PageHeader, Sheet, useWide } from '../components/ui.tsx';
import type { CourseHole } from '../game/types.ts';
import { useCourse } from '../db/hooks.ts';
import { addCourse, deleteCourse, updateCourse, validateCourse } from '../db/repo.ts';
import { navigate, paths } from '../lib/router.ts';
import { NotFound } from './NotFound.tsx';

type Row = { par: 3 | 4 | 5; index: string };

const blankRows = (): Row[] => Array.from({ length: 18 }, () => ({ par: 4, index: '' }));

export function CourseEditScreen({ courseId }: { courseId: string }) {
  const isNew = courseId === 'ny';
  const course = useCourse(isNew ? undefined : courseId);
  const wide = useWide();
  const [name, setName] = useState('');
  const [rows, setRows] = useState<Row[]>(blankRows);
  const [loaded, setLoaded] = useState(isNew);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    if (!isNew && course && !loaded) {
      setName(course.name);
      setRows(course.holes.map((h) => ({ par: h.par, index: String(h.index) })));
      setLoaded(true);
    }
  }, [course, isNew, loaded]);

  if (!isNew && course === undefined) return <div className="screen" />;
  if (!isNew && (course === null || course?.deleted)) return <NotFound what="Banan" />;

  const setRow = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const save = async () => {
    const holes = rows.map((r) => ({ par: r.par, index: r.index.trim() === '' ? null : Number(r.index) }));
    const errs = validateCourse(name, holes);
    setErrors(errs);
    if (errs.length) return;
    const clean = holes as CourseHole[];
    if (isNew) await addCourse(name, clean);
    else await updateCourse(courseId, name, clean);
    navigate(paths.courses, { replace: true });
  };

  const remove = async () => {
    const ok = await confirmDialog({
      title: `Ta bort ${name || 'banan'}?`,
      message: 'Banan försvinner från listan. Gamla rundor behåller sin egen kopia.',
      confirmLabel: 'Ta bort',
      destructive: true,
    });
    if (!ok) return;
    await deleteCourse(courseId);
    navigate(paths.courses, { replace: true });
  };

  const parSum = rows.reduce((s, r) => s + r.par, 0);

  const holeRow = (i: number) => (
    <div key={i} className="li">
      <div className="grow t" style={{ fontWeight: 600 }}>
        Hål {i + 1}
      </div>
      <div className="parseg" role="radiogroup" aria-label={`Par hål ${i + 1}`}>
        {([3, 4, 5] as const).map((p) => (
          <button key={p} type="button" role="radio" aria-checked={rows[i].par === p} className={rows[i].par === p ? 'on' : ''} onClick={() => setRow(i, { par: p })}>
            {p}
          </button>
        ))}
      </div>
      <span className="s" style={{ marginLeft: 6 }}>
        Index
      </span>
      <input className="field" inputMode="numeric" value={rows[i].index} onChange={(e) => setRow(i, { index: e.target.value.replace(/[^0-9]/g, '') })} aria-label={`Index hål ${i + 1}`} style={{ width: '3.5rem' }} />
    </div>
  );

  return (
    <div className="screen has-bar">
      <PageHeader title={isNew ? 'Ny bana' : 'Ändra bana'} left={{ label: 'Banor', to: paths.courses, back: true }} right={{ label: 'Spara', onClick: () => void save() }} />
      <Sheet>
        <div className="pad">
          <label className="label" htmlFor="cname">
            Namn
          </label>
          <input id="cname" className="text-in" value={name} onChange={(e) => setName(e.target.value)} placeholder="t.ex. Kungsbacka GK" style={{ background: 'var(--surface)' }} />
        </div>
        <div className="sec">
          <div className="sec-label">
            Hål · par {parSum}
          </div>
          {wide ? (
            <div className="grid2">
              <div className="list">{rows.slice(0, 9).map((_, i) => holeRow(i))}</div>
              <div className="list">{rows.slice(9).map((_, i) => holeRow(i + 9))}</div>
            </div>
          ) : (
            <div className="list">{rows.map((_, i) => holeRow(i))}</div>
          )}
          <div className="foot">Index 1 är banans svåraste hål och 18 det lättaste. Varje nummer 1–18 ska användas exakt en gång. Står på scorekortet.</div>
        </div>
        {errors.length > 0 && (
          <ul className="err" role="alert">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
        {!isNew && (
          <div className="sec pad">
            <button type="button" className="btn danger" onClick={remove}>
              Ta bort bana
            </button>
          </div>
        )}
      </Sheet>
      <div className="toolbar phone-only">
        <button type="button" className="btn primary" onClick={() => void save()}>
          Spara bana
        </button>
      </div>
    </div>
  );
}
