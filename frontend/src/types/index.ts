export interface ChordLine {
  timestamp: number;
  chord: string;
  lyric?: string;
  fingering: number[];  // Fret positions: -1=muted, 0=open, 1-20=fret number
}

export interface SongData {
  video_id: string;
  video_title: string;
  artist: string;
  thumbnail_url: string;
  instrument: string;
  difficulty: string;
  chords: ChordLine[];
}

export interface Favorite {
  id: string;
  youtube_url: string;
  video_title: string;
  thumbnail_url: string;
  instrument: string;
  difficulty: string;
  chords: ChordLine[];
  created_at: string;
}

export type Instrument = 'guitar' | 'ukulele' | 'bass';
export type Difficulty = 'beginner' | 'intermediate' | 'advanced';