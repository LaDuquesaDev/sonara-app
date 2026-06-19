import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Audio } from 'expo-av';
import { useStore } from '../src/store/useStore';
import { Fretboard } from '../src/components/Fretboard';
import { StrummingPattern } from '../src/components/StrummingPattern';
import { api, API_URL } from '../src/services/api';
import { Instrument } from '../src/types';

export default function PlayerScreen() {
  const { currentSong, addFavorite } = useStore();
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState('Downloading audio...');
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const positionInterval = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!currentSong) {
      router.replace('/');
      return;
    }

    loadAudio();

    return () => {
      if (sound) {
        sound.unloadAsync();
      }
      if (positionInterval.current) {
        clearInterval(positionInterval.current);
      }
    };
  }, [currentSong]);

  const loadAudio = async () => {
    try {
      setLoading(true);
      setLoadingMessage('Downloading audio...');

      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      });

      // This call blocks until the backend downloads the full audio file (~5-15s)
      const response = await fetch(`${API_URL}/api/audio/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ video_id: currentSong.video_id }),
      });

      if (!response.ok) throw new Error('Failed to get audio stream');

      const data = await response.json();

      setLoadingMessage('Preparing player...');

      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: data.audio_url },
        { shouldPlay: false },
        onPlaybackStatusUpdate
      );

      setSound(newSound);
      setDuration(data.duration || 0);
      setLoading(false);
    } catch (error) {
      console.error('Audio load error:', error);
      Alert.alert('Error', 'Failed to load audio. Please try again.');
      setLoading(false);
    }
  };

  const onPlaybackStatusUpdate = (status: any) => {
    if (status.isLoaded) {
      if (status.isPlaying) {
        setPlaying(true);
        setCurrentTime(status.positionMillis / 1000);
      } else {
        setPlaying(false);
      }

      if (status.didJustFinish) {
        setPlaying(false);
        setCurrentTime(0);
        sound?.setPositionAsync(0);
      }
    }
  };

  const togglePlayPause = async () => {
    if (!sound || loading) return;

    try {
      if (playing) {
        await sound.pauseAsync();
      } else {
        await sound.playAsync();
      }
    } catch (error) {
      console.error('Playback error:', error);
    }
  };

  const handleSaveToFavorites = async () => {
    if (!currentSong || isSaved) return;

    setIsSaving(true);
    try {
      const favorite = await api.addFavorite({
        youtube_url: `https://www.youtube.com/watch?v=${currentSong.video_id}`,
        video_title: currentSong.video_title,
        thumbnail_url: currentSong.thumbnail_url,
        instrument: currentSong.instrument,
        difficulty: currentSong.difficulty,
        chords: currentSong.chords,
      });
      
      addFavorite(favorite);
      setIsSaved(true);
      Alert.alert('Success', 'Song saved to favorites!');
    } catch (error) {
      Alert.alert('Error', 'Failed to save to favorites');
    } finally {
      setIsSaving(false);
    }
  };

  const currentChordIndex = currentSong?.chords.findIndex((chord, index) => {
    const nextChord = currentSong.chords[index + 1];
    return currentTime >= chord.timestamp && 
           (!nextChord || currentTime < nextChord.timestamp);
  }) ?? 0;

  const currentChord = currentSong?.chords[currentChordIndex] || currentSong?.chords[0];

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!currentSong) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366f1" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#1f2937" />
          </TouchableOpacity>
          <View style={styles.headerInfo}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {currentSong.video_title}
            </Text>
            <Text style={styles.headerSubtitle}>{currentSong.artist}</Text>
          </View>
          <TouchableOpacity
            style={[styles.saveButton, (isSaved || isSaving) && styles.saveButtonDisabled]}
            onPress={handleSaveToFavorites}
            disabled={isSaved || isSaving}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color="#6366f1" />
            ) : (
              <Ionicons name={isSaved ? 'heart' : 'heart-outline'} size={24} color={isSaved ? '#ef4444' : '#6366f1'} />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.controls}>
          <TouchableOpacity
            style={[styles.playButton, loading && styles.playButtonDisabled]}
            onPress={togglePlayPause}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="large" />
            ) : (
              <Ionicons name={playing ? 'pause' : 'play'} size={48} color="#fff" />
            )}
          </TouchableOpacity>
          <Text style={styles.controlHint}>
            {loading ? loadingMessage : playing ? 'Playing - Follow along!' : 'Tap to start learning'}
          </Text>
        </View>

        <View style={styles.progressInfo}>
          <Text style={styles.progressText}>
            Chord {currentChordIndex + 1} of {currentSong.chords.length}
          </Text>
          <Text style={styles.timeText}>
            {formatTime(currentTime)} / {formatTime(duration)}
          </Text>
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {currentChord && (
            <View style={styles.fretboardContainer}>
              <Fretboard
                instrument={currentSong.instrument as Instrument}
                fingering={currentChord.fingering || []}
                chordName={currentChord.chord}
              />
              
              <StrummingPattern
                pattern={currentChord.strumming || '↓'}
                isActive={playing}
              />

              {currentChord.lyric && (
                <Text style={styles.lyricText}>{currentChord.lyric}</Text>
              )}
            </View>
          )}
        </ScrollView>
      </View>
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
    paddingHorizontal: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    gap: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1f2937',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  saveButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  controls: {
    alignItems: 'center',
    marginVertical: 16,
  },
  playButton: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#6366f1',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  playButtonDisabled: {
    backgroundColor: '#9ca3af',
    shadowColor: '#9ca3af',
  },
  controlHint: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  progressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 16,
  },
  progressText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  timeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  scrollView: {
    flex: 1,
  },
  fretboardContainer: {
    paddingBottom: 24,
  },
  lyricText: {
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    color: '#4b5563',
    marginTop: 16,
    fontStyle: 'italic',
  },
});
