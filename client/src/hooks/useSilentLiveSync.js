import { useEffect, useRef } from 'react';

export function useSilentLiveSync(
  syncFn,
  { intervalMs = 15000, enabled = true, pauseOnInput = true, pauseOnModal = true } = {}
) {
  const fnRef = useRef(syncFn);
  const inFlightRef = useRef(false);
  const backoffUntilRef = useRef(0);

  useEffect(() => {
    fnRef.current = syncFn;
  }, [syncFn]);

  useEffect(() => {
    if (!enabled || !intervalMs) return;
    let cancelled = false;

    const run = async () => {
      if (cancelled || inFlightRef.current) return;
      if (document.visibilityState === 'hidden') return;
      if (Date.now() < backoffUntilRef.current) return;

      if (pauseOnInput) {
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      }
      if (pauseOnModal && document.querySelector('[role="dialog"], [aria-modal="true"]')) {
        return;
      }

      inFlightRef.current = true;
      try {
        await fnRef.current?.();
        backoffUntilRef.current = 0;
      } catch {
        // Error aaye toh silently 20s ruk jao taaki UI flicker na kare
        backoffUntilRef.current = Date.now() + 20000;
      } finally {
        inFlightRef.current = false;
      }
    };

    const timer = setInterval(run, Math.max(5000, intervalMs));
    const onVisible = () => {
      if (document.visibilityState === 'visible') run();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled, intervalMs, pauseOnInput, pauseOnModal]);
}
