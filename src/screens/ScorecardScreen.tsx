// Scorekort (SPEC.md §7.5): during and after the round.

import { confirmDialog } from '../components/Dialog.tsx';
import { ScoreTable } from '../components/ScoreTable.tsx';
import { PageHeader, Sheet } from '../components/ui.tsx';
import { scoreText, summarizeRound } from '../game/round.ts';
import { useRound } from '../db/hooks.ts';
import { deleteRound, finishRound } from '../db/repo.ts';
import { formatDate, resultText } from '../lib/format.ts';
import { navigate, paths } from '../lib/router.ts';
import { NotFound } from './NotFound.tsx';

export function ScorecardScreen({ roundId }: { roundId: string }) {
  const round = useRound(roundId);
  if (round === undefined) return <div className="screen" />;
  if (round === null) return <NotFound />;

  const summary = summarizeRound(round);
  const active = round.status === 'active';
  const score = summary.finalScore;
  const status = active ? `Ställning: ${scoreText(score)}` : resultText(round).text;

  const onAbandon = async () => {
    const ok = await confirmDialog({
      title: 'Överge rundan?',
      message: 'Rundan tas bort och räknas inte. Det går inte att ångra här (men en tidigare säkerhetskopia har den kvar).',
      confirmLabel: 'Överge',
      destructive: true,
    });
    if (!ok) return;
    await deleteRound(round.id);
    navigate(paths.home, { replace: true });
  };

  const onFinish = async () => {
    const ok = await confirmDialog({
      title: 'Avsluta rundan?',
      message: 'Resultatet räknas ut och rundan sparas i historiken. Du kan fortfarande ändra hål från scorekortet efteråt.',
      confirmLabel: 'Avsluta',
    });
    if (!ok) return;
    await finishRound(round.id);
    navigate(paths.summary(round.id));
  };

  return (
    <div className="screen">
      <PageHeader
        title="Scorekort"
        left={active ? { label: `Hål ${round.currentHole}`, to: paths.hole(round.id, round.currentHole), back: true } : { label: 'Resultat', to: paths.summary(round.id), back: true }}
        sub={
          <>
            {round.course.name} · {formatDate(round.date)} ·{' '}
            <b style={{ fontWeight: 700 }}>{status}</b>
          </>
        }
      />
      <Sheet>
        <ScoreTable round={round} summary={summary} currentHole={active ? round.currentHole : undefined} onHole={(h) => navigate(paths.hole(round.id, h))} />
        {active && (
          <div className="sec pad btns">
            {summary.canFinish ? (
              <button type="button" className="btn primary" onClick={onFinish}>
                Avsluta runda
              </button>
            ) : (
              <div className="foot" style={{ margin: '0 1rem' }}>
                ”Avsluta runda” kommer fram när alla 18 hål är klara.
              </div>
            )}
            <button type="button" className="btn danger" onClick={onAbandon}>
              Överge runda
            </button>
          </div>
        )}
      </Sheet>
    </div>
  );
}
