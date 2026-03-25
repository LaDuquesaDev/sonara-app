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
const FRETBOARD_WIDTH = Math.min(width - 64, 400);

export const Fretboard: React.FC<Props> = ({ instrument, fingering, chordName }) => {
  const animatedValues = useRef(
    fingering.map(() => new Animated.Value(0))
  ).current;

  // Number of strings based on instrument
  const stringCount = instrument === 'guitar' ? 6 : 4;
  const strings = fingering.slice(0, stringCount);

  // String names for display
  const stringNames = {
    guitar: ['E', 'A', 'D', 'G', 'B', 'e'],
    ukulele: ['G', 'C', 'E', 'A'],
    bass: ['E', 'A', 'D', 'G'],
  };

  const names = stringNames[instrument];

  // Animate finger markers when fingering changes
  useEffect(() => {
    animatedValues.forEach((anim, index) => {
      Animated.sequence([
        Animated.timing(anim, {
          toValue: 0.5,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.spring(anim, {
          toValue: 1,
          friction: 5,
          useNativeDriver: true,
        }),
      ]).start();
    });
  }, [fingering]);

  const stringSpacing = FRETBOARD_WIDTH / (stringCount + 1);
  const fretHeight = 60;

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
    paddingVertical: 20,
  },
  chordName: {
    fontSize: 32,
    fontWeight: '700',
    color: '#6366f1',
    marginBottom: 16,
  },
  fretboard: {
    backgroundColor: '#f3e5d5',
    borderRadius: 12,
    padding: 16,
    position: 'relative',
  },
  nut: {
    height: 4,
    backgroundColor: '#1f2937',
    marginBottom: 4,
    borderRadius: 2,
  },
  fret: {
    width: '100%',
    position: 'relative',
  },
  fretLine: {
    height: 2,
    backgroundColor: '#9ca3af',
    position: 'absolute',
    bottom: 0,
    width: '100%',
  },
  fretNumber: {
    position: 'absolute',
    right: -30,
    top: '50%',
    transform: [{ translateY: -8 }],
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  string: {
    position: 'absolute',
    width: 2,
    backgroundColor: '#4b5563',
    top: 0,
  },
  stringLabel: {
    position: 'absolute',
    top: -25,
    left: '50%',
    transform: [{ translateX: -6 }],
    fontSize: 12,
    fontWeight: '700',
    color: '#1f2937',
  },
  fingerMarker: {
    position: 'absolute',
    left: '50%',
    transform: [{ translateX: -15 }],
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fingerDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#6366f1',
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 5,
  },
  openString: {
    fontSize: 20,
    fontWeight: '700',
    color: '#10b981',
  },
  mutedMarker: {
    position: 'absolute',
    top: -25,
    left: '50%',
    transform: [{ translateX: -10 }],
  },
  mutedText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ef4444',
  },
  instructions: {
    marginTop: 16,
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
});
