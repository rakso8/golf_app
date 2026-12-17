// The 18-hole scorecard table (SPEC.md §7.5, §11.4 "Scorekort").

import { CONTEST_KEYS } from '../game/hole.ts';
import type { HoleSummary, RoundSummary } from '../game/round.ts';
import type { Round } from '../game/types.ts';
import { teamClass } from '../lib/format.ts';

function shortName(name: string) {
  return name.length > 7 ? name.slice(0, 6) + '…' : name;
}

function hasAnyEntry(round: Round, h: number) {
  const e = round.holes[h - 1];
  return e.strokes.some((s) => s !== null) || e.closest !== null || e.doubleCalledBy !== null;
}

export function ScoreTable({
  round,
  summary,
  currentHole,
  onHole,
}: {
  round: Round;
  summary: RoundSummary;
  currentHole?: number;
  onHole?: (hole: number) => void;
}) {
  const row = (hs: HoleSummary) => {
    const h = hs.hole;
    const entry = round.holes[h - 1];
    const touched = hasAnyEntry(round, h);
    const warn = hs.doubleWarnings.length > 0;
    return (
      <tr
        key={h}
        className={'hole' + (currentHole === h ? ' cur' : '')}
        onClick={() => onHole?.(h)}
        aria-label={`Hål ${h}, öppna för att ändra`}
      >
        <td className="h">{h}</td>
        <td className="par">{round.course.holes[h - 1].par}</td>
        {entry.strokes.map((s, k) => (
          <td key={k} className="s">
            {s === null ? (
              <b style={{ color: 'var(--text3)' }}>·</b>
            ) : s === 'struken' ? (
              <>
                <b className="st">S</b>
                <sub>0</sub>
              </>
            ) : (
              <>
                <b className={hs.players[k].birdie ? 'bd' : ''}>{s}</b>
                <sub>{hs.players[k].points}</sub>
              </>
            )}
          </td>
        ))}
        <td className="w">
          <span className="wd">
            {CONTEST_KEYS.map((c) => (
              <i key={c} className={hs.complete ? teamClass(hs.contests[c]).replace('n', '') : ''} />
            ))}
          </span>
        </td>
        <td className={'m' + (hs.doubleCalledBy ? ' called' : '')}>
          {hs.multiplier > 1 ? `×${hs.multiplier}` : ''}
          {warn && (
            <span className="warn" title="Dubblingen följer inte regeln efter en ändring">
              {' '}⚠
            </span>
          )}
        </td>
        <td className={`r ${teamClass(hs.scoreAfter > 0 ? 'bla' : hs.scoreAfter < 0 ? 'orange' : null)}-c`}>
          {!hs.complete ? (
            touched ? <span className="ej">ej klar</span> : ''
          ) : hs.scoreAfter === 0 ? (
            <span className="lika">Lika</span>
          ) : (
            Math.abs(hs.scoreAfter)
          )}
        </td>
      </tr>
    );
  };

  const sum = (label: string, from: number, to: number) => {
    const hs = summary.holes.slice(from, to);
    return (
      <tr className="sum">
        <td className="h">{label}</td>
        <td className="par">{round.course.holes.slice(from, to).reduce((s, x) => s + x.par, 0)}</td>
        {[0, 1, 2, 3].map((k) => {
          const strokes = hs.reduce((s, x) => {
            const v = round.holes[x.hole - 1].strokes[k];
            return s + (typeof v === 'number' ? v : 0);
          }, 0);
          const pts = hs.reduce((s, x) => s + (x.players[k].points ?? 0), 0);
          return (
            <td key={k} className="s">
              <b>{strokes || '–'}</b>
              <sub>{pts}</sub>
            </td>
          );
        })}
        <td />
        <td />
        <td />
      </tr>
    );
  };

  return (
    <>
      <div className="sc-wrap">
        <table className="sc">
          <thead>
            <tr>
              <th>Hål</th>
              <th>Par</th>
              {round.players.map((p, i) => (
                <th key={i} className={`pl ${teamClass(p.team)}`} title={p.name}>
                  {shortName(p.name)}
                </th>
              ))}
              <th>Vinst</th>
              <th>×</th>
              <th>Ställn.</th>
            </tr>
          </thead>
          <tbody>
            {summary.holes.slice(0, 9).map(row)}
            {sum('UT', 0, 9)}
            {summary.holes.slice(9).map(row)}
            {sum('IN', 9, 18)}
            {sum('TOT', 0, 18)}
          </tbody>
        </table>
      </div>
      <div className="legend">
        <span>
          <span className="wd">
            <i className="b" />
          </span>{' '}
          Blå vann
        </span>
        <span>
          <span className="wd">
            <i className="o" />
          </span>{' '}
          Orange vann
        </span>
        <span>
          <span className="wd">
            <i />
          </span>{' '}
          Ingen
        </span>
        <span>Prickar: individuell · lag · närmast · birdie</span>
        <span>Ring = birdie · liten siffra = poäng · S = struken</span>
        <span>
          <b className="o-c">×</b> = dubblat här
        </span>
        <span>
          <span style={{ color: 'var(--warn)' }}>⚠</span> dubblingen följer inte regeln efter ändring
        </span>
        <span>Ställning: blå siffra = Blå leder, orange = Orange leder</span>
        {onHole && <span>Tryck på ett hål för att ändra det.</span>}
      </div>
    </>
  );
}
