import { SongData, Favorite } from '../types';

// Use environment variable for backend URL
const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:8001';

export const api = {
  async generateChords(
    youtubeUrl: string,
    instrument: string,
    difficulty: string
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