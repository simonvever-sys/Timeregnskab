import { registerSW } from 'virtual:pwa-register';

/**
 * A tiny store, so React can show "a new version is ready" without owning the service worker.
 * Flow: the browser finds a new service worker -> `updateReady` turns true -> the user taps Opdatér ->
 * `applyUpdate()` activates it and reloads the page.
 */
type Listener = () => void;
const listeners = new Set<Listener>();
let updateReady = false;
let activate: ((reload?: boolean) => Promise<void>) | null = null;
let registration: ServiceWorkerRegistration | undefined;

const CHECK_EVERY_MS = 60 * 60 * 1000;
const emit = () => listeners.forEach((listener) => listener());

export const subscribeToUpdates = (listener: Listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const isUpdateReady = () => updateReady;

export function initUpdates() {
  if (!('serviceWorker' in navigator)) return;
  activate = registerSW({
    immediate: true,
    onNeedRefresh() {
      updateReady = true;
      emit();
    },
    onRegisteredSW(_url, reg) {
      registration = reg;
      if (!reg) return;
      window.setInterval(() => void reg.update().catch(() => undefined), CHECK_EVERY_MS);
    },
  });
  // Coming back to the app after a while is the moment people expect it to be current.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void registration?.update().catch(() => undefined);
  });
}

export async function applyUpdate() {
  await activate?.(true);
}

/** Manual check from Settings. Resolves true when a newer version was found. */
export async function checkForUpdate(): Promise<boolean> {
  try {
    await registration?.update();
  } catch {
    /* offline: treat as "nothing new" */
  }
  // onNeedRefresh fires asynchronously once the new worker has installed.
  await new Promise((resolve) => setTimeout(resolve, 2500));
  return updateReady;
}

const SEEN_KEY = 'timeregnskab:last-build';

/** True once, right after the app has been replaced by a newer build. */
export function consumeJustUpdated(build: string = __APP_BUILD__): boolean {
  try {
    const previous = localStorage.getItem(SEEN_KEY);
    localStorage.setItem(SEEN_KEY, build);
    return previous !== null && previous !== build;
  } catch {
    return false;
  }
}
