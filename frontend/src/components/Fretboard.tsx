import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';
import { Instrument } from '../types';

interface Props {
  instrument: Instrument;
  fingering: number[]; // Array of fret numbers for each string
  chordName: string;
}

const { width } = Dimensions.get('window');
const FRET_COUNT = 5; // Show first 5 frets
const FRETBOARD_WIDTH = Math.min(width - 40, 380);

// Soft, pleasant colors for each finger position
const FINGER_COLORS = [
  '#ef4444', // Red - index finger
  '#f59e0b', // Orange - middle finger
  '#10b981', // Green - ring finger
  '#3b82f6', // Blue - pinky finger
  '#8b5cf6', // Purple - thumb (for bass)
  '#ec4899', // Pink - alternative
];

export const Fretboard: React.FC<Props> = ({ instrument, fingering, chordName }) => {
  // Correct string count based on instrument
  const stringCount = instrument === 'guitar' ? 6 : 4; // ukulele and bass both have 4 strings
  
  // Take only the correct number of strings from fingering array
  const strings = fingering.slice(0, stringCount);

  const animatedValues = useRef(
    strings.map(() => new Animated.Value(0))
  ).current;

  // String names for display (top to bottom as displayed)
  const stringNames = {
    guitar: ['e', 'B', 'G', 'D', 'A', 'E'], // High to low
    ukulele: ['A', 'E', 'C', 'G'], // High to low
    bass: ['G', 'D', 'A', 'E'], // High to low
  };

  const names = stringNames[instrument];

  // Animate finger markers when fingering changes
  useEffect(() => {
    animatedValues.forEach((anim) => {
      anim.setValue(0);
      Animated.spring(anim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }).start();
    });
  }, [JSON.stringify(fingering)]);

  const stringSpacing = (FRETBOARD_WIDTH - 40) / (stringCount - 1);
  const fretHeight = 50;

  return (
    <View style={styles.container}>
      {/* Chord Name */}
      <Text style={styles.chordName}>{chordName}</Text>

      {/* Fretboard Container */}
      <View style={[styles.fretboardWrapper, { width: FRETBOARD_WIDTH }]}>
        {/* Nut (thick top border) */}
        <View style={styles.nut} />

        {/* Main Fretboard */}
        <View style={styles.fretboard}>
          {/* Frets (horizontal lines) */}
          {Array.from({ length: FRET_COUNT }).map((_, fretIndex) => (
            <View
              key={`fret-${fretIndex}`}
              style={[styles.fretSpace, { height: fretHeight }]}
            >
              {/* Fret wire */}
              <View style={styles.fretWire} />
              
              {/* Fret number on the side */}
              <Text style={styles.fretNumber}>{fretIndex + 1}</Text>
            </View>
          ))}

          {/* Strings (vertical lines) */}
          {strings.map((fret, stringIndex) => {
            const stringPosition = 20 + stringIndex * stringSpacing;
            // String thickness varies (thicker for lower strings)
            const stringThickness = stringCount === 6 
              ? (stringIndex < 2 ? 1.5 : stringIndex < 4 ? 2 : 2.5)
              : (stringIndex < 2 ? 1.5 : 2);

            return (
              <React.Fragment key={`string-${stringIndex}`}>
                {/* String line */}
                <View
                  style={[
                    styles.string,
                    {
                      left: stringPosition,
                      height: fretHeight * FRET_COUNT + 4,
                      width: stringThickness,
                    },
                  ]}
                />

                {/* String name at top */}
                <Text
                  style={[
                    styles.stringLabel,
                    { left: stringPosition - 6 },
                  ]}
                >
                  {names[stringIndex]}
                </Text>

                {/* Finger marker or open/muted indicator */}
                {fret >= 0 && (
                  <Animated.View
                    style={[
                      styles.fingerMarkerContainer,
                      {
                        left: stringPosition - 16,
                        top: fret === 0 ? -38 : fretHeight * fret - fretHeight / 2 + 4,
                        opacity: animatedValues[stringIndex],
                        transform: [
                          {
                            scale: animatedValues[stringIndex].interpolate({
                              inputRange: [0, 1],
                              outputRange: [0.3, 1],
                            }),
                          },
                        ],
                      },
                    ]}
                  >
                    {fret === 0 ? (
                      // Open string indicator
                      <View style={styles.openStringMarker}>
                        <Text style={styles.openStringText}>○</Text>
                      </View>
                    ) : (
                      // Fretted note with color
                      <View
                        style={[
                          styles.fingerDot,
                          { backgroundColor: FINGER_COLORS[stringIndex % FINGER_COLORS.length] },
                        ]}
                      >
                        <View style={styles.fingerDotHighlight} />
                      </View>
                    )}
                  </Animated.View>
                )}

                {/* Muted string indicator */}
                {fret === -1 && (
                  <View style={[styles.mutedMarker, { left: stringPosition - 10 }]}>
                    <Text style={styles.mutedText}>✕</Text>
                  </View>
                )}
              </React.Fragment>
            );
          })}

          {/* Fret markers (dots for 3rd and 5th frets) */}
          <View style={[styles.fretMarkerDot, { top: fretHeight * 3 - fretHeight / 2 }]} />
          <View style={[styles.fretMarkerDot, { top: fretHeight * 5 - fretHeight / 2 }]} />
        </View>
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: FINGER_COLORS[0] }]} />
          <Text style={styles.legendText}>Index</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: FINGER_COLORS[1] }]} />
          <Text style={styles.legendText}>Middle</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: FINGER_COLORS[2] }]} />
          <Text style={styles.legendText}>Ring</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: FINGER_COLORS[3] }]} />
          <Text style={styles.legendText}>Pinky</Text>
        </View>
      </View>
    </View>
  );
};

  return (
    <View style={styles.container}>
      {/* Chord Name */}
      <Text style={styles.chordName}>{chordName}</Text>

      {/* Fretboard */}
      <View style={[styles.fretboard, { width: FRETBOARD_WIDTH }]}>
        {/* Nut (top border) */}
        <View style={styles.nut} />

        {/* Frets */}
        {Array.from({ length: FRET_COUNT }).map((_, fretIndex) => (
          <View
            key={`fret-${fretIndex}`}
            style={[styles.fret, { height: fretHeight }]}
          >
            {/* Fret number */}
            <Text style={styles.fretNumber}>{fretIndex + 1}</Text>

            {/* Fret line */}
            <View style={styles.fretLine} />
          </View>
        ))}

        {/* Strings (vertical lines) */}
        {strings.map((fret, stringIndex) => {
          const stringPosition = stringSpacing * (stringIndex + 1);

          return (
            <View
              key={`string-${stringIndex}`}
              style={[
                styles.string,
                {
                  left: stringPosition,
                  height: fretHeight * FRET_COUNT,
                },
              ]}
            >
              {/* String name label at top */}
              <Text style={styles.stringLabel}>{names[stringIndex]}</Text>

              {/* Finger marker */}
              {fret >= 0 && (
                <Animated.View
                  style={[
                    styles.fingerMarker,
                    {
                      top: fret === 0 ? -15 : fretHeight * fret - fretHeight / 2 - 15,
                      transform: [
                        {
                          scale: animatedValues[stringIndex],
                        },
                      ],
                    },
                  ]}
                >
                  {fret === 0 ? (
                    <Text style={styles.openString}>O</Text>
                  ) : (
                    <View style={styles.fingerDot} />
                  )}
                </Animated.View>
              )}

              {/* Muted string indicator */}
              {fret === -1 && (
                <View style={styles.mutedMarker}>
                  <Text style={styles.mutedText}>X</Text>
                </View>
              )}
            </View>
          );
        })}
      </View>

      {/* Instructions */}
      <Text style={styles.instructions}>
        Follow the colored dots to place your fingers
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  chordName: {
    fontSize: 36,
    fontWeight: '800',
    color: '#1f2937',
    marginBottom: 20,
    letterSpacing: 1,
  },
  fretboardWrapper: {
    backgroundColor: '#d4a574', // Wood color
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  nut: {
    height: 6,
    backgroundColor: '#1f2937',
    borderRadius: 2,
    marginBottom: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
  },
  fretboard: {
    position: 'relative',
    backgroundColor: '#c49a6c', // Slightly darker wood
    borderRadius: 8,
    paddingTop: 30,
  },
  fretSpace: {
    width: '100%',
    position: 'relative',
    justifyContent: 'flex-end',
  },
  fretWire: {
    height: 3,
    backgroundColor: '#9ca3af',
    position: 'absolute',
    bottom: 0,
    width: '100%',
    borderRadius: 1,
  },
  fretNumber: {
    position: 'absolute',
    right: -28,
    top: '50%',
    marginTop: -10,
    fontSize: 13,
    fontWeight: '700',
    color: '#4b5563',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  string: {
    position: 'absolute',
    backgroundColor: '#d4d4d8',
    top: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1,
    borderRadius: 1,
  },
  stringLabel: {
    position: 'absolute',
    top: 2,
    fontSize: 13,
    fontWeight: '700',
    color: '#1f2937',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fingerMarkerContainer: {
    position: 'absolute',
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fingerDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fingerDotHighlight: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    position: 'absolute',
    top: 6,
    left: 8,
  },
  openStringMarker: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  openStringText: {
    fontSize: 26,
    fontWeight: '700',
    color: '#10b981',
  },
  mutedMarker: {
    position: 'absolute',
    top: -32,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mutedText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#ef4444',
  },
  fretMarkerDot: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
    opacity: 0.3,
    left: '50%',
    marginLeft: -4,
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
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#fff',
  },
  legendText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
  },
});
