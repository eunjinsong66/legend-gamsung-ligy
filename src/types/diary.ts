export type EmotionId =
  | 'peaceful'
  | 'touched'
  | 'grateful'
  | 'nostalgic'
  | 'tired'
  | 'excited'
  | 'lingering';

export interface EmotionMeta {
  id: EmotionId;
  label: string;
  shortNote: string;
  promptHint: string;
  ambientLabel: string;
  chordFrequencies: number[];
  pulseSeconds: number;
  toneColorLight: string;
  toneColorDark: string;
}

export interface ComfortLetter {
  greeting: string;
  body: string;
  closing: string;
}

export interface MusicRecommendation {
  title: string;
  artist: string;
  moodTag: string;
  reason: string;
  youtubeSearchUrl: string;
  spotifySearchUrl: string;
}

export interface DiaryEntry {
  id: string;
  date: string; // YYYY-MM-DD
  emotion: EmotionId;
  content: string;
  comfortLetter: ComfortLetter;
  musicRecommendations: MusicRecommendation[];
  updatedAt: string;
}

export interface ComfortApiResponse {
  comfortLetter: ComfortLetter;
  musicRecommendations: MusicRecommendation[];
}
