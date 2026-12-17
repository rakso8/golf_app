// Ny runda (SPEC.md §7.3).

import { useEffect, useMemo, useState } from 'react';
import { BottomSheet } from '../components/BottomSheet.tsx';
import { confirmDialog } from '../components/Dialog.tsx';
import { Cal, ChevR, Coins, MapIcon, Plus } from '../components/Icons.tsx';
import { PageHeader, Sheet, useWide } from '../components/ui.tsx';
import type { Course, Player, RoundPlayer, Team } from '../game/types.ts';
import { TEAM_LABEL } from '../game/types.ts';
import { useActiveRounds, useCourses, useFinishedRounds, usePlayers } from '../db/hooks.ts';
import { addPlayer, createRound, deleteRound } from '../db/repo.ts';
import { todayYmd } from '../db/util.ts';
import { formatDate, parseNum, parTotal } from '../lib/format.ts';
import { navigate, paths } from '../lib/router.ts';

// Slot order = Round.players order: Blå 1, Blå 2, Orange 1, Orange 2.
const SLOTS: { team: Team; pair: 1 | 2 }[] = [
  { team: 'bla', pair: 1 },
  { team: 'bla', pair: 2 },
  { team: 'orange', pair: 1 },
  { team: 'orange', pair: 2 },
];

function PlayerPicker({ players, taken, current, onPick, onClear, onClose }: { players: Player[]; taken: Set<string>; current: string | null; onPick: (p: Player) => void; onClear: () => void; onClose: () => void }) {
  const [name, setName] = useState('');
  const free = players.filter((p) => !taken.has(p.id) || p.id === current);
  const add = async () => {
    const n = name.trim();
    if (!n) return;
    const existing = players.find((p) => p.name.toLowerCase() === n.toLowerCase());
    onPick(existing ?? (await addPlayer(n)));
  };
  return (
    <BottomSheet title="Välj spelare" onClose={onClose}>
      <div className="pad" style={{ marginTop: 8 }}>
        <form
          className="form-row"
          onSubmit={(e) => {
            e.preventDefault();
            void add();
          }}
        >
          <input className="text-in" placeholder="Ny spelare: namn" value={name} onChange={(e) => setName(e.target.value)} autoCapitalize="words" enterKeyHint="done" />
          <button type="submit" className="btn primary small" disabled={!name.trim()}>
            Lägg till
          </button>
        </form>
      </div>
      {free.length > 0 && (
        <div className="sec">
          <div className="sec-label">Sparade spelare</div>
          <div className="list">
            {free.map((p) => (
              <button key={p.id} type="button" className="li" onClick={() => onPick(p)}>
                <div className="grow t">{p.name}</div>
                {p.id === current && <span className="pill n">Vald</span>}
                {p.hcp !== undefined && <span className="v">HCP {String(p.hcp).replace('.', ',')}</span>}
              </button>
            ))}
          </div>
        </div>
      )}
      {current && (
        <div className="sec pad">
          <button type="button" className="btn danger" onClick={onClear}>
            Ta bort från platsen
          </button>
        </div>
      )}
    </BottomSheet>
  );
}

function CoursePicker({ courses, current, onPick, onClose }: { courses: Course[]; current: string | null; onPick: (c: Course) => void; onClose: () => void }) {
  return (
    <BottomSheet title="Välj bana" onClose={onClose}>
      <div className="list" style={{ marginTop: 8 }}>
        {courses.map((c) => (
          <button key={c.id} type="button" className="li" onClick={() => onPick(c)}>
            <div className="grow">
              <div className="t">{c.name}</div>
              <div className="s">Par {parTotal(c.holes)} · 18 hål</div>
            </div>
            {c.id === current && <span className="pill n">Vald</span>}
          </button>
        ))}
      </div>
      <div className="foot">Nya banor lägger du till under Banor.</div>
    </BottomSheet>
  );
}

export function NewRoundScreen() {
  const wide = useWide();
  const players = usePlayers();
  const courses = useCourses();
  const finished = useFinishedRounds();
  const active = useActiveRounds();

  const [courseId, setCourseId] = useState<string | null>(null);
  const [date, setDate] = useState(todayYmd());
  const [slots, setSlots] = useState<(string | null)[]>([null, null, null, null]);
  const [slag, setSlag] = useState<string[]>(['', '', '', '']);
  const [stake, setStake] = useState('');
  const [picking, setPicking] = useState<number | null>(null);
  const [pickingCourse, setPickingCourse] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  // Default course: the one from the latest round, else the first one.
  useEffect(() => {
    if (courseId || !courses?.length || finished === undefined) return;
    const last = finished[0]?.course.courseId;
    setCourseId(courses.find((c) => c.id === last)?.id ?? courses[0].id);
  }, [courses, finished, courseId]);

  const course = courses?.find((c) => c.id === courseId) ?? null;
  const byId = useMemo(() => new Map((players ?? []).map((p) => [p.id, p])), [players]);
  const taken = new Set(slots.filter((s): s is string => !!s));

  const suggestedSlag = (p: Player | undefined, cId: string | null) => {
    const v = p && cId ? p.lastSlagByCourse[cId] : undefined;
    return v === undefined ? '' : String(v);
  };

  const pick = (k: number, p: Player) => {
    setSlots((s) => s.map((x, i) => (i === k ? p.id : x)));
    setSlag((s) => s.map((x, i) => (i === k ? suggestedSlag(p, courseId) : x)));
    setPicking(null);
    setErrors([]);
  };
  const clear = (k: number) => {
    setSlots((s) => s.map((x, i) => (i === k ? null : x)));
    setSlag((s) => s.map((x, i) => (i === k ? '' : x)));
    setPicking(null);
  };
  const pickCourse = (c: Course) => {
    setCourseId(c.id);
    // New course: suggest each player's last Slag on that course.
    setSlag(slots.map((id, i) => (id ? suggestedSlag(byId.get(id), c.id) || slag[i] : '')));
    setPickingCourse(false);
  };
  const flipSign = (k: number) =>
    setSlag((s) => s.map((x, i) => (i === k ? (x.startsWith('-') ? x.slice(1) : '-' + (x || '')) : x)));

  const start = async () => {
    const errs: string[] = [];
    if (!course) errs.push('Välj en bana.');
    if (slots.some((s) => !s)) errs.push('Välj alla fyra spelare.');
    const slagNums = slag.map(parseNum);
    slots.forEach((id, k) => {
      if (!id) return;
      const v = slagNums[k];
      if (v === undefined) errs.push(`Fyll i Slag för ${byId.get(id)?.name ?? 'spelaren'}.`);
      else if (!Number.isInteger(v) || v < -36 || v > 72) errs.push(`Slag för ${byId.get(id)?.name ?? 'spelaren'} ska vara ett heltal (minus går bra).`);
    });
    const stakeNum = parseNum(stake);
    if (stakeNum !== undefined && (Number.isNaN(stakeNum) || stakeNum < 0)) errs.push('Kr per punkt ska vara ett tal, eller tomt.');
    if (!date) errs.push('Välj ett datum.');
    setErrors(errs);
    if (errs.length || !course) return;

    if (active?.length) {
      const a = active[0];
      const ok = await confirmDialog({
        title: 'Det finns redan en pågående runda',
        message: `${a.course.name}, hål ${a.currentHole}. Startar du en ny runda överges den gamla (den tas bort).`,
        confirmLabel: 'Överge och starta',
        destructive: true,
      });
      if (!ok) return;
      for (const r of active) await deleteRound(r.id);
    }

    setBusy(true);
    const roundPlayers: RoundPlayer[] = SLOTS.map((s, k) => ({
      playerId: slots[k]!,
      name: byId.get(slots[k]!)?.name ?? '?',
      team: s.team,
      pairSlot: s.pair,
      slag: slagNums[k] as number,
    }));
    const round = await createRound({
      date,
      course,
      players: roundPlayers,
      stakePerPunkt: stakeNum && stakeNum > 0 ? stakeNum : null,
    });
    navigate(paths.hole(round.id, 1), { replace: true });
  };

  const teamBlock = (team: Team) => (
    <div className="sec">
      <div className={`sec-label ${team === 'bla' ? 'b-c' : 'o-c'}`}>{TEAM_LABEL[team]}</div>
      <div className="list">
        {SLOTS.map((s, k) => {
          if (s.team !== team) return null;
          const p = slots[k] ? byId.get(slots[k]!) : undefined;
          return (
            <div key={k} className="li">
              <span className={`slot ${team === 'bla' ? 'b' : 'o'}`}>{s.pair}</span>
              <button type="button" className="grow t" style={{ textAlign: 'left', minHeight: '2.75rem' }} onClick={() => setPicking(k)}>
                {p ? p.name : <span className="addp">Välj spelare</span>}
              </button>
              {p && (
                <>
                  <span className="s" style={{ fontSize: 13, color: 'var(--text2)' }}>
                    Slag
                  </span>
                  <button type="button" className="sign-btn" onClick={() => flipSign(k)} aria-label="Byt tecken (plus/minus)">
                    ±
                  </button>
                  <input
                    className="field"
                    inputMode="numeric"
                    pattern="-?[0-9]*"
                    value={slag[k]}
                    placeholder="–"
                    aria-label={`Slag för ${p.name}`}
                    onChange={(e) => setSlag((v) => v.map((x, i) => (i === k ? e.target.value.replace(/[^0-9-]/g, '') : x)))}
                    onFocus={(e) => e.target.select()}
                  />
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  const courseDateBlock = (
    <div className="list">
      <button type="button" className="li icon" onClick={() => setPickingCourse(true)}>
        <span className="ico">
          <MapIcon />
        </span>
        <div className="grow">
          <div className="t">{course?.name ?? 'Välj bana'}</div>
          {course && <div className="s">Par {parTotal(course.holes)} · 18 hål</div>}
        </div>
        <span className="chev">
          <ChevR />
        </span>
      </button>
      <label className="li icon">
        <span className="ico">
          <Cal />
        </span>
        <div className="grow t">Datum</div>
        <span className="v" style={{ marginRight: -4 }}>
          {date === todayYmd() ? 'Idag, ' : ''}
          {formatDate(date)}
        </span>
        <input type="date" className="dateinput" value={date} onChange={(e) => setDate(e.target.value)} onClick={(e) => e.currentTarget.showPicker?.()} aria-label="Datum" style={{ width: 28, opacity: 0.01, position: 'absolute', inset: 0, height: '100%', cursor: 'pointer' }} />
      </label>
    </div>
  );

  const stakeBlock = (
    <div className="sec">
      <div className="sec-label">Insats</div>
      <div className="list">
        <label className="li icon">
          <span className="ico">
            <Coins />
          </span>
          <div className="grow t">Kr per punkt</div>
          <input className="field" inputMode="decimal" value={stake} onChange={(e) => setStake(e.target.value)} placeholder="–" aria-label="Kr per punkt" />
          <span className="v">kr</span>
        </label>
      </div>
      <div className="foot">Valfritt. Lämna tomt för att spela utan pengar.</div>
    </div>
  );

  const teamsBlock = (
    <>
      {teamBlock('bla')}
      {teamBlock('orange')}
      <div className="foot">
        Tryck på en plats för att välja spelare eller lägga till en ny. Slag är förifyllt från förra rundan på banan. Blå 1 gör upp mot Orange 1 och Blå 2 mot Orange 2.
      </div>
    </>
  );

  const startButton = (
    <button type="button" className="btn primary" onClick={start} disabled={busy}>
      Starta runda
    </button>
  );

  return (
    <div className={'screen' + (wide ? '' : ' has-bar')}>
      <PageHeader title="Ny runda" left={{ label: 'Avbryt', to: paths.home }} />
      <Sheet>
        {wide ? (
          <div className="cols">
            <div>
              {courseDateBlock}
              {stakeBlock}
            </div>
            <div style={{ marginTop: '-1.5rem' }}>{teamsBlock}</div>
          </div>
        ) : (
          <>
            {courseDateBlock}
            {teamsBlock}
            {stakeBlock}
          </>
        )}
        {errors.length > 0 && (
          <ul className="err" role="alert">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
        {wide && <div className="sec pad" style={{ maxWidth: 420 }}>{startButton}</div>}
        {!players?.length && (
          <div className="foot" style={{ marginTop: 16 }}>
            <Plus /> Du har inga sparade spelare än. Tryck på ”Välj spelare” och skriv ett namn.
          </div>
        )}
      </Sheet>
      {!wide && <div className="toolbar">{startButton}</div>}
      {picking !== null && players && (
        <PlayerPicker players={players} taken={taken} current={slots[picking]} onPick={(p) => pick(picking, p)} onClear={() => clear(picking)} onClose={() => setPicking(null)} />
      )}
      {pickingCourse && courses && <CoursePicker courses={courses} current={courseId} onPick={pickCourse} onClose={() => setPickingCourse(false)} />}
    </div>
  );
}
