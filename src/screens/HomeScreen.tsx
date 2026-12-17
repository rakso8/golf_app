// Hem (SPEC.md §7.2).

import { BackupBanner, Hero, Pill, Sheet, TeamDot } from '../components/ui.tsx';
import { Backup, Book, ChevR, Clock, MapIcon, People, Plus } from '../components/Icons.tsx';
import { doublingMultiplier, scoreAfterHole, scoreText } from '../game/round.ts';
import type { Round } from '../game/types.ts';
import { useActiveRounds, useFinishedRounds } from '../db/hooks.ts';
import { todayYmd } from '../db/util.ts';
import { formatDate, resultText, scoreTeam } from '../lib/format.ts';
import { navigate, paths } from '../lib/router.ts';

function ContinueCard({ round }: { round: Round }) {
  const h = round.currentHole;
  // Latest score: every completed hole counts (incomplete holes count 0),
  // so a hole you've just finished shows up straight away. Multiplier is
  // the one in force on the hole you're on.
  const score = scoreAfterHole(round, 18);
  const mult = doublingMultiplier(round, h);
  return (
    <div className="cont">
      <div className="lbl">Pågående runda</div>
      <div className="ttl">
        {round.course.name} · Hål {h}
      </div>
      <div className="row">
        <span className="hchip">
          <TeamDot team={scoreTeam(score)} />
          {scoreText(score)}
        </span>
        <span className="hchip">×{mult}</span>
      </div>
      <button type="button" className="btn" onClick={() => navigate(paths.hole(round.id, h))}>
        Fortsätt runda
      </button>
    </div>
  );
}

const MENU = [
  { label: 'Spelare', icon: <People />, to: paths.players },
  { label: 'Banor', icon: <MapIcon />, to: paths.courses },
  { label: 'Historik', icon: <Clock />, to: paths.history },
  { label: 'Regler', icon: <Book />, to: paths.rules },
  { label: 'Säkerhetskopia', icon: <Backup />, to: paths.backup },
];

export function HomeScreen() {
  const active = useActiveRounds();
  const finished = useFinishedRounds();
  const recent = finished?.slice(0, 3) ?? [];

  return (
    <div className="screen">
      <Hero className="home-hero">
        <div className="k">{formatDate(todayYmd())}</div>
        <h1>Umbriago</h1>
        {active?.map((r) => <ContinueCard key={r.id} round={r} />)}
      </Hero>
      <Sheet>
        <div className="pad">
          <button type="button" className="btn secondary" onClick={() => navigate(paths.newRound)}>
            <Plus /> Ny runda
          </button>
        </div>
        <BackupBanner />
        {recent.length > 0 && (
          <div className="sec">
            <div className="sec-label">Senaste rundor</div>
            <div className="list">
              {recent.map((r) => {
                const res = resultText(r);
                return (
                  <button key={r.id} type="button" className="li" onClick={() => navigate(paths.summary(r.id))}>
                    <div className="grow">
                      <div className="t">{r.course.name}</div>
                      <div className="s">{formatDate(r.date)}</div>
                    </div>
                    <Pill team={res.team}>{res.text}</Pill>
                    <span className="chev">
                      <ChevR />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <div className="sec">
          <div className="tiles">
            {MENU.map((m) => (
              <button key={m.label} type="button" className="tile" onClick={() => navigate(m.to)}>
                <span className="ico">{m.icon}</span>
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </Sheet>
    </div>
  );
}
