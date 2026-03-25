import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';

interface Props {
  pattern: string;
  isActive: boolean;
}

export const StrummingPattern: React.FC<Props> = ({ pattern, isActive }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    if (isActive) {
      Animated.parallel([
        Animated.sequence([
          Animated.timing(scaleAnim, {
            toValue: 1.3,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.timing(opacityAnim, {
        toValue: 0.5,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [isActive]);

  const parsePattern = (pattern: string): string[] => {
    return pattern.split('').filter(c => c === '↓' || c === '↑');
  };

  const arrows = parsePattern(pattern || '↓');

  return (
    <Animated.View style={[styles.container, { opacity: opacityAnim }]}>
      <Text style={styles.label}>Strumming</Text>
      <View style={styles.arrowContainer}>
        {arrows.map((arrow, index) => (
          <Animated.View
            key={index}
            style={[
              styles.arrow,
              isActive && { transform: [{ scale: scaleAnim }] },
            ]}
          >
            <Text style={[
              styles.arrowText,
              arrow === '↓' ? styles.downArrow : styles.upArrow,
              isActive && styles.arrowActive,
            ]}>
              {arrow}
            </Text>
          </Animated.View>
        ))}
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6b7280',
    marginBottom: 8,
    textAlign: 'center',
  },
  arrowContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  arrow: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  arrowText: {
    fontSize: 32,
    fontWeight: '700',
  },
  downArrow: {
    color: '#3b82f6',
  },
  upArrow: {
    color: '#10b981',
  },
  arrowActive: {
    textShadowColor: 'rgba(99, 102, 241, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
});
