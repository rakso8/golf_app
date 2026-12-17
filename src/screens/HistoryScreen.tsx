// Historik (SPEC.md §7.7).

import { ChevR } from '../components/Icons.tsx';
import { TwoColList } from '../components/TwoColList.tsx';
import { EmptyState, PageHeader, Pill, Sheet } from '../components/ui.tsx';
import { useFinishedRounds } from '../db/hooks.ts';
import { formatDate, resultText } from '../lib/format.ts';
import { navigate, paths } from '../lib/router.ts';

export function HistoryScreen() {
  const rounds = useFinishedRounds();
  return (
    <div className="screen">
      <PageHeader title="Historik" sub={rounds ? `${rounds.length} ${rounds.length === 1 ? 'avslutad runda' : 'avslutade rundor'}` : undefined} />
      <Sheet>
        {rounds && rounds.length === 0 && <EmptyState>Inga avslutade rundor än. När du avslutar en runda hamnar den här.</EmptyState>}
        {rounds && rounds.length > 0 && (
          <TwoColList
            items={rounds.map((r) => {
              const res = resultText(r);
              return (
                <button key={r.id} type="button" className="li" onClick={() => navigate(paths.summary(r.id))}>
                  <div className="grow">
                    <div className="t">{r.course.name}</div>
                    <div className="s">
                      {formatDate(r.date)} · {r.players.map((p) => p.name).join(', ')}
                    </div>
                  </div>
                  <Pill team={res.team}>{res.text}</Pill>
                  <span className="chev">
                    <ChevR />
                  </span>
                </button>
              );
            })}
          />
        )}
      </Sheet>
    </div>
  );
}
