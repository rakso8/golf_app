// A simple confirm / message dialog: `await confirmDialog({...})` from anywhere.

import { useSyncExternalStore } from 'react';

interface DialogOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string | null; // null = no cancel button (a plain message)
  destructive?: boolean;
}

interface Pending extends DialogOptions {
  resolve: (ok: boolean) => void;
}

let pending: Pending | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function confirmDialog(opts: DialogOptions): Promise<boolean> {
  return new Promise((resolve) => {
    pending?.resolve(false);
    pending = { ...opts, resolve };
    emit();
  });
}

export function messageDialog(title: string, message?: string): Promise<boolean> {
  return confirmDialog({ title, message, confirmLabel: 'OK', cancelLabel: null });
}

function close(ok: boolean) {
  const p = pending;
  pending = null;
  emit();
  p?.resolve(ok);
}

export function DialogHost() {
  const d = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => pending,
  );
  if (!d) return null;
  return (
    <div className="dlg-back" onClick={() => d.cancelLabel !== null && close(false)}>
      <div className="dlg" role="alertdialog" aria-modal="true" aria-labelledby="dlg-t" onClick={(e) => e.stopPropagation()}>
        <div className="dlg-body">
          <div id="dlg-t" className="dlg-t">{d.title}</div>
          {d.message && <div className="dlg-m">{d.message}</div>}
        </div>
        <div className="dlg-btns">
          {d.cancelLabel !== null && (
            <button type="button" onClick={() => close(false)}>
              {d.cancelLabel ?? 'Avbryt'}
            </button>
          )}
          <button type="button" className={d.destructive ? 'danger' : 'strong'} onClick={() => close(true)} autoFocus>
            {d.confirmLabel ?? 'OK'}
          </button>
        </div>
      </div>
    </div>
  );
}
