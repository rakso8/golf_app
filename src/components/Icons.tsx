// Line icons from the Fairway mockups (design/mockups.html).

type P = { size?: number };

export const ChevR = () => (
  <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M1 1l6 6-6 6" />
  </svg>
);

export const ChevL = ({ flip = false }: { flip?: boolean }) => (
  <svg width="11" height="18" viewBox="0 0 11 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
    <path d="M9.5 1.5L2 9l7.5 7.5" />
  </svg>
);

export const Flag = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 21V3" />
    <path d="M6 4l11 3.5L6 11" />
    <ellipse cx="9" cy="21" rx="6" ry="1.2" />
  </svg>
);

export const FlagBig = () => (
  <svg width="54" height="70" viewBox="0 0 54 70" fill="none" aria-hidden="true">
    <path d="M14 66V6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M15 7l26 9-26 10z" fill="currentColor" opacity=".9" />
    <ellipse cx="18" cy="66" rx="16" ry="3" fill="currentColor" opacity=".25" />
  </svg>
);

const base = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, 'aria-hidden': true } as const;

export const People = () => (
  <svg {...base} strokeLinecap="round">
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" />
    <circle cx="17" cy="9" r="2.6" />
    <path d="M17 14.6c2.3.2 4 1.8 4.6 4.6" />
  </svg>
);
export const MapIcon = () => (
  <svg {...base} strokeLinecap="round" strokeLinejoin="round">
    <path d="M7 20V4" />
    <path d="M7 5l9 3-9 3" />
    <path d="M3 20h18" />
  </svg>
);
export const Clock = () => (
  <svg {...base} strokeLinecap="round">
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </svg>
);
export const Book = () => (
  <svg {...base} strokeLinejoin="round">
    <path d="M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5V19c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5z" />
    <path d="M12 6v13.5" />
  </svg>
);
export const Backup = () => (
  <svg {...base} strokeLinecap="round" strokeLinejoin="round">
    <path d="M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.4-1.5A4.5 4.5 0 0 0 7 18z" />
    <path d="M12 15v-5m-2.2 2.2L12 10l2.2 2.2" />
  </svg>
);
export const Home = () => (
  <svg {...base} strokeLinejoin="round">
    <path d="M4 11l8-6.5 8 6.5V20H4z" />
  </svg>
);
export const Plus = () => (
  <svg {...base} strokeWidth={2} strokeLinecap="round">
    <path d="M12 5v14M5 12h14" />
  </svg>
);
export const Card = () => (
  <svg {...base}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
    <path d="M3.5 9.5h17M9 9.5v10M14.5 9.5v10" />
  </svg>
);
export const Warn = () => (
  <svg {...base} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 4l9 16H3z" />
    <path d="M12 10v4.5M12 17.5v.01" />
  </svg>
);
export const Cal = () => (
  <svg {...base}>
    <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </svg>
);
export const Coins = () => (
  <svg {...base} strokeLinecap="round">
    <ellipse cx="12" cy="7" rx="7" ry="3" />
    <path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7" />
    <path d="M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5" />
  </svg>
);
export const Upload = () => (
  <svg {...base} strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 15V4m-4 4l4-4 4 4" />
    <path d="M5 14v4.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V14" />
  </svg>
);
export const Download = () => (
  <svg {...base} strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 4v11m-4-4l4 4 4-4" />
    <path d="M5 14v4.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V14" />
  </svg>
);
/** The iOS share symbol (square with an arrow up). */
export const ShareIos = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3v12M8 7l4-4 4 4" />
    <path d="M8 10H6.5A1.5 1.5 0 0 0 5 11.5v8A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 17.5 10H16" />
  </svg>
);
export const AddSquare = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
    <path d="M12 8v8M8 12h8" />
  </svg>
);
