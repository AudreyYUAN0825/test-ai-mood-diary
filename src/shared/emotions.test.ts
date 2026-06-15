import { describe, expect, it } from 'vitest';
import { emotionDisplayLabel, normalizeAnalysis } from './emotions';

describe('normalizeAnalysis', () => {
  it('clamps intensity and fills missing keywords', () => {
    expect(
      normalizeAnalysis(
        {
          label: '平静',
          intensity: 9,
          insight: '一段平静的时光',
          keywords: ['安静'],
        },
        'zh',
      ),
    ).toEqual({
      label: '平静',
      intensity: 5,
      insight: '一段平静的时光',
      keywords: ['安静', '觉察', '心情'],
    });
  });

  it('rejects unknown labels and invalid intensity', () => {
    expect(() =>
      normalizeAnalysis({ label: '困倦', intensity: 2 }, 'zh'),
    ).toThrow('未知的情绪类型');
    expect(() =>
      normalizeAnalysis({ label: '开心', intensity: 'none' }, 'zh'),
    ).toThrow('情绪强度无效');
  });

  it('uses localized display labels', () => {
    expect(emotionDisplayLabel('感恩', 'zh')).toBe('感恩');
    expect(emotionDisplayLabel('感恩', 'en')).toBe('Grateful');
  });
});
