import { useEffect, useState } from 'react';
import { Rhythm } from '../types';

const BEATS_PER_BAR = 4;

export type Stroke = 'D' | 'U' | 'X' | '-';

export interface StrumStep {
  step: number; // eighth notes since the first beat; changes on every step
  slot: number; // position in the bar, 0-7
  stroke: Stroke;
  duration: number; // seconds
}

export function getStrumStep(rhythm: Rhythm, time: number): StrumStep | null {
  const { beats, downbeat, pattern } = rhythm;
  if (time < beats[0] || time >= beats[beats.length - 1]) return null;

  // Last beat at or before `time`
  let low = 0;
  let high = beats.length - 1;
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (beats[mid] <= time) low = mid;
    else high = mid;
  }

  const duration = (beats[low + 1] - beats[low]) / 2;
  const offbeat = time >= beats[low] + duration ? 1 : 0;
  const beatInBar = (low - downbeat + BEATS_PER_BAR) % BEATS_PER_BAR;
  const slot = beatInBar * 2 + offbeat;
  return { step: low * 2 + offbeat, slot, stroke: pattern[slot] as Stroke, duration };
}

/** The strum to play right now, or null while the song is not playing. */
export function useStrumStep(
  rhythm: Rhythm | null | undefined,
  getTime: () => number | null
): StrumStep | null {
  const [current, setCurrent] = useState<StrumStep | null>(null);

  useEffect(() => {
    if (!rhythm) return;
    let frame: number;
    const tick = () => {
      const time = getTime();
      const next = time === null ? null : getStrumStep(rhythm, time);
      setCurrent((prev) => (prev?.step === next?.step ? prev : next));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [rhythm, getTime]);

  return rhythm ? current : null;
}
