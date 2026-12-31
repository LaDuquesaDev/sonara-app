import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SongResult } from '../types';

const KEY = 'recent-songs';
const MAX_RECENTS = 3;

/** Songs opened lately, newest first, kept on the device. */
export function useRecentSongs() {
  const [recents, setRecents] = useState<SongResult[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((saved) => {
        if (saved) setRecents(JSON.parse(saved).slice(0, MAX_RECENTS));
      })
      .catch((error) => console.warn('Could not load recent songs:', error));
  }, []);

  const addRecent = useCallback(
    (song: SongResult) => {
      const next = [song, ...recents.filter((r) => r.video_id !== song.video_id)].slice(0, MAX_RECENTS);
      setRecents(next);
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch((error) =>
        console.warn('Could not save recent songs:', error)
      );
    },
    [recents]
  );

  return { recents, addRecent };
}
