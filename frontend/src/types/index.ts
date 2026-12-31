export interface ChordLine {
  timestamp: number;
  chord: string;
  lyric?: string;
  fingering: number[];
  strumming?: string;
}

export interface Rhythm {
  bpm: number;
  beats: number[]; // seconds
  downbeat: number; // beats[downbeat] is the first beat of a bar
  pattern: string; // one 4/4 bar in eighths: D down, U up, X muted hit, - let ring
}

export interface SongResult {
  video_id: string;
  title: string;
  artist: string;
  thumbnail_url: string;
  duration: number | null; // seconds; unknown for pasted links
}

export interface SongData {
  video_id: string;
  video_title: string;
  artist: string;
  thumbnail_url: string;
  instrument: string;
  difficulty: string;
  chords: ChordLine[];
  rhythm?: Rhythm | null;
  capo?: number; // chords are named and fingered relative to this fret
  suggested_capo?: number; // fret that would avoid hard chords, if any
}

export interface Favorite {
  id: string;
  youtube_url: string;
  video_title: string;
  thumbnail_url: string;
  instrument: string;
  difficulty: string;
  chords: ChordLine[];
  rhythm?: Rhythm | null;
  capo?: number; // chords are named and fingered relative to this fret
  suggested_capo?: number; // fret that would avoid hard chords, if any
  created_at: string;
}

export type Instrument = 'guitar' | 'ukulele' | 'bass';
export type Difficulty = 'beginner' | 'intermediate' | 'advanced';