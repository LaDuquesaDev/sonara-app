import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { SongPicker } from '../src/components/SongPicker';
import { useRecentSongs } from '../src/hooks/useRecentSongs';
import { InstrumentSelector } from '../src/components/InstrumentSelector';
import { DifficultySelector } from '../src/components/DifficultySelector';
import { CapoSwitch } from '../src/components/CapoSwitch';
import { useHasCapo } from '../src/hooks/useHasCapo';
import { Instrument, Difficulty, SongResult } from '../src/types';
import { api } from '../src/services/api';
import { useTexts } from '../src/i18n';
import { useStore } from '../src/store/useStore';

const BG = '#0D0D14';
const SURFACE = '#181828';
const BORDER = '#2A2A42';
const LIME = '#C8FF00';
const PINK = '#FF2080';
const WHITE = '#FFFFFF';
const MUTED = '#7070A0';

export default function HomeScreen() {
  const t = useTexts();
  const [song, setSong] = useState<SongResult | null>(null);
  const { recents, addRecent } = useRecentSongs();
  const [instrument, setInstrument] = useState<Instrument>('guitar');
  const [difficulty, setDifficulty] = useState<Difficulty>('beginner');
  const { hasCapo, changeHasCapo } = useHasCapo();

  const { setCurrentSong, isLoading, setLoading, setError } = useStore();

  const handleGenerateChords = async () => {
    if (!song) return;

    setLoading(true);
    setError(null);

    try {
      const songData = await api.generateChords(
        `https://www.youtube.com/watch?v=${song.video_id}`,
        instrument,
        difficulty,
        hasCapo
      );
      addRecent(song);
      setCurrentSong(songData);
      router.push('/player');
    } catch (error: any) {
      Alert.alert(t.error, t.generateErrors[error.message] ?? t.generateError);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.titleWhite}>Music</Text>
              <Text style={styles.titleLime}>Covers</Text>
              <Text style={styles.subtitle}>{t.tagline}</Text>
            </View>
            <TouchableOpacity
              style={styles.favoritesButton}
              onPress={() => router.push('/favorites')}
              activeOpacity={0.8}
            >
              <Ionicons name="heart" size={22} color={WHITE} />
            </TouchableOpacity>
          </View>

          {/* Card */}
          <View style={styles.card}>
            <SongPicker selected={song} onSelect={setSong} recents={recents} />

            {/* Instrument Selector */}
            <InstrumentSelector selected={instrument} onSelect={setInstrument} />

            {/* Difficulty Selector */}
            <DifficultySelector selected={difficulty} onSelect={setDifficulty} />

            {/* Only beginner songs are arranged for a capo */}
            {difficulty === 'beginner' && instrument !== 'bass' && (
              <CapoSwitch hasCapo={hasCapo} onChange={changeHasCapo} />
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      {/* Always in sight, however long the list of songs is */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.generateButton, (isLoading || !song) && styles.generateButtonDisabled]}
          onPress={handleGenerateChords}
          disabled={isLoading || !song}
          activeOpacity={0.85}
        >
          {isLoading ? (
            <>
              <ActivityIndicator color={BG} size="small" />
              <Text style={styles.generateButtonText}>{t.generating}</Text>
            </>
          ) : (
            <>
              <Ionicons name="musical-note" size={18} color={BG} />
              <Text style={styles.generateButtonText}>{t.generate}</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: BG,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 18,
  },
  titleWhite: {
    fontFamily: 'Unbounded_800ExtraBold',
    fontSize: 34,
    color: WHITE,
    lineHeight: 40,
  },
  titleLime: {
    fontFamily: 'Unbounded_800ExtraBold',
    fontSize: 34,
    color: LIME,
    lineHeight: 40,
  },
  subtitle: {
    fontFamily: 'Unbounded_400Regular',
    fontSize: 12,
    color: MUTED,
    marginTop: 8,
    letterSpacing: 0.2,
  },
  favoritesButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: PINK,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  card: {
    backgroundColor: SURFACE,
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 18,
    borderWidth: 1,
    borderColor: BORDER,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  generateButton: {
    backgroundColor: LIME,
    borderRadius: 14,
    height: 56,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    shadowColor: LIME,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  generateButtonDisabled: {
    opacity: 0.6,
  },
  generateButtonText: {
    fontFamily: 'Unbounded_700Bold',
    fontSize: 15,
    color: BG,
  },
});
