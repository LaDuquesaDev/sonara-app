import { Texts } from './en';

export const es: Texts = {
  // Home
  tagline: 'Aprende tus canciones favoritas',
  song: 'Canción',
  songPlaceholder: 'Canción o artista',
  searchLabel: 'Buscar una canción o artista',
  changeSong: 'Cambiar canción',
  recent: 'Recientes',
  noSongs: 'No se encontraron canciones',
  searchError: 'No se pudo buscar. Revisa tu conexión e inténtalo de nuevo.',
  instrument: 'Instrumento',
  instruments: { guitar: 'Guitarra', ukulele: 'Ukelele', bass: 'Bajo' },
  difficulty: 'Dificultad',
  levels: { beginner: 'Principiante', intermediate: 'Intermedio', advanced: 'Avanzado' },
  hasCapo: 'Tengo cejilla (capo)',
  hasCapoOn: 'Te diremos en qué traste ponerla',
  hasCapoOff: 'Una pinza para tocar más fácil',
  generate: 'Generar acordes',
  generating: 'Escuchando la canción...',

  // Player
  play: 'Reproducir',
  pause: 'Pausar',
  speed: (rate) => `Velocidad ${rate}x`,
  chordOf: (index, total) => `Acorde ${index} de ${total}`,
  capoOn: (fret) => `Cejilla en el traste ${fret}`,
  easierWithCapo: (fret) => `Más fácil con cejilla en el traste ${fret}`,
  fastChanges: 'Cambios rápidos · baja la velocidad para practicar',
  notEmbeddable: 'Este video no se puede reproducir fuera de YouTube',
  videoError: 'No se pudo cargar el video',
  saved: '¡Guardada!',
  savedMessage: 'Canción añadida a favoritos.',
  saveError: 'No se pudo guardar en favoritos',
  fret: (fret) => `T${fret}`,
  fingers: ['Índice', 'Medio', 'Anular', 'Meñique'],
  strokes: { D: 'abajo', U: 'arriba', X: 'golpe apagado', '-': 'dejar sonar' },
  strumming: (strokes, bpm) => `Rasgueo: ${strokes}. ${bpm} pulsos por minuto`,

  // Favorites
  favorites: 'Favoritos',
  noFavorites: 'Aún no hay favoritos',
  noFavoritesHint: 'Guarda tus canciones favoritas para practicarlas después',
  loadFavoritesError: 'No se pudieron cargar los favoritos',
  deleteFavorite: 'Eliminar favorito',
  deleteFavoriteMessage: '¿Seguro que quieres quitar esta canción de favoritos?',
  deleteFavoriteError: 'No se pudo eliminar el favorito',
  cancel: 'Cancelar',
  delete: 'Eliminar',
  unknownArtist: 'Artista',

  // Errors
  error: 'Error',
  generateError: 'No se pudieron generar los acordes. Inténtalo de nuevo.',
  generateErrors: {
    'Network request failed': 'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.',
    'Could not detect chords in this video': 'No se pudieron detectar los acordes de este video',
    'Video not available (private, removed, or nonexistent)':
      'Este video no está disponible (privado o eliminado)',
    'Video is restricted (age, sign-in, or region)':
      'Este video está restringido (por edad, inicio de sesión o región)',
    'Live streams and videos over 15 minutes are not supported':
      'No se admiten directos ni videos de más de 15 minutos',
  },
};
