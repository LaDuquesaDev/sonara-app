import React, { useState, useEffect } from 'react';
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
import { api, API_URL } from '../src/services/api';
import { Instrument } from '../src/types';

const BG = '#0D0D14';
const SURFACE = '#181828';
const BORDER = '#2A2A42';
const LIME = '#C8FF00';
const PINK = '#FF2080';
const WHITE = '#FFFFFF';
const MUTED = '#7070A0';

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

  useEffect(() => {
    if (!currentSong) {
      router.replace('/');
      return;
    }
    loadAudio();
    return () => {
      if (sound) sound.unloadAsync();
    };
  }, [currentSong]);

  const loadAudio = async () => {
    if (!currentSong) return;
    try {
      setLoading(true);
      setLoadingMessage('Downloading audio...');

      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      });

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
        (status: any) => {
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
              newSound.setPositionAsync(0);
            }
          }
        }
      );

      setSound(newSound);
      setDuration(data.duration || 0);
      setLoading(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to load audio. Please try again.');
      setLoading(false);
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
      // ignore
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
      Alert.alert('Saved!', 'Song added to favorites.');
    } catch {
      Alert.alert('Error', 'Failed to save to favorites');
    } finally {
      setIsSaving(false);
    }
  };

  const currentChordIndex = currentSong?.chords.findIndex((chord, index) => {
    const nextChord = currentSong.chords[index + 1];
    return currentTime >= chord.timestamp && (!nextChord || currentTime < nextChord.timestamp);
  }) ?? 0;

  const currentChord = currentSong?.chords[Math.max(0, currentChordIndex)] || currentSong?.chords[0];

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  if (!currentSong) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={LIME} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()} activeOpacity={0.8}>
            <Ionicons name="arrow-back" size={20} color={WHITE} />
          </TouchableOpacity>
          <View style={styles.headerInfo}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {currentSong.video_title}
            </Text>
            <Text style={styles.headerArtist} numberOfLines={1}>
              {currentSong.artist}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.iconBtn, styles.heartBtn, (isSaved || isSaving) && styles.disabledBtn]}
            onPress={handleSaveToFavorites}
            disabled={isSaved || isSaving}
            activeOpacity={0.8}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color={WHITE} />
            ) : (
              <Ionicons name={isSaved ? 'heart' : 'heart-outline'} size={20} color={WHITE} />
            )}
          </TouchableOpacity>
        </View>

        {/* Progress Card */}
        <View style={styles.progressCard}>
          <View style={styles.progressRow}>
            <Text style={styles.chordCounter}>
              Chord {Math.max(1, currentChordIndex + 1)} of {currentSong.chords.length}
            </Text>
            <Text style={styles.timeText}>
              {formatTime(currentTime)} / {formatTime(duration)}
            </Text>
          </View>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
          </View>
        </View>

        {/* Chord Circle + Play */}
        <View style={styles.chordArea}>
          <View style={styles.chordCircleOuter}>
            <TouchableOpacity
              style={styles.chordCircle}
              onPress={togglePlayPause}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color={LIME} size="large" />
              ) : (
                <Text style={styles.chordLetter}>
                  {currentChord?.chord || '—'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
          <Text style={styles.playHint}>
            {loading ? loadingMessage : playing ? 'Follow along ↓' : 'Tap chord to play'}
          </Text>
        </View>

        {/* Fretboard */}
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {currentChord && (
            <Fretboard
              instrument={currentSong.instrument as Instrument}
              fingering={currentChord.fingering || []}
              chordName={currentChord.chord}
            />
          )}
          {currentChord?.lyric && (
            <Text style={styles.lyricText}>{currentChord.lyric}</Text>
          )}
          <View style={{ height: 32 }} />
        </ScrollView>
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
    paddingHorizontal: 16,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 10,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: SURFACE,
    borderWidth: 1,
    borderColor: BORDER,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heartBtn: {
    backgroundColor: PINK,
    borderColor: PINK,
  },
  disabledBtn: {
    opacity: 0.5,
  },
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: 'Unbounded_700Bold',
    fontSize: 13,
    color: WHITE,
    lineHeight: 18,
  },
  headerArtist: {
    fontFamily: 'Unbounded_400Regular',
    fontSize: 11,
    color: MUTED,
    marginTop: 2,
  },
  progressCard: {
    backgroundColor: SURFACE,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    borderWidth: 1,
    borderColor: BORDER,
    marginBottom: 16,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  chordCounter: {
    fontFamily: 'Unbounded_700Bold',
    fontSize: 12,
    color: WHITE,
  },
  timeText: {
    fontFamily: 'Unbounded_600SemiBold',
    fontSize: 12,
    color: MUTED,
  },
  progressBarBg: {
    height: 4,
    backgroundColor: BORDER,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: 4,
    backgroundColor: LIME,
    borderRadius: 2,
  },
  chordArea: {
    alignItems: 'center',
    marginBottom: 12,
  },
  chordCircleOuter: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#1A1A30',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    shadowColor: LIME,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  chordCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#0D0D20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chordLetter: {
    fontFamily: 'Unbounded_800ExtraBold',
    fontSize: 28,
    color: LIME,
    textAlign: 'center',
  },
  playHint: {
    fontFamily: 'Unbounded_400Regular',
    fontSize: 11,
    color: MUTED,
    letterSpacing: 0.3,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 16,
  },
  lyricText: {
    fontFamily: 'Unbounded_400Regular',
    fontSize: 13,
    color: MUTED,
    textAlign: 'center',
    marginTop: 12,
    fontStyle: 'italic',
  },
});
