import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useTexts } from '../i18n';
import { api } from '../services/api';
import { SongResult } from '../types';

const SURFACE2 = '#21213A';
const BORDER = '#2A2A42';
const LIME = '#C8FF00';
const WHITE = '#FFFFFF';
const MUTED = '#7070A0';

const MIN_QUERY = 2;
const DEBOUNCE_MS = 500;

interface Props {
  selected: SongResult | null;
  onSelect: (song: SongResult | null) => void;
  recents: SongResult[];
}

const formatDuration = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

const SongInfo: React.FC<{ song: SongResult }> = ({ song }) => (
  <>
    <Image source={{ uri: song.thumbnail_url }} style={styles.thumbnail} contentFit="cover" />
    <View style={styles.info}>
      <Text style={styles.title} numberOfLines={2}>
        {song.title}
      </Text>
      <Text style={styles.artist} numberOfLines={1}>
        {song.artist}
        {song.duration ? ` · ${formatDuration(song.duration)}` : ''}
      </Text>
    </View>
  </>
);

/** Search by name (or paste a YouTube link), then show the chosen song. */
export const SongPicker: React.FC<Props> = ({ selected, onSelect, recents }) => {
  const t = useTexts();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SongResult[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(false);

  const text = query.trim();

  useEffect(() => {
    setResults(null);
    setError(false);
    if (text.length < MIN_QUERY) {
      setSearching(false);
      return;
    }

    // Wait for a pause in typing, and drop answers to older queries
    const controller = new AbortController();
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const found = await api.searchSongs(text, controller.signal);
        if (!controller.signal.aborted) setResults(found);
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [text]);

  if (selected) {
    return (
      <View style={styles.section}>
        <Text style={styles.label}>{t.song}</Text>
        <View style={[styles.row, styles.selected]}>
          <SongInfo song={selected} />
          <TouchableOpacity
            onPress={() => {
              setQuery('');
              onSelect(null);
            }}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={t.changeSong}
          >
            <Ionicons name="close-circle" size={24} color={MUTED} />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const showRecents = text.length < MIN_QUERY && recents.length > 0;
  const songs = showRecents ? recents : results ?? [];

  return (
    <View style={styles.section}>
      <Text style={styles.label}>{t.song}</Text>
      <View style={styles.inputWrapper}>
        <Ionicons name="search" size={20} color={MUTED} />
        <TextInput
          style={styles.input}
          placeholder={t.songPlaceholder}
          placeholderTextColor={MUTED}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          spellCheck={false}
          autoCapitalize="none"
          returnKeyType="search"
          clearButtonMode="while-editing"
          accessibilityLabel={t.searchLabel}
        />
        {searching && <ActivityIndicator size="small" color={LIME} />}
      </View>

      {showRecents && <Text style={styles.recentsLabel}>{t.recent}</Text>}
      {error && <Text style={styles.message}>{t.searchError}</Text>}
      {results?.length === 0 && <Text style={styles.message}>{t.noSongs}</Text>}
      {songs.map((song) => (
        <TouchableOpacity
          key={song.video_id}
          style={styles.row}
          onPress={() => onSelect(song)}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={`${song.title}, ${song.artist}`}
        >
          <SongInfo song={song} />
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    marginBottom: 18,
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
    gap: 10,
    backgroundColor: SURFACE2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    paddingHorizontal: 14,
    height: 52,
  },
  input: {
    flex: 1,
    height: '100%',
    fontFamily: 'Unbounded_400Regular',
    fontSize: 13,
    color: WHITE,
  },
  recentsLabel: {
    fontFamily: 'Unbounded_600SemiBold',
    fontSize: 11,
    color: MUTED,
    marginTop: 12,
  },
  message: {
    fontFamily: 'Unbounded_400Regular',
    fontSize: 11,
    color: MUTED,
    marginTop: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 5,
    marginTop: 2,
  },
  selected: {
    backgroundColor: SURFACE2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: LIME,
    paddingHorizontal: 10,
    marginTop: 0,
  },
  thumbnail: {
    width: 72,
    height: 42,
    borderRadius: 6,
    backgroundColor: BORDER,
  },
  info: {
    flex: 1,
  },
  title: {
    fontFamily: 'Unbounded_600SemiBold',
    fontSize: 11,
    lineHeight: 15,
    color: WHITE,
  },
  artist: {
    fontFamily: 'Unbounded_400Regular',
    fontSize: 10,
    color: MUTED,
    marginTop: 3,
  },
});
