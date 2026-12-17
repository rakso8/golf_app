// Banor (SPEC.md §7.9): list.

import { ChevR, Plus } from '../components/Icons.tsx';
import { TwoColList } from '../components/TwoColList.tsx';
import { EmptyState, PageHeader, Sheet } from '../components/ui.tsx';
import { useCourses } from '../db/hooks.ts';
import { parTotal } from '../lib/format.ts';
import { navigate, paths } from '../lib/router.ts';

export function CoursesScreen() {
  const courses = useCourses();
  return (
    <div className="screen">
      <PageHeader title="Banor" />
      <Sheet>
        <div className="pad">
          <button type="button" className="btn secondary" onClick={() => navigate(paths.course('ny'))}>
            <Plus /> Ny bana
          </button>
        </div>
        <div className="sec">
          {courses && courses.length === 0 && <EmptyState>Inga banor. Lägg till en för att kunna starta en runda.</EmptyState>}
          {courses && courses.length > 0 && (
            <TwoColList
              items={courses.map((c) => (
                <button key={c.id} type="button" className="li" onClick={() => navigate(paths.course(c.id))}>
                  <div className="grow">
                    <div className="t">{c.name}</div>
                    <div className="s">Par {parTotal(c.holes)} · 18 hål</div>
                  </div>
                  <span className="chev">
                    <ChevR />
                  </span>
                </button>
              ))}
            />
          )}
        </div>
        <div className="foot">Ändringar i en bana påverkar bara nya rundor. Varje runda sparar en egen kopia av banans par och index.</div>
      </Sheet>
    </div>
  );
}
