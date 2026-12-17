/** A new UUID string for record ids. */
export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  // Fallback for non-secure contexts (e.g. testing over a LAN IP without https).
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

let lastIso = '';

/**
 * Current time as an ISO timestamp. Always strictly later than the previous
 * call, so two quick edits never share an `updatedAt` (merge relies on it).
 */
export function nowIso(): string {
  let t = new Date().toISOString();
  if (t <= lastIso) t = new Date(Date.parse(lastIso) + 1).toISOString();
  lastIso = t;
  return t;
}

/** Today's date as YYYY-MM-DD in local time. */
export function todayYmd(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
