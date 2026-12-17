// Spelare (SPEC.md §7.8): list, add, edit (name, optional HCP), delete (marker).

import { useState } from 'react';
import { BottomSheet } from '../components/BottomSheet.tsx';
import { confirmDialog } from '../components/Dialog.tsx';
import { ChevR, Plus } from '../components/Icons.tsx';
import { TwoColList } from '../components/TwoColList.tsx';
import { EmptyState, PageHeader, Sheet } from '../components/ui.tsx';
import type { Player } from '../game/types.ts';
import { usePlayers } from '../db/hooks.ts';
import { addPlayer, deletePlayer, updatePlayer } from '../db/repo.ts';
import { parseNum } from '../lib/format.ts';

const fmtHcp = (h: number | undefined) => (h === undefined ? '' : String(h).replace('.', ','));

function PlayerEditor({ player, onClose }: { player: Player | null; onClose: () => void }) {
  const [name, setName] = useState(player?.name ?? '');
  const [hcp, setHcp] = useState(fmtHcp(player?.hcp));
  const [error, setError] = useState('');

  const save = async () => {
    const n = name.trim();
    if (!n) return setError('Skriv ett namn.');
    const h = parseNum(hcp);
    if (h !== undefined && (Number.isNaN(h) || h < -10 || h > 54)) return setError('HCP ska vara ett tal mellan −10 och 54, eller tomt.');
    if (player) await updatePlayer(player.id, { name: n, hcp: h });
    else await addPlayer(n, h);
    onClose();
  };

  const remove = async () => {
    if (!player) return;
    const ok = await confirmDialog({
      title: `Ta bort ${player.name}?`,
      message: 'Spelaren försvinner från listan. Gamla rundor påverkas inte.',
      confirmLabel: 'Ta bort',
      destructive: true,
    });
    if (!ok) return;
    await deletePlayer(player.id);
    onClose();
  };

  return (
    <BottomSheet title={player ? 'Ändra spelare' : 'Ny spelare'} onClose={onClose} right={{ label: 'Spara', onClick: () => void save() }}>
      <form
        className="pad"
        style={{ marginTop: 8 }}
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <label className="label" htmlFor="pname">
          Namn
        </label>
        <input id="pname" className="text-in" value={name} onChange={(e) => setName(e.target.value)} autoCapitalize="words" autoFocus={!player} />
        <label className="label" htmlFor="phcp" style={{ marginTop: 14 }}>
          HCP (valfritt, bara som information)
        </label>
        <input id="phcp" className="text-in" inputMode="decimal" value={hcp} onChange={(e) => setHcp(e.target.value)} placeholder="t.ex. 18,4" />
        {error && <div className="err" style={{ margin: '10px 0 0' }}>{error}</div>}
        <div className="btns" style={{ marginTop: 20 }}>
          <button type="submit" className="btn primary">
            Spara
          </button>
          {player && (
            <button type="button" className="btn danger" onClick={remove}>
              Ta bort spelare
            </button>
          )}
        </div>
      </form>
    </BottomSheet>
  );
}

export function PlayersScreen() {
  const players = usePlayers();
  const [editing, setEditing] = useState<Player | 'new' | null>(null);
  return (
    <div className="screen">
      <PageHeader title="Spelare" />
      <Sheet>
        <div className="pad">
          <button type="button" className="btn secondary" onClick={() => setEditing('new')}>
            <Plus /> Ny spelare
          </button>
        </div>
        <div className="sec">
          {players && players.length === 0 && <EmptyState>Inga spelare än. Du kan också lägga till spelare direkt när du startar en runda.</EmptyState>}
          {players && players.length > 0 && (
            <TwoColList
              items={players.map((p) => (
                <button key={p.id} type="button" className="li" onClick={() => setEditing(p)}>
                  <div className="grow t">{p.name}</div>
                  {p.hcp !== undefined && <span className="v">HCP {fmtHcp(p.hcp)}</span>}
                  <span className="chev">
                    <ChevR />
                  </span>
                </button>
              ))}
            />
          )}
        </div>
      </Sheet>
      {editing && <PlayerEditor key={editing === 'new' ? 'new' : editing.id} player={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
