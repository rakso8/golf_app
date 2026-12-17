import { Fragment, useEffect, useLayoutEffect, useRef } from 'react';
import { DialogHost } from './components/Dialog.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { useWide } from './components/ui.tsx';
import { requestPersistentStorage } from './db/repo.ts';
import { parseRoute, usePath, type Route } from './lib/router.ts';
import { BackupScreen } from './screens/BackupScreen.tsx';
import { CourseEditScreen } from './screens/CourseEditScreen.tsx';
import { CoursesScreen } from './screens/CoursesScreen.tsx';
import { HistoryScreen } from './screens/HistoryScreen.tsx';
import { HoleScreen } from './screens/HoleScreen.tsx';
import { HomeScreen } from './screens/HomeScreen.tsx';
import { NewRoundScreen } from './screens/NewRoundScreen.tsx';
import { PlayersScreen } from './screens/PlayersScreen.tsx';
import { RulesScreen } from './screens/RulesScreen.tsx';
import { ScorecardScreen } from './screens/ScorecardScreen.tsx';
import { SummaryScreen } from './screens/SummaryScreen.tsx';

function screenFor(route: Route) {
  switch (route.name) {
    case 'home':
      return <HomeScreen />;
    case 'newRound':
      return <NewRoundScreen />;
    case 'hole':
      return <HoleScreen roundId={route.roundId} hole={route.hole} />;
    case 'scorecard':
      return <ScorecardScreen roundId={route.roundId} />;
    case 'summary':
      return <SummaryScreen roundId={route.roundId} />;
    case 'history':
      return <HistoryScreen />;
    case 'players':
      return <PlayersScreen />;
    case 'courses':
      return <CoursesScreen />;
    case 'course':
      return <CourseEditScreen courseId={route.courseId} />;
    case 'rules':
      return <RulesScreen />;
    case 'backup':
      return <BackupScreen />;
  }
}

/** Screens with the same key keep their state (the hole screen across holes). */
function keyFor(route: Route, path: string) {
  return route.name === 'hole' ? `hole-${route.roundId}` : path;
}

export default function App() {
  const path = usePath();
  const route = parseRoute(path);
  const wide = useWide();
  const mainRef = useRef<HTMLElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void requestPersistentStorage();
  }, []);

  // Start every screen (and every hole) at the top.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    mainRef.current?.scrollTo(0, 0);
  }, [path]);

  // Status-bar scrim once the green header has scrolled away (iPhone).
  useEffect(() => {
    const onScroll = () => scrimRef.current?.classList.toggle('on', window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="app">
      {wide && <Sidebar route={route} />}
      <main className="main" ref={mainRef}>
        <Fragment key={keyFor(route, path)}>{screenFor(route)}</Fragment>
      </main>
      <div className="status-scrim" ref={scrimRef} />
      <DialogHost />
    </div>
  );
}
