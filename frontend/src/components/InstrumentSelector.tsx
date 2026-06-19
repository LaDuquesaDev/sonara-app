import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Instrument } from '../types';

const SURFACE = '#181828';
const SURFACE2 = '#21213A';
const BORDER = '#2A2A42';
const LIME = '#C8FF00';
const WHITE = '#FFFFFF';
const MUTED = '#7070A0';
const BG = '#0D0D14';

interface Props {
  selected: Instrument;
  onSelect: (instrument: Instrument) => void;
}

const instruments: { value: Instrument; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: 'guitar', label: 'Guitar', icon: 'musical-notes' },
  { value: 'ukulele', label: 'Ukulele', icon: 'radio' },
  { value: 'bass', label: 'Bass', icon: 'headset' },
];

export const InstrumentSelector: React.FC<Props> = ({ selected, onSelect }) => {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Instrument</Text>
      <View style={styles.options}>
        {instruments.map((item) => {
          const isSelected = selected === item.value;
          return (
            <TouchableOpacity
              key={item.value}
              style={[styles.option, isSelected && styles.optionSelected]}
              onPress={() => onSelect(item.value)}
              activeOpacity={0.75}
            >
              <Ionicons
                name={item.icon}
                size={26}
                color={isSelected ? BG : MUTED}
              />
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
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: BORDER,
    gap: 6,
  },
  optionSelected: {
    backgroundColor: LIME,
    borderColor: LIME,
  },
  optionText: {
    fontFamily: 'Unbounded_600SemiBold',
    fontSize: 11,
    color: MUTED,
  },
  optionTextSelected: {
    color: BG,
  },
});
