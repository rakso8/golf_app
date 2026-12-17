// Slutresultat (SPEC.md §7.6), also how a finished round opens from Historik.

import { useEffect, useState } from 'react';
import { confirmDialog } from '../components/Dialog.tsx';
import { Backup, Card, ChevR } from '../components/Icons.tsx';
import { backupNow, Hero, NavRow, Sheet } from '../components/ui.tsx';
import { summarizeRound } from '../game/round.ts';
import { settle } from '../game/settlement.ts';
import { TEAM_LABEL } from '../game/types.ts';
import { useRound } from '../db/hooks.ts';
import { deleteRound } from '../db/repo.ts';
import { formatDate, punkter, teamClass } from '../lib/format.ts';
import { navigate, paths } from '../lib/router.ts';
import { NotFound } from './NotFound.tsx';

export function SummaryScreen({ roundId }: { roundId: string }) {
  const round = useRound(roundId);
  const [busy, setBusy] = useState(false);

  // An active round has no summary yet: go to its hole.
  useEffect(() => {
    if (round && round.status === 'active') navigate(paths.hole(round.id, round.currentHole), { replace: true });
  }, [round]);

  if (round === undefined || round?.status === 'active') return <div className="screen" />;
  if (round === null) return <NotFound />;

  const summary = summarizeRound(round);
  const st = settle(round.players, summary.finalScore, round.stakePerPunkt);
  const winners = st.winner ? round.players.filter((p) => p.team === st.winner) : [];
  const stake = round.stakePerPunkt ?? 0;

  const onDelete = async () => {
    const ok = await confirmDialog({
      title: 'Ta bort rundan?',
      message: 'Rundan försvinner från historiken på den här enheten.',
      confirmLabel: 'Ta bort',
      destructive: true,
    });
    if (!ok) return;
    await deleteRound(round.id);
    navigate(paths.history, { replace: true });
  };

  return (
    <div className="screen">
      <Hero className="sum-hero">
        <NavRow left={{ label: 'Historik', to: paths.history, back: true }} title="Slutresultat" />
        <div className="k" style={{ marginTop: 14 }}>
          {round.course.name} · {formatDate(round.date)}
        </div>
        {st.winner ? (
          <>
            <div className="sum-w">{TEAM_LABEL[st.winner]} vinner</div>
            <div className="sum-m">med {punkter(st.margin)}</div>
            <div className="sum-p">{winners.map((p) => p.name).join(' & ')}</div>
          </>
        ) : (
          <>
            <div className="sum-w">Lika</div>
            <div className="sum-m">Ingen vinner</div>
          </>
        )}
      </Hero>
      <Sheet>
        {st.payments.length > 0 && (
          <div className="sec" style={{ marginTop: 4 }}>
            <div className="sec-label">Uppgörelse · {stake} kr per punkt</div>
            <div className="list">
              {st.payments.map((p) => (
                <div key={p.fromIndex} className="li">
                  <div className="grow t">
                    <b className={`${teamClass(round.players[p.fromIndex].team)}-c`}>{p.from}</b>
                    <span className="arrow">→</span>
                    <b className={`${teamClass(round.players[p.toIndex].team)}-c`}>{p.to}</b>
                  </div>
                  <span className="amt">{p.amount} kr</span>
                </div>
              ))}
            </div>
            <div className="foot">
              {punkter(st.margin)} × {stake} kr = {st.margin * stake} kr. Varje spelare i förlorande laget betalar sin motspelare.
            </div>
          </div>
        )}
        <div className="sec" style={st.payments.length ? undefined : { marginTop: 4 }}>
          <div className="list">
            <button type="button" className="li icon" onClick={() => navigate(paths.scorecard(round.id))}>
              <span className="ico">
                <Card />
              </span>
              <div className="grow t">Visa scorekort</div>
              <span className="chev">
                <ChevR />
              </span>
            </button>
          </div>
        </div>
        <div className="sec pad btns">
          <button
            type="button"
            className="btn secondary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await backupNow();
              setBusy(false);
            }}
          >
            <Backup /> Säkerhetskopiera nu
          </button>
          <button type="button" className="btn primary" onClick={() => navigate(paths.home)}>
            Klar
          </button>
        </div>
        <div className="sec pad">
          <button type="button" className="btn danger" onClick={onDelete}>
            Ta bort runda
          </button>
        </div>
      </Sheet>
    </div>
  );
}
