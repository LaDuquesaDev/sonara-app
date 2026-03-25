import { create } from 'zustand';
import { SongData, Favorite } from '../types';

interface StoreState {
  currentSong: SongData | null;
  favorites: Favorite[];
  isLoading: boolean;
  error: string | null;
  
  setCurrentSong: (song: SongData | null) => void;
  setFavorites: (favorites: Favorite[]) => void;
  addFavorite: (favorite: Favorite) => void;
  removeFavorite: (id: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useStore = create<StoreState>((set) => ({
  currentSong: null,
  favorites: [],
  isLoading: false,
  error: null,
  
  setCurrentSong: (song) => set({ currentSong: song }),
  setFavorites: (favorites) => set({ favorites }),
  addFavorite: (favorite) => set((state) => ({ 
    favorites: [favorite, ...state.favorites] 
  })),
  removeFavorite: (id) => set((state) => ({ 
    favorites: state.favorites.filter(f => f.id !== id) 
  })),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
}));