import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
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
import { InstrumentSelector } from '../src/components/InstrumentSelector';
import { DifficultySelector } from '../src/components/DifficultySelector';
import { Instrument, Difficulty } from '../src/types';
import { api } from '../src/services/api';
import { useStore } from '../src/store/useStore';

const BG = '#0D0D14';
const SURFACE = '#181828';
const SURFACE2 = '#21213A';
const BORDER = '#2A2A42';
const LIME = '#C8FF00';
const PINK = '#FF2080';
const WHITE = '#FFFFFF';
const MUTED = '#7070A0';

export default function HomeScreen() {
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [instrument, setInstrument] = useState<Instrument>('guitar');
  const [difficulty, setDifficulty] = useState<Difficulty>('beginner');

  const { setCurrentSong, isLoading, setLoading, setError } = useStore();

  const handleGenerateChords = async () => {
    if (!youtubeUrl.trim()) {
      Alert.alert('Error', 'Please enter a YouTube URL');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const songData = await api.generateChords(youtubeUrl, instrument, difficulty);
      setCurrentSong(songData);
      router.push('/player');
    } catch (error: any) {
      Alert.alert(
        'Error',
        error.message || 'Failed to generate chords. Please check the URL and try again.'
      );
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
              <Text style={styles.subtitle}>Learn your favorite songs</Text>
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
            {/* YouTube URL */}
            <View style={styles.section}>
              <Text style={styles.label}>YouTube URL</Text>
              <View style={styles.inputWrapper}>
                <View style={styles.ytIcon}>
                  <Ionicons name="logo-youtube" size={20} color={WHITE} />
                </View>
                <TextInput
                  style={styles.input}
                  placeholder="youtube.com/watch?..."
                  placeholderTextColor={MUTED}
                  value={youtubeUrl}
                  onChangeText={setYoutubeUrl}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                />
              </View>
            </View>

            {/* Instrument Selector */}
            <InstrumentSelector selected={instrument} onSelect={setInstrument} />

            {/* Difficulty Selector */}
            <DifficultySelector selected={difficulty} onSelect={setDifficulty} />

            {/* Generate Button */}
            <TouchableOpacity
              style={[styles.generateButton, isLoading && styles.generateButtonDisabled]}
              onPress={handleGenerateChords}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              {isLoading ? (
                <>
                  <ActivityIndicator color={BG} size="small" />
                  <Text style={styles.generateButtonText}>Listening to the song...</Text>
                </>
              ) : (
                <>
                  <Ionicons name="musical-note" size={18} color={BG} />
                  <Text style={styles.generateButtonText}>Generate Chords</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 28,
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
    padding: 20,
    borderWidth: 1,
    borderColor: BORDER,
  },
  section: {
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
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: SURFACE2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    paddingHorizontal: 14,
    height: 52,
  },
  ytIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#FF0000',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontFamily: 'Unbounded_400Regular',
    fontSize: 12,
    color: WHITE,
  },
  generateButton: {
    backgroundColor: LIME,
    borderRadius: 14,
    height: 56,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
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
