import { useEffect, useRef } from 'react';

/**
 * Keeps the mobile screen awake during active workouts using the Screen Wake Lock API.
 * Automatically re-acquires the lock if the tab becomes visible again.
 */
export function useWakeLock(active) {
  const wakeLockRef = useRef(null);

  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
      return undefined;
    }

    let cancelled = false;

    const acquire = async () => {
      try {
        if (!cancelled && document.visibilityState === 'visible') {
          wakeLockRef.current = await navigator.wakeLock.request('screen');
        }
      } catch {
        // Ignore if battery saver or browser policy rejects wake lock
      }
    };

    acquire();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && !cancelled) {
        acquire();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [active]);
}
