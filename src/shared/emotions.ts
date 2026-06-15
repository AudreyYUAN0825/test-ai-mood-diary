import {
  EMOTION_LABELS,
  type EmotionAnalysis,
  type EmotionLabel,
  type InputLanguage,
} from './types';

export const EMOTIONS: Record<
  EmotionLabel,
  { color: string; emoji: string; en: string }
> = {
  开心: { color: '#e9ae3a', emoji: '☀️', en: 'Joyful' },
  平静: { color: '#65a97a', emoji: '🌿', en: 'Calm' },
  悲伤: { color: '#5e87b8', emoji: '🌧️', en: 'Sad' },
  焦虑: { color: '#dd754d', emoji: '🌪️', en: 'Anxious' },
  愤怒: { color: '#ce4e45', emoji: '🔥', en: 'Angry' },
  感恩: { color: '#d77b8f', emoji: '🌸', en: 'Grateful' },
  迷茫: { color: '#89908e', emoji: '🌫️', en: 'Uncertain' },
  兴奋: { color: '#8c70bd', emoji: '✨', en: 'Excited' },
};

const DEFAULTS: Record<
  InputLanguage,
  { insight: string; keywords: string[] }
> = {
  zh: {
    insight: '这一刻值得被认真看见',
    keywords: ['此刻', '觉察', '心情'],
  },
  en: {
    insight: 'This moment deserves to be noticed.',
    keywords: ['present', 'awareness', 'mood'],
  },
};

export function isEmotionLabel(value: unknown): value is EmotionLabel {
  return typeof value === 'string' && EMOTION_LABELS.includes(value as EmotionLabel);
}

export function normalizeAnalysis(
  raw: unknown,
  language: InputLanguage,
): EmotionAnalysis {
  if (!raw || typeof raw !== 'object') {
    throw new Error('AI 返回了无效的分析结果');
  }

  const candidate = raw as Record<string, unknown>;
  if (!isEmotionLabel(candidate.label)) {
    throw new Error('AI 返回了未知的情绪类型');
  }

  const intensity = Math.round(Number(candidate.intensity));
  if (!Number.isFinite(intensity)) {
    throw new Error('AI 返回的情绪强度无效');
  }

  const defaults = DEFAULTS[language];
  const insightLimit = language === 'en' ? 80 : 20;
  const insight = String(candidate.insight || defaults.insight)
    .trim()
    .slice(0, insightLimit);
  const keywords = Array.isArray(candidate.keywords)
    ? candidate.keywords
        .map((item) => String(item).trim())
        .filter(Boolean)
        .slice(0, 3)
    : [];

  while (keywords.length < 3) {
    keywords.push(defaults.keywords[keywords.length]);
  }

  return {
    label: candidate.label,
    intensity: Math.max(1, Math.min(5, intensity)),
    insight,
    keywords,
  };
}

export function emotionDisplayLabel(
  label: EmotionLabel,
  language: InputLanguage,
): string {
  return language === 'en' ? EMOTIONS[label].en : label;
}
