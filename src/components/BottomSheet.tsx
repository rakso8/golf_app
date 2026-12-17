import { useEffect, type ReactNode } from 'react';
import { NavRow } from './ui.tsx';

/** A sheet that slides up from the bottom (centred dialog on PC). */
export function BottomSheet({ title, onClose, children, right }: { title: string; onClose: () => void; children: ReactNode; right?: { label: string; onClick: () => void } }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="bs-back" onClick={onClose}>
      <div className="bs" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="bs-grab" />
        <NavRow left={{ label: 'Stäng', onClick: onClose }} title={title} right={right} />
        {children}
      </div>
    </div>
  );
}
