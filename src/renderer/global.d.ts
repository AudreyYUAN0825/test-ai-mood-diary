import type { MoodInkApi } from '../shared/types';

declare global {
  interface Window {
    moodink: MoodInkApi;
  }
}

export {};
