import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useStore } from '../src/store/useStore';
import { api } from '../src/services/api';
import { useTexts } from '../src/i18n';
import { Difficulty, Favorite, Instrument } from '../src/types';

export default function FavoritesScreen() {
  const t = useTexts();
  const { favorites, setFavorites, removeFavorite, setCurrentSong } = useStore();
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadFavorites();
  }, []);

  const loadFavorites = async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const data = await api.getFavorites();
      setFavorites(data);
    } catch (error) {
      console.error('Error loading favorites:', error);
      Alert.alert(t.error, t.loadFavoritesError);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleDeleteFavorite = (id: string) => {
    Alert.alert(
      t.deleteFavorite,
      t.deleteFavoriteMessage,
      [
        { text: t.cancel, style: 'cancel' },
        {
          text: t.delete,
          style: 'destructive',
          onPress: async () => {
            try {
              await api.deleteFavorite(id);
              removeFavorite(id);
            } catch (error) {
              console.error('Error deleting favorite:', error);
              Alert.alert(t.error, t.deleteFavoriteError);
            }
          },
        },
      ]
    );
  };

  const handlePlayFavorite = (favorite: Favorite) => {
    setCurrentSong({
      video_id: favorite.youtube_url.split('v=')[1] || '',
      video_title: favorite.video_title,
      artist: t.unknownArtist,
      thumbnail_url: favorite.thumbnail_url,
      instrument: favorite.instrument,
      difficulty: favorite.difficulty,
      chords: favorite.chords,
      rhythm: favorite.rhythm,
      capo: favorite.capo,
      suggested_capo: favorite.suggested_capo,
    });
    router.push('/player');
  };

  const renderFavoriteItem = ({ item }: { item: Favorite }) => (
    <TouchableOpacity
      style={styles.favoriteCard}
      onPress={() => handlePlayFavorite(item)}
      activeOpacity={0.7}
    >
      <Image
        source={{ uri: item.thumbnail_url }}
        style={styles.thumbnail}
        resizeMode="cover"
      />
      <View style={styles.favoriteContent}>
        <Text style={styles.favoriteTitle} numberOfLines={2}>
          {item.video_title}
        </Text>
        <View style={styles.favoriteMeta}>
          <View style={styles.metaBadge}>
            <Ionicons name="musical-notes" size={12} color="#6366f1" />
            <Text style={styles.metaText}>
              {t.instruments[item.instrument as Instrument]}
            </Text>
          </View>
          <View style={styles.metaBadge}>
            <Ionicons name="bar-chart" size={12} color="#f59e0b" />
            <Text style={styles.metaText}>
              {t.levels[item.difficulty as Difficulty]}
            </Text>
          </View>
        </View>
      </View>
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => handleDeleteFavorite(item.id)}
      >
        <Ionicons name="trash-outline" size={20} color="#ef4444" />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366f1" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="#1f2937" />
          </TouchableOpacity>
          <Text style={styles.title}>{t.favorites}</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Favorites List */}
        {favorites.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="heart-outline" size={64} color="#d1d5db" />
            <Text style={styles.emptyTitle}>{t.noFavorites}</Text>
            <Text style={styles.emptyText}>
              {t.noFavoritesHint}
            </Text>
          </View>
        ) : (
          <FlatList
            data={favorites}
            renderItem={renderFavoriteItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshing={refreshing}
            onRefresh={() => loadFavorites(true)}
          />
        )}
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
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1f2937',
  },
  listContent: {
    padding: 20,
  },
  favoriteCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  thumbnail: {
    width: 80,
    height: 80,
    borderRadius: 12,
    backgroundColor: '#e5e7eb',
  },
  favoriteContent: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  favoriteTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 8,
  },
  favoriteMeta: {
    flexDirection: 'row',
    gap: 8,
  },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  metaText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4b5563',
  },
  deleteButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1f2937',
    marginTop: 16,
  },
  emptyText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 8,
  },
});