import { useLocales } from 'expo-localization';
import { en, Texts } from './en';
import { es } from './es';

const LANGUAGES: Record<string, Texts> = { en, es };

/** Texts in the first language of the phone that the app speaks, or English. */
export function useTexts(): Texts {
  const language = useLocales().find((locale) => LANGUAGES[locale.languageCode ?? '']);
  return LANGUAGES[language?.languageCode ?? 'en'];
}
