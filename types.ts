
export enum AppState {
  IDLE = 'IDLE',
  RECORDING_A = 'RECORDING_A',
  RECORDING_B = 'RECORDING_B',
  PROCESSING = 'PROCESSING',
  PLAYING = 'PLAYING'
}

export type TranslationTone = 'neutral' | 'formal' | 'informal';

export interface Language {
  code: string;
  name: string;
  flag: string;
  voiceName: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  fromLang: string;
  toLang: string;
  originalText: string;
  translatedText: string;
  side: 'A' | 'B';
}

export interface AppSettings {
  pttMode: boolean; // true = hold to talk, false = click to talk
  autoPlay: boolean;
  voiceSpeed: number;
  noiseFilter: boolean;
  tone: TranslationTone;
}

export const LANGUAGES: Language[] = [
  { code: 'es', name: 'Spanish', flag: '🇪🇸', voiceName: 'Kore' },
  { code: 'ro', name: 'Romanian', flag: '🇷🇴', voiceName: 'Puck' },
  { code: 'en', name: 'English', flag: '🇺🇸', voiceName: 'Zephyr' },
  { code: 'ar', name: 'Arabic', flag: '🇸🇦', voiceName: 'Zephyr' },
  { code: 'fr', name: 'French', flag: '🇫🇷', voiceName: 'Charon' },
  { code: 'de', name: 'German', flag: '🇩🇪', voiceName: 'Fenrir' },
  { code: 'it', name: 'Italian', flag: '🇮🇹', voiceName: 'Kore' },
  { code: 'ja', name: 'Japanese', flag: '🇯🇵', voiceName: 'Puck' }
];
