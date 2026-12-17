import type { ReactNode } from 'react';
import { useWide } from './ui.tsx';

/** A grouped list; on PC (≥ 900 px) split into two columns. */
export function TwoColList({ items }: { items: ReactNode[] }) {
  const wide = useWide();
  if (!wide || items.length < 2) return <div className="list">{items}</div>;
  const half = Math.ceil(items.length / 2);
  return (
    <div className="grid2">
      <div className="list">{items.slice(0, half)}</div>
      <div className="list">{items.slice(half)}</div>
    </div>
  );
}
