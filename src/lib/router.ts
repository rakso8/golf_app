// Tiny hash router: #/path. Hash URLs work on GitHub Pages without server
// rewrites and keep the place in the app across reloads.

import { useSyncExternalStore } from 'react';

function current(): string {
  const h = location.hash.replace(/^#/, '');
  return h.startsWith('/') ? h : '/';
}

function subscribe(cb: () => void) {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
}

export function usePath(): string {
  return useSyncExternalStore(subscribe, current, () => '/');
}

export function navigate(path: string, opts: { replace?: boolean } = {}) {
  const url = `${location.pathname}${location.search}#${path}`;
  if (opts.replace) {
    history.replaceState(null, '', url);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    location.hash = path;
  }
}

export type Route =
  | { name: 'home' }
  | { name: 'newRound' }
  | { name: 'hole'; roundId: string; hole: number }
  | { name: 'scorecard'; roundId: string }
  | { name: 'summary'; roundId: string }
  | { name: 'history' }
  | { name: 'players' }
  | { name: 'courses' }
  | { name: 'course'; courseId: string } // 'ny' = new
  | { name: 'rules' }
  | { name: 'backup' };

export function parseRoute(path: string): Route {
  const s = path.split('/').filter(Boolean);
  if (s[0] === 'ny-runda') return { name: 'newRound' };
  if (s[0] === 'runda' && s[1]) {
    if (s[2] === 'hal') {
      const n = Number(s[3]);
      return { name: 'hole', roundId: s[1], hole: n >= 1 && n <= 18 ? Math.floor(n) : 1 };
    }
    if (s[2] === 'scorekort') return { name: 'scorecard', roundId: s[1] };
    if (s[2] === 'resultat') return { name: 'summary', roundId: s[1] };
  }
  if (s[0] === 'historik') return { name: 'history' };
  if (s[0] === 'spelare') return { name: 'players' };
  if (s[0] === 'banor') return s[1] ? { name: 'course', courseId: s[1] } : { name: 'courses' };
  if (s[0] === 'regler') return { name: 'rules' };
  if (s[0] === 'sakerhetskopia') return { name: 'backup' };
  return { name: 'home' };
}

export const paths = {
  home: '/',
  newRound: '/ny-runda',
  hole: (id: string, n: number) => `/runda/${id}/hal/${n}`,
  scorecard: (id: string) => `/runda/${id}/scorekort`,
  summary: (id: string) => `/runda/${id}/resultat`,
  history: '/historik',
  players: '/spelare',
  courses: '/banor',
  course: (id: string) => `/banor/${id}`,
  rules: '/regler',
  backup: '/sakerhetskopia',
};
