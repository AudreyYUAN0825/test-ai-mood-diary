export const EMOTION_LABELS = [
  '开心',
  '平静',
  '悲伤',
  '焦虑',
  '愤怒',
  '感恩',
  '迷茫',
  '兴奋',
] as const;

export type EmotionLabel = (typeof EMOTION_LABELS)[number];
export type InputLanguage = 'zh' | 'en';

export interface EmotionAnalysis {
  label: EmotionLabel;
  intensity: number;
  insight: string;
  keywords: string[];
}

export interface JournalEntry {
  id: string;
  createdAt: number;
  date: string;
  time: string;
  content: string;
  language: InputLanguage;
  wordCount: number;
  emotion: EmotionAnalysis;
}

export interface Preferences {
  draft: string;
  inputLanguage: InputLanguage;
}

export interface PersistedData {
  version: 1;
  entries: JournalEntry[];
  preferences: Preferences;
}

export interface CreateEntryInput {
  content: string;
  language: InputLanguage;
  emotion: EmotionAnalysis;
}

export interface AnalysisRequest {
  content: string;
  language: InputLanguage;
}

export interface AnalysisErrorShape {
  code:
    | 'MISSING_API_KEY'
    | 'NETWORK_ERROR'
    | 'API_ERROR'
    | 'INVALID_RESPONSE'
    | 'TIMEOUT';
  message: string;
}

export interface MoodInkApi {
  entries: {
    list: () => Promise<JournalEntry[]>;
    create: (input: CreateEntryInput) => Promise<JournalEntry>;
    clear: () => Promise<void>;
  };
  settings: {
    hasApiKey: () => Promise<boolean>;
    saveApiKey: (apiKey: string) => Promise<void>;
    removeApiKey: () => Promise<void>;
  };
  preferences: {
    load: () => Promise<Preferences>;
    save: (preferences: Preferences) => Promise<Preferences>;
  };
  analysis: {
    run: (request: AnalysisRequest) => Promise<EmotionAnalysis>;
  };
}
