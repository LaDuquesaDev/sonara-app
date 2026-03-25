import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Instrument } from '../types';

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
      <Text style={styles.label}>Select Instrument</Text>
      <View style={styles.options}>
        {instruments.map((instrument) => (
          <TouchableOpacity
            key={instrument.value}
            style={[
              styles.option,
              selected === instrument.value && styles.optionSelected,
            ]}
            onPress={() => onSelect(instrument.value)}
            activeOpacity={0.7}
          >
            <Ionicons
              name={instrument.icon}
              size={32}
              color={selected === instrument.value ? '#fff' : '#6366f1'}
            />
            <Text
              style={[
                styles.optionText,
                selected === instrument.value && styles.optionTextSelected,
              ]}
            >
              {instrument.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  options: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  option: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  optionSelected: {
    backgroundColor: '#6366f1',
    borderColor: '#4f46e5',
  },
  optionText: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '600',
    color: '#6366f1',
  },
  optionTextSelected: {
    color: '#fff',
  },
});