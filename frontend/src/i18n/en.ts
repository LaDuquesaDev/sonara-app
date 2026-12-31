export const en = {
  // Home
  tagline: 'Learn your favorite songs',
  song: 'Song',
  songPlaceholder: 'Song or artist',
  searchLabel: 'Search for a song or artist',
  changeSong: 'Change song',
  recent: 'Recent',
  noSongs: 'No songs found',
  searchError: 'Could not search. Check your connection and try again.',
  instrument: 'Instrument',
  instruments: { guitar: 'Guitar', ukulele: 'Ukulele', bass: 'Bass' },
  difficulty: 'Difficulty',
  levels: { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' },
  hasCapo: 'I have a capo',
  hasCapoOn: "We'll tell you which fret to put it on",
  hasCapoOff: 'A neck clamp for easier chords',
  generate: 'Generate Chords',
  generating: 'Listening to the song...',

  // Player
  play: 'Play',
  pause: 'Pause',
  speed: (rate: number) => `Speed ${rate}x`,
  chordOf: (index: number, total: number) => `Chord ${index} of ${total}`,
  capoOn: (fret: number) => `Capo on fret ${fret}`,
  easierWithCapo: (fret: number) => `Easier with a capo on fret ${fret}`,
  fastChanges: 'Fast changes · slow it down to practice',
  notEmbeddable: "This video can't be played outside YouTube",
  videoError: 'Failed to load video',
  saved: 'Saved!',
  savedMessage: 'Song added to favorites.',
  saveError: 'Failed to save to favorites',
  fret: (fret: number) => `${fret}fr`,
  fingers: ['Index', 'Middle', 'Ring', 'Pinky'],
  strokes: { D: 'down', U: 'up', X: 'muted hit', '-': 'let ring' },
  strumming: (strokes: string, bpm: number) =>
    `Strumming pattern: ${strokes}. ${bpm} beats per minute`,

  // Favorites
  favorites: 'Favorites',
  noFavorites: 'No favorites yet',
  noFavoritesHint: 'Save your favorite songs to practice them later',
  loadFavoritesError: 'Failed to load favorites',
  deleteFavorite: 'Delete Favorite',
  deleteFavoriteMessage: 'Are you sure you want to remove this from favorites?',
  deleteFavoriteError: 'Failed to delete favorite',
  cancel: 'Cancel',
  delete: 'Delete',
  unknownArtist: 'Artist',

  // Errors
  error: 'Error',
  generateError: 'Failed to generate chords. Please try again.',
  // By the message of the backend, or of fetch when there is no connection
  generateErrors: {
    'Network request failed': 'Could not connect. Check your connection and try again.',
    'Could not detect chords in this video': 'Could not detect chords in this video',
    'Video not available (private, removed, or nonexistent)':
      'This video is not available (private or removed)',
    'Video is restricted (age, sign-in, or region)':
      'This video is restricted (age, sign-in, or region)',
    'Live streams and videos over 15 minutes are not supported':
      'Live streams and videos over 15 minutes are not supported',
  } as Record<string, string>,
};

export type Texts = typeof en;
