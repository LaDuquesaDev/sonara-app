import React, { useState, useEffect, useRef } from 'react';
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
import { WebView } from 'react-native-webview';
import { useStore } from '../src/store/useStore';
import { ChordDisplay } from '../src/components/ChordDisplay';
import { api } from '../src/services/api';

const { width } = Dimensions.get('window');

export default function PlayerScreen() {
  const { currentSong, addFavorite } = useStore();
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const webViewRef = useRef<any>(null);

  useEffect(() => {
    if (!currentSong) {
      router.replace('/');
    }
  }, [currentSong]);

  useEffect(() => {
    // Simulate time progression for chord sync
    if (playing) {
      intervalRef.current = setInterval(() => {
        setCurrentTime((prev) => prev + 0.5);
      }, 500);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [playing]);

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

        {/* YouTube Player */}
        <View style={styles.playerContainer}>
          <WebView
            ref={webViewRef}
            style={styles.webView}
            source={{
              html: `
                <!DOCTYPE html>
                <html>
                  <head>
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <style>
                      * { margin: 0; padding: 0; }
                      body { background: #000; }
                      iframe { width: 100vw; height: 100vh; border: none; }
                    </style>
                  </head>
                  <body>
                    <iframe
                      src="https://www.youtube.com/embed/${currentSong.video_id}?autoplay=0&controls=1&rel=0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowfullscreen
                    ></iframe>
                  </body>
                </html>
              `,
            }}
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
          />
        </View>

        {/* Instrument & Difficulty Info */}
        <View style={styles.infoContainer}>
          <View style={styles.infoBadge}>
            <Ionicons name="musical-notes" size={16} color="#6366f1" />
            <Text style={styles.infoBadgeText}>
              {currentSong.instrument.charAt(0).toUpperCase() + currentSong.instrument.slice(1)}
            </Text>
          </View>
          <View style={[styles.infoBadge, styles.difficultyBadge]}>
            <Ionicons name="bar-chart" size={16} color="#f59e0b" />
            <Text style={styles.infoBadgeText}>
              {currentSong.difficulty.charAt(0).toUpperCase() + currentSong.difficulty.slice(1)}
            </Text>
          </View>
        </View>

        {/* Chord Display */}
        <ChordDisplay chords={currentSong.chords} currentTime={currentTime} />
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
  playerContainer: {
    backgroundColor: '#000',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    height: 220,
  },
  webView: {
    flex: 1,
    backgroundColor: '#000',
  },
  infoContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  infoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ede9fe',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  difficultyBadge: {
    backgroundColor: '#fef3c7',
  },
  infoBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4b5563',
  },
});