// Sidebar navigation for the wide (PC) layout, ≥ 900 px.

import type { ReactNode } from 'react';
import { useActiveRounds } from '../db/hooks.ts';
import { navigate, paths, type Route } from '../lib/router.ts';
import { Backup, Book, Clock, Flag, Home, MapIcon, People, Plus } from './Icons.tsx';

function Item({ icon, label, to, on }: { icon: ReactNode; label: string; to: string; on: boolean }) {
  return (
    <button type="button" className={'it' + (on ? ' on' : '')} onClick={() => navigate(to)} aria-current={on ? 'page' : undefined}>
      {icon}
      {label}
    </button>
  );
}

export function Sidebar({ route }: { route: Route }) {
  const active = useActiveRounds();
  const inRound = route.name === 'hole' || route.name === 'scorecard';
  const roundId = 'roundId' in route ? route.roundId : null;
  const inFinishedRound = inRound && !active?.some((r) => r.id === roundId);
  return (
    <nav className="side" aria-label="Huvudmeny">
      <div className="appname">Umbriago</div>
      <Item icon={<Home />} label="Hem" to={paths.home} on={route.name === 'home'} />
      {active?.map((r) => (
        <Item
          key={r.id}
          icon={<Flag size={18} />}
          label={active.length > 1 ? `Pågående: ${r.course.name}` : 'Pågående runda'}
          to={paths.hole(r.id, r.currentHole)}
          on={inRound && roundId === r.id}
        />
      ))}
      <Item icon={<Plus />} label="Ny runda" to={paths.newRound} on={route.name === 'newRound'} />
      <div className="gap" />
      <Item icon={<Clock />} label="Historik" to={paths.history} on={route.name === 'history' || route.name === 'summary' || inFinishedRound} />
      <Item icon={<People />} label="Spelare" to={paths.players} on={route.name === 'players'} />
      <Item icon={<MapIcon />} label="Banor" to={paths.courses} on={route.name === 'courses' || route.name === 'course'} />
      <Item icon={<Book />} label="Regler" to={paths.rules} on={route.name === 'rules'} />
      <Item icon={<Backup />} label="Säkerhetskopia" to={paths.backup} on={route.name === 'backup'} />
    </nav>
  );
}
