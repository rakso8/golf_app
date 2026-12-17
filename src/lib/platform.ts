// Platform checks (SPEC.md §2 iOS rules).

/** iPhone, iPod or iPad (iPadOS reports itself as a Mac with touch). */
export function isIOS(): boolean {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua)) return true;
  return /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
}

/** Running as an installed home-screen / desktop app. */
export function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || matchMedia('(display-mode: standalone)').matches;
}

/**
 * Show the "install first" screen instead of the app: a normal browser tab
 * on iPhone/iPad, where storage is separate from the home-screen app.
 * `?visa=installera` forces it (for checking the screen on a computer).
 */
export function shouldShowInstallFirst(): boolean {
  if (new URLSearchParams(location.search).get('visa') === 'installera') return true;
  return isIOS() && !isStandalone();
}

/** A light tap where the platform supports it (not iOS Safari). */
export function haptic() {
  try {
    navigator.vibrate?.(12);
  } catch {
    // ignore
  }
}
