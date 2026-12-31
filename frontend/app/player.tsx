import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import YoutubePlayer, { PLAYER_STATES, YoutubeIframeRef } from 'react-native-youtube-iframe';
import { useStore } from '../src/store/useStore';
import { Fretboard } from '../src/components/Fretboard';
import { usePlaybackClock } from '../src/hooks/usePlaybackClock';
import { api } from '../src/services/api';
import { useTexts } from '../src/i18n';
import { Difficulty, Instrument } from '../src/types';

const BG = '#0D0D14';
const SURFACE = '#181828';
const BORDER = '#2A2A42';
const LIME = '#C8FF00';
const PINK = '#FF2080';
const ORANGE = '#FF9500';
const WHITE = '#FFFFFF';
const MUTED = '#7070A0';

const MAX_SUMMARY_CHORDS = 6;
const SPEEDS = [1, 0.75, 0.5];
const FAST_CHANGES_PER_MINUTE = 40;
// The library's bundled page has no handler for its own speed message.
const SPEED_HANDLER = `
  window.addEventListener('message', function (event) {
    try {
      var message = JSON.parse(event.data);
      if (message.eventName === 'setPlaybackRate') player.setPlaybackRate(message.meta.playbackRate);
    } catch (error) {}
  });
  true;
`;
const PLAYER_WEBVIEW_PROPS = { injectedJavaScript: SPEED_HANDLER };
const POSITION_POLL_MS = 250;
// YouTube identifies embedding apps by referrer: https://<bundle id>.
const EMBED_ORIGIN = 'https://com.musiccovers.app';

export default function PlayerScreen() {
  const t = useTexts();
  const { currentSong, addFavorite } = useStore();
  const { width: windowWidth } = useWindowDimensions();
  const playerRef = useRef<YoutubeIframeRef>(null);
  const [shouldPlay, setShouldPlay] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loading, setLoading] = useState(true);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [speed, setSpeed] = useState(1);
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!currentSong) {
      router.replace('/');
    }
  }, [currentSong]);

  const { getTime, syncClock, stopClock } = usePlaybackClock(speed);

  // The YouTube player has no progress event, so poll it to keep chords in sync.
  useEffect(() => {
    if (!playing) return;
    let active = true;
    const interval = setInterval(async () => {
      const time = await playerRef.current?.getCurrentTime();
      if (!active || typeof time !== 'number') return;
      setCurrentTime(time);
      syncClock(time);
    }, POSITION_POLL_MS);
    return () => {
      active = false;
      clearInterval(interval);
      stopClock();
    };
  }, [playing, syncClock, stopClock]);

  const handlePlayerReady = async () => {
    setLoading(false);
    const total = await playerRef.current?.getDuration();
    if (total) setDuration(total);
  };

  const handlePlayerState = async (state: PLAYER_STATES) => {
    if (state === PLAYER_STATES.PLAYING) {
      setShouldPlay(true);
      setPlaying(true);
      const total = await playerRef.current?.getDuration();
      if (total) setDuration(total);
    } else if (state === PLAYER_STATES.PAUSED) {
      setShouldPlay(false);
      setPlaying(false);
    } else if (state === PLAYER_STATES.ENDED) {
      setShouldPlay(false);
      setPlaying(false);
      setCurrentTime(0);
    }
  };

  const handlePlayerError = (error: string) => {
    console.warn(`YouTube player error for ${currentSong?.video_id}: ${error}`);
    setShouldPlay(false);
    setPlaying(false);
    setLoading(false);
    setPlayerError(
      error === 'embed_not_allowed'
        ? t.notEmbeddable
        : t.videoError
    );
  };

  const togglePlayPause = () => {
    if (loading || playerError) return;
    setShouldPlay((prev) => !prev);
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
        rhythm: currentSong.rhythm,
        capo: currentSong.capo,
        suggested_capo: currentSong.suggested_capo,
      });
      addFavorite(favorite);
      setIsSaved(true);
      Alert.alert(t.saved, t.savedMessage);
    } catch {
      Alert.alert(t.error, t.saveError);
    } finally {
      setIsSaving(false);
    }
  };

  const currentChordIndex = currentSong?.chords.findIndex((chord, index) => {
    const nextChord = currentSong.chords[index + 1];
    return currentTime >= chord.timestamp && (!nextChord || currentTime < nextChord.timestamp);
  }) ?? 0;

  const currentChord = currentSong?.chords[Math.max(0, currentChordIndex)] || currentSong?.chords[0];

  // The few chords to learn before playing; pointless when the song uses many
  const songChords = [...new Set(currentSong?.chords.map((c) => c.chord))];
  const chordSummary = [
    currentSong?.capo ? t.capoOn(currentSong.capo) : null,
    songChords.length <= MAX_SUMMARY_CHORDS ? songChords.join('  ') : null,
  ]
    .filter(Boolean)
    .join('  ·  ');

  const lastChange = currentSong?.chords[currentSong.chords.length - 1]?.timestamp ?? 0;
  const hasFastChanges =
    currentSong?.difficulty === 'beginner' &&
    lastChange > 0 &&
    (currentSong.chords.length / lastChange) * 60 * speed > FAST_CHANGES_PER_MINUTE;

  // One tip at a time: easier chords first, then speed
  const tip = currentSong?.suggested_capo
    ? t.easierWithCapo(currentSong.suggested_capo)
    : hasFastChanges
      ? t.fastChanges
      : null;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // YouTube requires the player to be visible and at least 200x200.
  const videoWidth = windowWidth - 32;
  const videoHeight = Math.max(200, Math.round((videoWidth * 9) / 16));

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
              {currentSong.artist} · {t.levels[currentSong.difficulty as Difficulty]}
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

        {/* YouTube player */}
        <View style={styles.videoCard}>
          <YoutubePlayer
            key={currentSong.video_id}
            ref={playerRef}
            width={videoWidth}
            height={videoHeight}
            videoId={currentSong.video_id}
            play={shouldPlay}
            playbackRate={speed}
            webViewProps={PLAYER_WEBVIEW_PROPS}
            // The library's hosted page ignores the play/pause messages v2.4.1 sends;
            // its bundled HTML handles them.
            useLocalHTML
            baseUrlOverride={EMBED_ORIGIN}
            onReady={handlePlayerReady}
            onChangeState={handlePlayerState}
            onError={handlePlayerError}
          />
        </View>

        {/* Progress Card */}
        <View style={styles.progressCard}>
          <View style={styles.progressRow}>
            <Text style={styles.chordCounter}>
              {t.chordOf(Math.max(1, currentChordIndex + 1), currentSong.chords.length)}
            </Text>
            <Text style={styles.timeText}>
              {formatTime(currentTime)} / {formatTime(duration)}
            </Text>
          </View>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
          </View>
        </View>

        {/* Play / Pause + Chord Circle */}
        <View style={styles.chordArea}>
          <View style={styles.chordRow}>
            <TouchableOpacity
              style={[styles.playBtn, (loading || !!playerError) && styles.disabledBtn]}
              onPress={togglePlayPause}
              disabled={loading || !!playerError}
              hitSlop={8}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={playing ? t.pause : t.play}
            >
              <Ionicons name={playing ? 'pause' : 'play'} size={24} color={BG} />
            </TouchableOpacity>
            <View style={styles.chordCircleOuter}>
              <TouchableOpacity
                style={styles.chordCircle}
                onPress={togglePlayPause}
                disabled={loading || !!playerError}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color={LIME} size="large" />
                ) : (
                  <Text style={styles.chordLetter} numberOfLines={1} adjustsFontSizeToFit>
                    {currentChord?.chord || '—'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={[styles.speedBtn, speed !== 1 && styles.speedBtnActive]}
              onPress={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])}
              hitSlop={8}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={t.speed(speed)}
            >
              <Text style={[styles.speedText, speed !== 1 && styles.speedTextActive]}>{speed}x</Text>
            </TouchableOpacity>
          </View>
          {playerError ? (
            <Text style={styles.playerError}>{playerError}</Text>
          ) : (
            !!chordSummary && <Text style={styles.chordSummary}>{chordSummary}</Text>
          )}
          {tip && <Text style={styles.tip}>{tip}</Text>}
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
              rhythm={currentSong.rhythm}
              getTime={getTime}
              playbackRate={speed}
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
  videoCard: {
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: SURFACE,
    marginBottom: 12,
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
    paddingHorizontal: 6,
  },
  chordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 28,
  },
  playBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: LIME,
    alignItems: 'center',
    justifyContent: 'center',
  },
  speedBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: SURFACE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  speedBtnActive: {
    borderColor: LIME,
  },
  speedText: {
    fontFamily: 'Unbounded_700Bold',
    fontSize: 11,
    color: MUTED,
  },
  speedTextActive: {
    color: LIME,
  },
  tip: {
    fontFamily: 'Unbounded_400Regular',
    fontSize: 10,
    color: ORANGE,
    marginTop: 4,
  },
  chordSummary: {
    fontFamily: 'Unbounded_600SemiBold',
    fontSize: 12,
    color: WHITE,
  },
  playerError: {
    fontFamily: 'Unbounded_400Regular',
    fontSize: 11,
    color: MUTED,
    marginBottom: 8,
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
