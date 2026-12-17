// Hål N — the main screen during a round (SPEC.md §7.4, §11.4).

import { useEffect, useRef, useState } from 'react';
import { confirmDialog } from '../components/Dialog.tsx';
import { ChevL, Flag, FlagBig } from '../components/Icons.tsx';
import { ScoreTable } from '../components/ScoreTable.tsx';
import { Dots, Hero, NavRow, Sheet, TeamDot, TeamPill, useWide } from '../components/ui.tsx';
import type { HoleScore } from '../game/hole.ts';
import { CONTEST_KEYS } from '../game/hole.ts';
import { doublingMultiplier, scoreText, summarizeRound, teamAllowedToDouble, type HoleSummary } from '../game/round.ts';
import { closestQualifyingStrokes } from '../game/strokes.ts';
import { TEAM_LABEL, type Closest, type Round, type Team } from '../game/types.ts';
import { useRound } from '../db/hooks.ts';
import { callDouble, changeStrokes, finishRound, setCurrentHole, toggleClosest, undoDouble, type StrokeOp } from '../db/repo.ts';
import { punkter, scoreTeam, teamClass } from '../lib/format.ts';
import { haptic } from '../lib/platform.ts';
import { navigate, paths } from '../lib/router.ts';
import { NotFound } from './NotFound.tsx';

// ---------------------------------------------------------------- undo window for a double
// A double can be undone only while still on that hole (SPEC.md §4.5). We remember
// "called here, this visit" across a reload (the phone may close the app), and
// forget it as soon as you go to another hole.
const UNDO_KEY = 'umbriago.undoDouble';
type UndoMark = { roundId: string; hole: number } | null;
const readUndo = (): UndoMark => {
  try {
    return JSON.parse(localStorage.getItem(UNDO_KEY) ?? 'null');
  } catch {
    return null;
  }
};
const writeUndo = (m: UndoMark) => {
  if (m) localStorage.setItem(UNDO_KEY, JSON.stringify(m));
  else localStorage.removeItem(UNDO_KEY);
};

// ---------------------------------------------------------------- pieces

const CONTEST_NAME: Record<(typeof CONTEST_KEYS)[number], string> = {
  bestIndividual: 'Bästa individuella poäng',
  bestTeam: 'Bästa lagpoäng',
  closest: 'Närmast hål',
  birdie: 'Birdie',
};

function contestDetail(key: (typeof CONTEST_KEYS)[number], round: Round, hs: HoleScore, closest: Closest): string {
  const names = (idx: number[]) => idx.map((i) => round.players[i].name).join(' & ');
  if (key === 'bestIndividual') {
    const pts = hs.players.map((p) => p.points ?? 0);
    const top = Math.max(...pts);
    const holders = pts.map((p, i) => (p === top ? i : -1)).filter((i) => i >= 0);
    return hs.contests.bestIndividual ? `${names(holders)} · ${top} p` : `Delad · ${top} p`;
  }
  if (key === 'bestTeam') return `${hs.teamPoints.bla}–${hs.teamPoints.orange}`;
  if (key === 'closest') return closest === 'ingen' || closest === null ? 'Ingen' : round.players[closest].name;
  const birdies = hs.players.map((p, i) => (p.birdie ? i : -1)).filter((i) => i >= 0);
  if (!birdies.length) return 'Ingen';
  return hs.contests.birdie ? names(birdies) : 'Tar ut varandra';
}

function PlayerRow({ round, hole, k, hs, onOp }: { round: Round; hole: number; k: number; hs: HoleSummary; onOp: (k: number, op: StrokeOp) => void }) {
  const p = round.players[k];
  const s = round.holes[hole - 1].strokes[k];
  const r = hs.players[k];
  const par = round.course.holes[hole - 1].par;
  return (
    <div className="prow">
      <div className="pn">
        <div className="nm">
          {p.name}
          <Dots n={r.received} />
        </div>
        <div className="meta">
          {r.received > 0 && <span>+{r.received} slag</span>}
          {r.received < 0 && <span>−{-r.received} slag</span>}
          {r.birdie && <span className="bird">Birdie</span>}
        </div>
      </div>
      <div className="pts">
        <b>{r.points ?? '–'}</b>
        <span>poäng</span>
      </div>
      {s === null ? (
        <div className="step empty">
          <button type="button" className="parbtn" onClick={() => onOp(k, 'par')} aria-label={`${p.name}: sätt par ${par}`}>
            Par {par}
          </button>
        </div>
      ) : (
        <div className="step">
          <button type="button" onClick={() => onOp(k, 'dec')} aria-label={`${p.name}: ett slag färre`}>
            −
          </button>
          <div className={'val' + (s === 'struken' ? ' struk' : r.birdie ? ' birdie' : '')} aria-live="polite">
            {s === 'struken' ? 'Struken' : <span>{s}</span>}
          </div>
          <button type="button" onClick={() => onOp(k, 'inc')} aria-label={`${p.name}: ett slag till`}>
            +
          </button>
        </div>
      )}
      <button type="button" className={'strk' + (s === 'struken' ? ' on' : '')} onClick={() => onOp(k, 'struken')} aria-pressed={s === 'struken'} aria-label={`${p.name}: stryk`}>
        <span>Stryk</span>
      </button>
    </div>
  );
}

function HoleBody({ round, hole, undoable, setUndoable }: { round: Round; hole: number; undoable: boolean; setUndoable: (v: boolean) => void }) {
  const wide = useWide();
  const summary = summarizeRound(round);
  const hs = summary.holes[hole - 1];
  const entry = round.holes[hole - 1];
  const ch = round.course.holes[hole - 1];
  const id = round.id;
  const active = round.status === 'active';

  // Haptic tick when the hole becomes complete.
  const wasComplete = useRef(hs.complete);
  useEffect(() => {
    if (hs.complete && !wasComplete.current) haptic();
    wasComplete.current = hs.complete;
  }, [hs.complete]);

  const before = hs.scoreBefore;
  const leader = scoreTeam(before);
  const tee = hs.teeOrder === 'valfri' ? 'Valfri ordning' : `${TEAM_LABEL[hs.teeOrder]} slår ut först`;

  const teamTotal = (t: Team) => {
    const ks = round.players.map((p, i) => (p.team === t ? i : -1)).filter((i) => i >= 0);
    return ks.every((i) => hs.players[i].points !== null) ? `${ks.reduce((s, i) => s + (hs.players[i].points ?? 0), 0)} p` : '';
  };

  const onOp = (k: number, op: StrokeOp) => void changeStrokes(id, hole, k, op);

  // Doubling
  const allowed = teamAllowedToDouble(round, hole);
  const multBefore = doublingMultiplier(round, hole - 1);
  const onDouble = async (team: Team) => {
    await callDouble(id, hole, team);
    writeUndo({ roundId: id, hole });
    setUndoable(true);
    haptic();
  };
  const onUndo = async () => {
    await undoDouble(id, hole);
    writeUndo(null);
    setUndoable(false);
  };

  const onFinish = async () => {
    const ok = await confirmDialog({
      title: 'Avsluta rundan?',
      message: 'Resultatet räknas ut och rundan sparas i historiken. Du kan fortfarande ändra hål från scorekortet efteråt.',
      confirmLabel: 'Avsluta',
    });
    if (!ok) return;
    await finishRound(id);
    navigate(paths.summary(id));
  };

  const incomplete = summary.holes.filter((h) => !h.complete).map((h) => h.hole);
  const need = closestQualifyingStrokes(ch.par);

  return (
    <>
      <Hero flag={false}>
        <NavRow
          left={active ? { label: 'Hem', to: paths.home, back: true } : { label: 'Scorekort', to: paths.scorecard(id), back: true }}
          title={round.course.name}
          dimTitle
          right={!wide && active ? { label: 'Scorekort', to: paths.scorecard(id) } : undefined}
        />
        <div className="k" style={{ marginTop: 6 }}>
          Hål
        </div>
        <div className="hn-row">
          <div className="hn">{hole}</div>
          <div className="hn-flag">
            <FlagBig />
          </div>
          <div className="hmeta">
            <div className="v">Par {ch.par}</div>
            <div className="s">Index {ch.index}</div>
          </div>
        </div>
        <div className="hchips">
          <span className="hchip">
            <TeamDot team={leader} />
            {scoreText(before)}
          </span>
          <span className="hchip">×{hs.multiplier}</span>
          <span className="hchip">
            <Flag size={15} /> {tee}
          </span>
        </div>
      </Hero>
      <Sheet>
        <div>
          {(['bla', 'orange'] as Team[]).map((t) => (
            <div key={t} className={`team ${teamClass(t)}`}>
              <div className="team-h">
                <span className="sw" />
                {TEAM_LABEL[t]}
                <span className="tot">{teamTotal(t)}</span>
              </div>
              <div className="prows">
                {round.players.map((p, k) => (p.team === t ? <PlayerRow key={k} round={round} hole={hole} k={k} hs={hs} onOp={onOp} /> : null))}
              </div>
            </div>
          ))}
        </div>

        <div className="sec">
          <div className="sec-label">Närmast hål</div>
          <div className="pad">
            <div className="seg" role="radiogroup" aria-label="Närmast hål">
              {round.players.map((p, k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={entry.closest === k}
                  className={`${teamClass(p.team)} ${entry.closest === k ? 'on' : ''}`}
                  onClick={() => void toggleClosest(id, hole, k as 0 | 1 | 2 | 3)}
                >
                  <span className="sw" />
                  {p.name}
                </button>
              ))}
              <button type="button" role="radio" aria-checked={entry.closest === 'ingen'} className={entry.closest === 'ingen' ? 'on' : ''} onClick={() => void toggleClosest(id, hole, 'ingen')}>
                Ingen
              </button>
            </div>
            <div className="hint">
              Bara bollar som nått green på {need} slag (par {ch.par}).
            </div>
          </div>
        </div>

        {entry.doubleCalledBy ? (
          <div className="sec">
            <div className="dbl done">
              <span className="x">×{hs.multiplier}</span>
              <div className="grow">
                {TEAM_LABEL[entry.doubleCalledBy]} har dubblat
                <div className="s">
                  Gäller från hål {hole} och resten av rundan
                  {hs.doubleWarnings.length > 0 && (
                    <span style={{ color: 'var(--warn)', display: 'block' }}>
                      ⚠ Följer inte regeln efter en ändring
                      {hs.doubleWarnings.includes('not-behind') ? ' (laget låg inte under)' : ' (redan dubblat i den här halvan)'}, men räknas ändå.
                    </span>
                  )}
                </div>
              </div>
              {undoable && (
                <button type="button" onClick={onUndo}>
                  Ångra
                </button>
              )}
            </div>
          </div>
        ) : (
          allowed && (
            <div className="sec">
              <button type="button" className="dbl offer" onClick={() => onDouble(allowed)}>
                {TEAM_LABEL[allowed]} dubblar&nbsp;
                <small>
                  ×{multBefore} → ×{multBefore * 2}
                </small>
              </button>
            </div>
          )
        )}

        <div className="sec">
          {!hs.complete ? (
            <div className="res pending">Resultatet visas när alla fyra har slag och Närmast hål är valt.</div>
          ) : (
            <div className="res" key={`res-${hole}`}>
              <div className="res-h">
                <span className="ttl">Resultat hål {hole}</span>
                {hs.sweep && <span className="sweep">Alla fyra · dubbelt</span>}
              </div>
              {CONTEST_KEYS.map((c) => (
                <div key={c} className="crow">
                  <div className="cn">
                    {CONTEST_NAME[c]}
                    <div className="cd">{contestDetail(c, round, hs, entry.closest)}</div>
                  </div>
                  <TeamPill team={hs.contests[c]} />
                </div>
              ))}
              <div className="res-f">
                <div>
                  <div className="lbl">Hålets värde</div>
                  <div className={`val ${teamClass(scoreTeam(hs.value))}-c`}>
                    {hs.value === 0 ? '0' : `${TEAM_LABEL[scoreTeam(hs.value)!]} +${Math.abs(hs.value)}`}
                  </div>
                  <div className="math">
                    {hs.difference === 0 ? 'Lika många vinster' : `${punkter(Math.abs(hs.difference))} × ${hs.multiplier}${hs.sweep ? ' × 2' : ''}`}
                  </div>
                </div>
                <div className="r">
                  <div className="lbl">Ny ställning</div>
                  <div className={`val ${teamClass(scoreTeam(hs.scoreAfter))}-c`}>{scoreText(hs.scoreAfter)}</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {active && summary.canFinish && (
          <div className="sec pad">
            <button type="button" className="btn primary" onClick={onFinish}>
              Avsluta runda
            </button>
          </div>
        )}
        {active && hole === 18 && !summary.canFinish && (
          <div className="foot" style={{ marginTop: 16 }}>
            ”Avsluta runda” kommer fram när alla 18 hål är klara. Inte klara än: hål {incomplete.join(', ')}.
          </div>
        )}
      </Sheet>
    </>
  );
}

function HoleNav({ round, hole, inline }: { round: Round; hole: number; inline?: boolean }) {
  return (
    <div className={'holenav' + (inline ? ' inline' : '')}>
      {hole > 1 ? (
        <button type="button" onClick={() => navigate(paths.hole(round.id, hole - 1), { replace: true })}>
          <ChevL /> Hål {hole - 1}
        </button>
      ) : (
        <span style={{ minWidth: '5.5rem' }} />
      )}
      <span className="mid">{hole} av 18</span>
      {hole < 18 ? (
        <button type="button" onClick={() => navigate(paths.hole(round.id, hole + 1), { replace: true })}>
          Hål {hole + 1} <ChevL flip />
        </button>
      ) : (
        <button type="button" onClick={() => navigate(paths.scorecard(round.id))}>
          Scorekort <ChevL flip />
        </button>
      )}
    </div>
  );
}

export function HoleScreen({ roundId, hole }: { roundId: string; hole: number }) {
  const round = useRound(roundId);
  const wide = useWide();

  // Slide direction: next hole comes from the right, previous from the left.
  // (Adjusting state while rendering, the React way to react to a prop change.)
  const [slide, setSlide] = useState({ hole, dir: '' });
  if (slide.hole !== hole) setSlide({ hole, dir: hole > slide.hole ? 'slide-next' : 'slide-prev' });
  const dir = slide.hole === hole ? slide.dir : hole > slide.hole ? 'slide-next' : 'slide-prev';

  // Undo window for a double (see readUndo above): forgotten when you change hole.
  const [undoMark, setUndoMark] = useState<UndoMark>(readUndo);
  const markHere = !!undoMark && undoMark.roundId === roundId && undoMark.hole === hole;
  if (undoMark && !markHere) setUndoMark(null);
  useEffect(() => {
    const m = readUndo();
    if (m && (m.roundId !== roundId || m.hole !== hole)) writeUndo(null);
  }, [roundId, hole]);
  const undoable = markHere;
  const setUndoable = (v: boolean) => setUndoMark(v ? { roundId, hole } : null);

  // Remember where to resume.
  useEffect(() => {
    if (round && round.status === 'active' && round.currentHole !== hole) void setCurrentHole(roundId, hole);
  }, [round, roundId, hole]);

  if (round === undefined) return <div className="screen" />;
  if (round === null) return <NotFound />;

  const body = (
    <div key={hole} className={dir}>
      <HoleBody round={round} hole={hole} undoable={undoable} setUndoable={setUndoable} />
    </div>
  );

  if (wide) {
    const summary = summarizeRound(round);
    return (
      <div className="screen split">
        <div className="split-wrap">
          <div className="col-hole">
            {body}
            <HoleNav round={round} hole={hole} inline />
          </div>
          <div className="col-card">
            <div className="wide-title">Scorekort</div>
            <div className="sc-sub">
              {round.course.name} · {scoreText(summary.finalScore)}
            </div>
            <ScoreTable round={round} summary={summary} currentHole={hole} onHole={(h) => navigate(paths.hole(round.id, h), { replace: true })} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="screen has-bar" style={{ animation: 'none' }}>
      {body}
      <div className="toolbar phone-only">
        <HoleNav round={round} hole={hole} />
      </div>
    </div>
  );
}
