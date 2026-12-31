import { SongData, SongResult, Favorite } from '../types';
import Constants from 'expo-constants';
import { NativeModules } from 'react-native';

function getDevHost(): string | null {
  // Expo Go (SDK 52+): debuggerHost = "192.168.x.x:8081"
  const goHost = Constants.expoGoConfig?.debuggerHost;
  if (goHost) return goHost.split(':')[0];

  // Dev build / bare workflow: extract host from Metro bundle URL
  const scriptURL: string | undefined = NativeModules.SourceCode?.scriptURL;
  if (scriptURL) {
    const match = scriptURL.match(/^https?:\/\/([^:/]+)/);
    if (match?.[1]) return match[1];
  }

  return null;
}

function getApiUrl(): string {
  if (__DEV__) {
    const host = getDevHost();
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:8001`;
    }
  }
  return process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:8001';
}

export const API_URL = getApiUrl();

export const api = {
  async searchSongs(query: string, signal?: AbortSignal): Promise<SongResult[]> {
    const response = await fetch(`${API_URL}/api/songs/search?q=${encodeURIComponent(query)}`, {
      signal,
    });

    if (!response.ok) {
      throw new Error('Could not search for songs. Please try again.');
    }

    return response.json();
  },

  async generateChords(
    youtubeUrl: string,
    instrument: string,
    difficulty: string,
    useCapo: boolean
  ): Promise<SongData> {
    const response = await fetch(`${API_URL}/api/chords/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        youtube_url: youtubeUrl,
        instrument,
        difficulty,
        use_capo: useCapo,
      }),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to generate chords');
    }
    
    return response.json();
  },
  
  async getFavorites(): Promise<Favorite[]> {
    const response = await fetch(`${API_URL}/api/favorites`);
    
    if (!response.ok) {
      throw new Error('Failed to fetch favorites');
    }
    
    return response.json();
  },
  
  async addFavorite(favorite: Omit<Favorite, 'id' | 'created_at'>): Promise<Favorite> {
    const response = await fetch(`${API_URL}/api/favorites`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(favorite),
    });
    
    if (!response.ok) {
      throw new Error('Failed to add favorite');
    }
    
    return response.json();
  },
  
  async deleteFavorite(id: string): Promise<void> {
    const response = await fetch(`${API_URL}/api/favorites/${id}`, {
      method: 'DELETE',
    });
    
    if (!response.ok) {
      throw new Error('Failed to delete favorite');
    }
  },
};