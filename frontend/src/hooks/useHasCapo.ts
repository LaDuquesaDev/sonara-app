import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'has-capo';

/** Whether the player has a capo, remembered on the device; no until they say so. */
export function useHasCapo() {
  const [hasCapo, setHasCapo] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((saved) => setHasCapo(saved === 'true'))
      .catch((error) => console.warn('Could not load the capo setting:', error));
  }, []);

  const changeHasCapo = useCallback((value: boolean) => {
    setHasCapo(value);
    AsyncStorage.setItem(KEY, String(value)).catch((error) =>
      console.warn('Could not save the capo setting:', error)
    );
  }, []);

  return { hasCapo, changeHasCapo };
}
