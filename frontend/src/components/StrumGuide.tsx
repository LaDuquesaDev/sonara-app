import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTexts } from '../i18n';
import { Rhythm } from '../types';
import { Stroke, StrumStep } from '../hooks/useStrumStep';

const LIGHT = '#9A8CFF';
const WHITE = '#FFFFFF';
const MUTED = '#7070A0';

const ICONS = { D: 'arrow-down', U: 'arrow-up', X: 'close' } as const;

const BAND_HEIGHT = 110;
const MAX_SWEEP_MS = 420;

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => subscription.remove();
  }, []);
  return reduce;
}

/** Light behind the strings: sweeps the way the hand moves, or pulses on a muted hit. */
export const StrumLight: React.FC<{ strum: StrumStep | null; height: number }> = ({
  strum,
  height,
}) => {
  const progress = useRef(new Animated.Value(1)).current;
  const reduceMotion = useReduceMotion();
  // Keep the last strum on screen while its light fades over the following rest
  const [shown, setShown] = useState<StrumStep | null>(null);

  if (strum && strum.stroke !== '-' && strum.step !== shown?.step) setShown(strum);

  useEffect(() => {
    if (!shown) return;
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: Math.min(shown.duration * 1500, MAX_SWEEP_MS),
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [shown, progress]);

  if (!strum || !shown || shown.stroke === '-') return null;

  const isHit = shown.stroke === 'X';
  const isDown = shown.stroke === 'D';
  const travel = isDown ? [-BAND_HEIGHT, height] : [height, -BAND_HEIGHT];
  const drift = isHit || reduceMotion ? [0, 0] : isDown ? [-14, 14] : [14, -14];

  return (
    <View style={StyleSheet.absoluteFill}>
      {isHit ? (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.pulse,
            { opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.12, 0] }) },
          ]}
        />
      ) : (
        !reduceMotion && (
          <Animated.View
            style={[
              styles.band,
              {
                transform: [
                  { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: travel }) },
                ],
              },
            ]}
          />
        )
      )}
      <Animated.View
        style={[
          styles.arrow,
          {
            opacity: progress.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0.4, 0.3, 0] }),
            transform: [
              { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: drift }) },
            ],
          },
        ]}
      >
        <Ionicons name={ICONS[shown.stroke]} size={130} color={isHit ? WHITE : LIGHT} />
      </Animated.View>
    </View>
  );
};

/** The whole bar at a glance, with the current strum lit. */
export const StrumPattern: React.FC<{
  rhythm: Rhythm;
  activeSlot: number | null;
  playbackRate: number;
}> = ({ rhythm, activeSlot, playbackRate }) => {
  const t = useTexts();
  const bpm = Math.round(rhythm.bpm * playbackRate);
  const strokes = rhythm.pattern.split('') as Stroke[];
  return (
    <View
      style={styles.pattern}
      accessible
      accessibilityLabel={t.strumming(strokes.map((s) => t.strokes[s]).join(', '), bpm)}
    >
      {strokes.map((stroke, slot) => {
        const active = slot === activeSlot;
        return (
          <View key={slot} style={[styles.slot, active && styles.slotActive]}>
            {stroke === '-' ? (
              <View style={styles.rest} />
            ) : (
              <Ionicons name={ICONS[stroke]} size={16} color={active ? WHITE : MUTED} />
            )}
          </View>
        );
      })}
      <Text style={styles.bpm}>{bpm} BPM</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: BAND_HEIGHT,
    experimental_backgroundImage:
      'linear-gradient(to bottom, rgba(154,140,255,0), rgba(154,140,255,0.32), rgba(154,140,255,0))',
  },
  pulse: {
    backgroundColor: WHITE,
  },
  arrow: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pattern: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 4,
  },
  slot: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotActive: {
    backgroundColor: 'rgba(154,140,255,0.35)',
  },
  rest: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: MUTED,
    opacity: 0.5,
  },
  bpm: {
    fontFamily: 'Unbounded_600SemiBold',
    fontSize: 9,
    color: MUTED,
  },
});
