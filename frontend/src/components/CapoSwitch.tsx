import React from 'react';
import { View, Text, Switch, StyleSheet } from 'react-native';
import { useTexts } from '../i18n';

const BORDER = '#2A2A42';
const PINK = '#FF2080';
const WHITE = '#FFFFFF';
const MUTED = '#7070A0';

interface Props {
  hasCapo: boolean;
  onChange: (hasCapo: boolean) => void;
}

export const CapoSwitch: React.FC<Props> = ({ hasCapo, onChange }) => {
  const t = useTexts();
  return (
    <View style={styles.container}>
      <View style={styles.texts}>
        <Text style={styles.title}>{t.hasCapo}</Text>
        <Text style={styles.hint}>
          {hasCapo ? t.hasCapoOn : t.hasCapoOff}
        </Text>
      </View>
      <Switch
        value={hasCapo}
        onValueChange={onChange}
        trackColor={{ false: BORDER, true: PINK }}
        thumbColor={WHITE}
        ios_backgroundColor={BORDER}
        accessibilityLabel={t.hasCapo}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  texts: {
    flex: 1,
  },
  title: {
    fontFamily: 'Unbounded_600SemiBold',
    fontSize: 12,
    color: WHITE,
  },
  hint: {
    fontFamily: 'Unbounded_400Regular',
    fontSize: 10,
    lineHeight: 15,
    color: MUTED,
    marginTop: 4,
  },
});
