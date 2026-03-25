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
      console.error('Error generating chords:', error);
      Alert.alert(
        'Error',
        error.message || 'Failed to generate chords. Please check the URL and try again.'
      );
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const navigateToFavorites = () => {
    router.push('/favorites');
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
              <Text style={styles.title}>Music Covers</Text>
              <Text style={styles.subtitle}>Learn your favorite songs</Text>
            </View>
            <TouchableOpacity
              style={styles.favoritesButton}
              onPress={navigateToFavorites}
            >
              <Ionicons name="heart" size={24} color="#6366f1" />
            </TouchableOpacity>
          </View>

          {/* Main Card */}
          <View style={styles.card}>
            {/* YouTube URL Input */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>YouTube URL</Text>
              <View style={styles.inputWrapper}>
                <Ionicons
                  name="logo-youtube"
                  size={24}
                  color="#ef4444"
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="https://www.youtube.com/watch?v=..."
                  placeholderTextColor="#9ca3af"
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
              style={[
                styles.generateButton,
                isLoading && styles.generateButtonDisabled,
              ]}
              onPress={handleGenerateChords}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Ionicons name="musical-notes" size={20} color="#fff" />
                  <Text style={styles.generateButtonText}>Generate Chords</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Info Section */}
          <View style={styles.infoSection}>
            <View style={styles.infoItem}>
              <View style={styles.infoIconContainer}>
                <Ionicons name="search" size={20} color="#6366f1" />
              </View>
              <Text style={styles.infoText}>Paste any YouTube song link</Text>
            </View>
            <View style={styles.infoItem}>
              <View style={styles.infoIconContainer}>
                <Ionicons name="musical-note" size={20} color="#6366f1" />
              </View>
              <Text style={styles.infoText}>Get chords for your instrument</Text>
            </View>
            <View style={styles.infoItem}>
              <View style={styles.infoIconContainer}>
                <Ionicons name="play" size={20} color="#6366f1" />
              </View>
              <Text style={styles.infoText}>Play along with synchronized chords</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1f2937',
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 4,
  },
  favoritesButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  inputContainer: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    paddingHorizontal: 16,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    height: 50,
    fontSize: 16,
    color: '#1f2937',
  },
  generateButton: {
    backgroundColor: '#6366f1',
    borderRadius: 12,
    height: 56,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  generateButtonDisabled: {
    opacity: 0.6,
  },
  generateButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  infoSection: {
    marginTop: 32,
    gap: 16,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ede9fe',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoText: {
    flex: 1,
    fontSize: 15,
    color: '#4b5563',
  },
});