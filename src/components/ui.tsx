// Shared building blocks for the Fairway design (SPEC.md §11.4).

import { useState, useSyncExternalStore, type ReactNode } from 'react';
import type { Team } from '../game/types.ts';
import { TEAM_LABEL } from '../game/types.ts';
import { exportBackup } from '../db/backup.ts';
import { useHasUserData, useLastBackupAt } from '../db/hooks.ts';
import { daysSince, teamClass } from '../lib/format.ts';
import { navigate, paths } from '../lib/router.ts';
import { messageDialog } from './Dialog.tsx';
import { ChevL, FlagBig, Warn } from './Icons.tsx';

// ---------------------------------------------------------------- layout helpers

const wideQuery = '(min-width: 900px)';

/** True at ≥ 900 px: the PC layout (sidebar, side-by-side columns). */
export function useWide(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(wideQuery);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => matchMedia(wideQuery).matches,
  );
}

interface NavAction {
  label: ReactNode;
  to?: string;
  onClick?: () => void;
  back?: boolean; // show the ‹ chevron
}

function NavButton({ a }: { a?: NavAction }) {
  if (!a) return <span className="nav-spacer" />;
  return (
    <button type="button" onClick={() => (a.onClick ? a.onClick() : a.to && navigate(a.to))}>
      {a.back && <ChevL />}
      <span style={a.back ? { marginLeft: 6 } : undefined}>{a.label}</span>
    </button>
  );
}

export function NavRow({ left, title, right, dimTitle }: { left?: NavAction; title?: ReactNode; right?: NavAction; dimTitle?: boolean }) {
  return (
    <div className="navrow">
      <NavButton a={left} />
      <span className={'nav-title' + (dimTitle ? ' dim' : '')}>{title}</span>
      <NavButton a={right} />
    </div>
  );
}

/**
 * The Fairway header: mown stripes, flag mark, content on top.
 * `children` go inside the header; the page continues in a <Sheet>.
 */
export function Hero({ children, flag = true, className = '' }: { children: ReactNode; flag?: boolean; className?: string }) {
  return (
    <header className={'hero ' + className}>
      {flag && (
        <div className="flagmark">
          <FlagBig />
        </div>
      )}
      {children}
    </header>
  );
}

/** The content sheet that overlaps the header with rounded top corners. */
export function Sheet({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={'sheet ' + className}>{children}</div>;
}

/**
 * A compact Fairway header for list/form screens: nav row + big title.
 * (Keeps the iPhone status bar readable: it's white text on green.)
 */
export function PageHeader({ title, sub, left, right }: { title: string; sub?: ReactNode; left?: NavAction; right?: NavAction }) {
  return (
    <Hero className="compact" flag={false}>
      <NavRow left={left ?? { label: 'Hem', to: paths.home, back: true }} right={right} />
      <h1 className="page-title">{title}</h1>
      {sub && <div className="page-sub">{sub}</div>}
    </Hero>
  );
}

// ---------------------------------------------------------------- small pieces

export function Pill({ team, children }: { team: Team | null; children: ReactNode }) {
  const c = teamClass(team);
  return (
    <span className={`pill ${c}`}>
      {team && <span className="sw" />}
      {children}
    </span>
  );
}

export function TeamPill({ team }: { team: Team | null }) {
  return <Pill team={team}>{team ? TEAM_LABEL[team] : 'Ingen'}</Pill>;
}

export function Dots({ n }: { n: number }) {
  if (n <= 0) return null;
  return (
    <span className="dotrow" aria-label={`${n} extra slag`}>
      {Array.from({ length: n }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  );
}

export function TeamDot({ team }: { team: Team | null }) {
  return <span className="sw" style={{ background: team === 'bla' ? 'var(--blue)' : team === 'orange' ? 'var(--orange)' : 'var(--text3)' }} />;
}

// ---------------------------------------------------------------- backup

/** Export now, with a friendly message afterwards. */
export async function backupNow() {
  try {
    const r = await exportBackup();
    if (r === 'downloaded') {
      await messageDialog('Säkerhetskopian är sparad', 'Filen ligger i mappen Hämtade filer. Spara den gärna på ett säkert ställe, till exempel i molnet.');
    }
  } catch (e) {
    await messageDialog('Det gick inte att säkerhetskopiera', e instanceof Error ? e.message : String(e));
  }
}

export const BACKUP_DAYS = 14;

/** Backup banner (SPEC.md §2): never backed up, or older than 14 days. Renders its own section. */
export function BackupBanner() {
  const last = useLastBackupAt();
  const hasData = useHasUserData();
  const [busy, setBusy] = useState(false);
  if (last === undefined || !hasData) return null;
  const days = last ? daysSince(last) : null;
  if (days !== null && days <= BACKUP_DAYS) return null;
  return (
    <div className="sec">
    <div className="banner">
      <span className="bi">
        <Warn />
      </span>
      <div className="bt">
        <b>Dags att säkerhetskopiera</b>
        {days === null ? 'Du har inte gjort någon säkerhetskopia än.' : `Senaste säkerhetskopian är ${days} dagar gammal.`}
        <br />
        <button
          type="button"
          className="bl"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await backupNow();
            setBusy(false);
          }}
        >
          Säkerhetskopiera nu
        </button>
      </div>
    </div>
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}
