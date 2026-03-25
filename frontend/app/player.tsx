import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Dimensions,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import YoutubePlayer from 'react-native-youtube-iframe';
import { useStore } from '../src/store/useStore';
import { Fretboard } from '../src/components/Fretboard';
import { api } from '../src/services/api';
import { Instrument } from '../src/types';

const { width } = Dimensions.get('window');

export default function PlayerScreen() {
  const { currentSong, addFavorite } = useStore();
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const playerRef = useRef<any>(null);

  useEffect(() => {
    if (!currentSong) {
      router.replace('/');
    }
  }, [currentSong]);

  // Handle player state changes
  const onStateChange = useCallback((state: string) => {
    if (state === 'playing') {
      setPlaying(true);
    } else if (state === 'paused' || state === 'ended') {
      setPlaying(false);
    }
  }, []);

  // Track current time while playing
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    
    if (playing && playerRef.current) {
      interval = setInterval(async () => {
        try {
          const time = await playerRef.current?.getCurrentTime();
          if (typeof time === 'number') {
            setCurrentTime(time);
          }
        } catch (error) {
          console.log('Error getting current time:', error);
        }
      }, 500);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [playing]);

  // Find current chord based on time
  const currentChordIndex = currentSong?.chords.findIndex((chord, index) => {
    const nextChord = currentSong.chords[index + 1];
    return currentTime >= chord.timestamp && 
           (!nextChord || currentTime < nextChord.timestamp);
  }) ?? 0;

  const currentChord = currentSong?.chords[currentChordIndex] || currentSong?.chords[0];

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
    } catch (error: any) {
      console.error('Error saving favorite:', error);
      Alert.alert('Error', 'Failed to save to favorites');
    } finally {
      setIsSaving(false);
    }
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
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="#1f2937" />
          </TouchableOpacity>
          <View style={styles.headerInfo}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {currentSong.video_title}
            </Text>
            <Text style={styles.headerSubtitle}>
              {currentSong.artist}
            </Text>
          </View>
          <TouchableOpacity
            style={[
              styles.saveButton,
              (isSaved || isSaving) && styles.saveButtonDisabled,
            ]}
            onPress={handleSaveToFavorites}
            disabled={isSaved || isSaving}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color="#6366f1" />
            ) : (
              <Ionicons
                name={isSaved ? 'heart' : 'heart-outline'}
                size={24}
                color={isSaved ? '#ef4444' : '#6366f1'}
              />
            )}
          </TouchableOpacity>
        </View>

        {/* Hidden YouTube Player (Audio Only) */}
        <View style={styles.hiddenPlayer}>
          {Platform.OS === 'web' ? (
            <iframe
              src={`https://www.youtube.com/embed/${currentSong.video_id}?autoplay=0&enablejsapi=1`}
              style={{ width: 1, height: 1, border: 'none' }}
              allow="autoplay"
            />
          ) : (
            <YoutubePlayer
              ref={playerRef}
              height={1}
              videoId={currentSong.video_id}
              play={playing}
              onChangeState={onStateChange}
              webViewProps={{
                androidLayerType: Platform.OS === 'android' ? 'hardware' : undefined,
              }}
              initialPlayerParams={{
                controls: false,
                modestbranding: true,
                rel: false,
              }}
            />
          )}
        </View>

        {/* Playback Controls */}
        <View style={styles.controls}>
          <TouchableOpacity
            style={styles.playButton}
            onPress={() => setPlaying(!playing)}
          >
            <Ionicons
              name={playing ? 'pause' : 'play'}
              size={40}
              color="#fff"
            />
          </TouchableOpacity>
        </View>

        {/* Visual Fretboard Display */}
        {currentChord && (
          <View style={styles.fretboardContainer}>
            <Fretboard
              instrument={currentSong.instrument as Instrument}
              fingering={currentChord.fingering || []}
              chordName={currentChord.chord}
            />
            {currentChord.lyric && (
              <Text style={styles.lyricText}>{currentChord.lyric}</Text>
            )}
          </View>
        )}

        {/* Progress Info */}
        <View style={styles.progressInfo}>
          <Text style={styles.progressText}>
            Chord {currentChordIndex + 1} of {currentSong.chords.length}
          </Text>
          <Text style={styles.timeText}>
            {formatTime(currentTime)} / {formatTime(currentSong.chords[currentSong.chords.length - 1]?.timestamp || 0)}
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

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
  hiddenPlayer: {
    width: 1,
    height: 1,
    opacity: 0,
    position: 'absolute',
  },
  controls: {
    alignItems: 'center',
    marginVertical: 16,
  },
  playButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#6366f1',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  fretboardContainer: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  lyricText: {
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    color: '#4b5563',
    marginTop: 16,
    fontStyle: 'italic',
  },
  progressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 8,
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
});