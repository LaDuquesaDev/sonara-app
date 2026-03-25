import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated } from 'react-native';
import { ChordLine } from '../types';

interface Props {
  chords: ChordLine[];
  currentTime: number;
}

export const ChordDisplay: React.FC<Props> = ({ chords, currentTime }) => {
  const scrollViewRef = useRef<ScrollView>(null);
  const animatedValues = useRef(chords.map(() => new Animated.Value(1))).current;

  // Find current chord index based on time
  const currentChordIndex = chords.findIndex((chord, index) => {
    const nextChord = chords[index + 1];
    return currentTime >= chord.timestamp && 
           (!nextChord || currentTime < nextChord.timestamp);
  });

  useEffect(() => {
    // Animate current chord
    animatedValues.forEach((value, index) => {
      Animated.timing(value, {
        toValue: index === currentChordIndex ? 1.2 : 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    });

    // Auto-scroll to current chord
    if (currentChordIndex >= 0 && scrollViewRef.current) {
      scrollViewRef.current.scrollTo({
        y: currentChordIndex * 80,
        animated: true,
      });
    }
  }, [currentChordIndex]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Chords & Lyrics</Text>
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {chords.map((chordLine, index) => {
          const isActive = index === currentChordIndex;
          return (
            <Animated.View
              key={index}
              style={[
                styles.chordLine,
                isActive && styles.chordLineActive,
                { transform: [{ scale: animatedValues[index] }] },
              ]}
            >
              <View style={styles.chordHeader}>
                <Text style={[styles.chord, isActive && styles.chordActive]}>
                  {chordLine.chord}
                </Text>
                <Text style={styles.timestamp}>
                  {formatTime(chordLine.timestamp)}
                </Text>
              </View>
              {chordLine.lyric && (
                <Text style={[styles.lyric, isActive && styles.lyricActive]}>
                  {chordLine.lyric}
                </Text>
              )}
            </Animated.View>
          );
        })}
      </ScrollView>
    </View>
  );
};

const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginTop: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 16,
  },
  scrollView: {
    flex: 1,
  },
  chordLine: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  chordLineActive: {
    backgroundColor: '#ede9fe',
    borderColor: '#6366f1',
  },
  chordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  chord: {
    fontSize: 24,
    fontWeight: '700',
    color: '#4b5563',
  },
  chordActive: {
    color: '#6366f1',
  },
  timestamp: {
    fontSize: 12,
    color: '#9ca3af',
    fontWeight: '600',
  },
  lyric: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  lyricActive: {
    color: '#4b5563',
    fontWeight: '600',
  },
});