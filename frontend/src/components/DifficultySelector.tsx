import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Difficulty } from '../types';

const SURFACE2 = '#21213A';
const BORDER = '#2A2A42';
const PINK = '#FF2080';
const WHITE = '#FFFFFF';
const MUTED = '#7070A0';

interface Props {
  selected: Difficulty;
  onSelect: (difficulty: Difficulty) => void;
}

const difficulties: { value: Difficulty; label: string; activeColor: string }[] = [
  { value: 'beginner', label: 'Beginner', activeColor: PINK },
  { value: 'intermediate', label: 'Intermediate', activeColor: '#FF9500' },
  { value: 'advanced', label: 'Advanced', activeColor: '#00F0C8' },
];

export const DifficultySelector: React.FC<Props> = ({ selected, onSelect }) => {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Difficulty</Text>
      <View style={styles.options}>
        {difficulties.map((item) => {
          const isSelected = selected === item.value;
          return (
            <TouchableOpacity
              key={item.value}
              style={[
                styles.option,
                isSelected && { backgroundColor: item.activeColor, borderColor: item.activeColor },
              ]}
              onPress={() => onSelect(item.value)}
              activeOpacity={0.75}
            >
              <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  label: {
    fontFamily: 'Unbounded_700Bold',
    fontSize: 10,
    color: MUTED,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  options: {
    flexDirection: 'row',
    gap: 10,
  },
  option: {
    flex: 1,
    backgroundColor: SURFACE2,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: BORDER,
  },
  optionText: {
    fontFamily: 'Unbounded_600SemiBold',
    fontSize: 11,
    color: MUTED,
  },
  optionTextSelected: {
    color: '#0D0D14',
  },
});
