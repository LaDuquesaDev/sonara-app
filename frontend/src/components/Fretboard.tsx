import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';
import { Instrument, Rhythm } from '../types';
import { useTexts } from '../i18n';
import { useStrumStep } from '../hooks/useStrumStep';
import { StrumLight, StrumPattern } from './StrumGuide';

interface Props {
  instrument: Instrument;
  fingering: number[];
  chordName: string;
  rhythm?: Rhythm | null;
  getTime: () => number | null;
  playbackRate: number;
}

const { width } = Dimensions.get('window');

const BG = '#0D0D14';
const SURFACE = '#181828';
const GRID_LINE = '#2A2A42';
const WHITE = '#FFFFFF';
const MUTED = '#7070A0';
const LIME = '#C8FF00';

// Finger colors: 1=Index(pink), 2=Middle(orange), 3=Ring(lime), 4=Pinky(cyan)
const FINGER_COLORS = ['#FF2080', '#FF9500', '#C8FF00', '#00F0C8'];
const FINGER_TEXT_COLORS = ['#0D0D14', '#0D0D14', '#0D0D14', '#0D0D14'];

const FRET_COUNT = 4;
const FRET_HEIGHT = 46;
const BOARD_PADDING = 24; // leaves room for the outer strings' finger dots

export const Fretboard: React.FC<Props> = ({ instrument, fingering, chordName, rhythm, getTime, playbackRate }) => {
  const t = useTexts();
  const strum = useStrumStep(rhythm, getTime);
  const stringCount = instrument === 'guitar' ? 6 : 4;
  // Fingering already comes low string first, matching the labels left to right
  const displayStrings = fingering.slice(0, stringCount);

  const stringNamesMap: Record<Instrument, string[]> = {
    guitar: ['E', 'A', 'D', 'G', 'B', 'e'], // low to high
    ukulele: ['G', 'C', 'E', 'A'],
    bass: ['E', 'A', 'D', 'G'],
  };
  const displayNames = stringNamesMap[instrument];

  // Chords further up the neck are drawn from their lowest fret, labelled "5fr"
  const pressedFrets = displayStrings.filter((fret) => fret > 0);
  const lowestFret = Math.min(...pressedFrets);
  const baseFret = Math.max(...pressedFrets) > FRET_COUNT ? lowestFret : 1;

  // With more notes than fingers, the index finger bars the lowest fret
  const isBarre = pressedFrets.length > FINGER_COLORS.length;

  // Assign finger numbers: sort fretted strings by fret ASC, assign 1,2,3,4
  const frettedPositions = displayStrings
    .map((fret, idx) => ({ fret, idx }))
    .filter((x) => x.fret > 0)
    .sort((a, b) => a.fret - b.fret);

  const fingerMap = new Map<number, number>();
  let nextFinger = isBarre ? 1 : 0;
  frettedPositions.forEach(({ fret, idx }) => {
    // 0-indexed → maps to FINGER_COLORS
    fingerMap.set(idx, isBarre && fret === lowestFret ? 0 : nextFinger++);
  });

  const animValues = useRef(
    Array.from({ length: stringCount }, () => new Animated.Value(0))
  ).current;

  useEffect(() => {
    animValues.forEach((anim) => {
      anim.setValue(0);
      Animated.spring(anim, {
        toValue: 1,
        friction: 7,
        tension: 50,
        useNativeDriver: true,
      }).start();
    });
  }, [JSON.stringify(fingering)]);

  const BOARD_WIDTH = Math.min(width - 40, 340);
  const STRING_AREA_WIDTH = BOARD_WIDTH - BOARD_PADDING * 2;
  const stringSpacing = STRING_AREA_WIDTH / (stringCount - 1);

  return (
    <View style={styles.container}>
      {/* Fretboard grid */}
      <View style={[styles.board, { width: BOARD_WIDTH }]}>

        {/* Muted / Open indicators row (above grid) */}
        <View style={styles.indicatorRow}>
          {displayStrings.map((fret, idx) => {
            const x = BOARD_PADDING + idx * stringSpacing - 10;
            return (
              <View key={`ind-${idx}`} style={[styles.indicatorCell, { left: x }]}>
                {fret === -1 && (
                  <Text style={styles.mutedX}>✕</Text>
                )}
                {fret === 0 && (
                  <Text style={styles.openO}>○</Text>
                )}
              </View>
            );
          })}
        </View>

        {/* Nut */}
        <View style={[styles.nut, baseFret > 1 && styles.nutHidden]} />

        {/* Grid area */}
        <View style={[styles.grid, { height: FRET_HEIGHT * FRET_COUNT }]}>
          {rhythm && (
            <View style={styles.strumLayer} pointerEvents="none">
              <StrumLight strum={strum} height={FRET_HEIGHT * FRET_COUNT} />
            </View>
          )}

          {baseFret > 1 && <Text style={styles.baseFret}>{t.fret(baseFret)}</Text>}

          {/* Horizontal fret lines */}
          {Array.from({ length: FRET_COUNT + 1 }).map((_, i) => (
            <View
              key={`fret-${i}`}
              style={[
                styles.fretLine,
                { top: i * FRET_HEIGHT, width: STRING_AREA_WIDTH },
              ]}
            />
          ))}

          {/* Vertical string lines */}
          {displayStrings.map((_, idx) => (
            <View
              key={`str-${idx}`}
              style={[
                styles.stringLine,
                {
                  left: idx * stringSpacing,
                  height: FRET_HEIGHT * FRET_COUNT,
                },
              ]}
            />
          ))}

          {/* Finger dots */}
          {displayStrings.map((fret, idx) => {
            if (fret <= 0) return null;
            const fingerOrder = fingerMap.get(idx);
            if (fingerOrder === undefined) return null;
            const color = FINGER_COLORS[Math.min(fingerOrder, 3)];
            const textColor = FINGER_TEXT_COLORS[Math.min(fingerOrder, 3)];
            const dotX = idx * stringSpacing;
            const dotY = (fret - baseFret + 1) * FRET_HEIGHT - FRET_HEIGHT / 2;

            return (
              <Animated.View
                key={`dot-${idx}`}
                style={[
                  styles.fingerDotWrap,
                  {
                    left: dotX - 18,
                    top: dotY - 18,
                    opacity: animValues[idx],
                    transform: [
                      {
                        scale: animValues[idx].interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.3, 1],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <View style={[styles.fingerDot, { backgroundColor: color }]}>
                  <Text style={[styles.fingerNumber, { color: textColor }]}>
                    {fingerOrder + 1}
                  </Text>
                </View>
              </Animated.View>
            );
          })}
        </View>

        {/* String labels at bottom */}
        <View style={styles.stringLabelRow}>
          {displayNames.map((name, idx) => (
            <Text
              key={`name-${idx}`}
              style={[styles.stringLabel, { left: BOARD_PADDING + idx * stringSpacing - 8 }]}
            >
              {name}
            </Text>
          ))}
        </View>

        {rhythm && <StrumPattern
            rhythm={rhythm}
            activeSlot={strum?.slot ?? null}
            playbackRate={playbackRate}
          />}
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        {t.fingers.map((label, i) => (
          <View key={label} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: FINGER_COLORS[i] }]} />
            <Text style={styles.legendText}>{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  board: {
    backgroundColor: SURFACE,
    borderRadius: 16,
    paddingBottom: 10,
    borderWidth: 1,
    borderColor: '#2A2A42',
    overflow: 'hidden',
  },
  indicatorRow: {
    height: 32,
    position: 'relative',
    marginTop: 8,
  },
  indicatorCell: {
    position: 'absolute',
    width: 20,
    alignItems: 'center',
    top: 0,
  },
  mutedX: {
    fontFamily: 'Unbounded_700Bold',
    fontSize: 13,
    color: MUTED,
  },
  openO: {
    fontFamily: 'Unbounded_700Bold',
    fontSize: 16,
    color: MUTED,
  },
  nut: {
    height: 4,
    backgroundColor: '#9090C0',
    marginHorizontal: BOARD_PADDING,
    borderRadius: 2,
  },
  strumLayer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: -BOARD_PADDING,
    right: -BOARD_PADDING,
    overflow: 'hidden',
  },
  nutHidden: {
    backgroundColor: 'transparent',
  },
  baseFret: {
    position: 'absolute',
    right: -20,
    top: -18,
    fontFamily: 'Unbounded_700Bold',
    fontSize: 10,
    color: MUTED,
  },
  grid: {
    marginHorizontal: BOARD_PADDING,
    position: 'relative',
    marginTop: 0,
  },
  fretLine: {
    position: 'absolute',
    height: 1,
    backgroundColor: GRID_LINE,
    left: 0,
  },
  stringLine: {
    position: 'absolute',
    width: 1,
    backgroundColor: GRID_LINE,
    top: 0,
  },
  fingerDotWrap: {
    position: 'absolute',
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fingerDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fingerNumber: {
    fontFamily: 'Unbounded_800ExtraBold',
    fontSize: 14,
  },
  stringLabelRow: {
    position: 'relative',
    height: 22,
    marginTop: 6,
  },
  stringLabel: {
    position: 'absolute',
    fontFamily: 'Unbounded_700Bold',
    fontSize: 11,
    color: MUTED,
    width: 16,
    textAlign: 'center',
  },
  legend: {
    flexDirection: 'row',
    marginTop: 20,
    gap: 16,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontFamily: 'Unbounded_600SemiBold',
    fontSize: 11,
    color: MUTED,
  },
});
