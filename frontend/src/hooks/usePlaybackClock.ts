import { useCallback, useEffect, useRef } from 'react';

const JUMP_SECONDS = 0.25;
const CORRECTION = 0.2;

/**
 * Playback position between polls. The player reports its time a few times per
 * second, too coarse for strumming, so advance it with the device clock.
 */
export function usePlaybackClock(rate: number) {
  const currentRate = useRef(rate);
  const anchor = useRef<{ time: number; at: number } | null>(null);

  const getTime = useCallback(() => {
    if (!anchor.current) return null;
    return anchor.current.time + ((Date.now() - anchor.current.at) / 1000) * currentRate.current;
  }, []);

  useEffect(() => {
    // Keep the time already played at the old speed
    const time = getTime();
    if (time !== null) anchor.current = { time, at: Date.now() };
    currentRate.current = rate;
  }, [rate, getTime]);

  const syncClock = useCallback(
    (reported: number) => {
      const expected = getTime();
      const drift = expected === null ? Infinity : reported - expected;
      // Follow seeks and stalls at once, but absorb polling jitter gradually
      const time =
        expected === null || Math.abs(drift) > JUMP_SECONDS ? reported : expected + drift * CORRECTION;
      anchor.current = { time, at: Date.now() };
    },
    [getTime]
  );

  const stopClock = useCallback(() => {
    anchor.current = null;
  }, []);

  return { getTime, syncClock, stopClock };
}
