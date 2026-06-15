import { describe, expect, it } from 'vitest';
import { formatChineseDate, formatIsoDate } from './date';

describe('date helpers', () => {
  it('formats Chinese dates across numeric ranges', () => {
    expect(formatChineseDate(new Date(2026, 0, 1))).toBe('一月一日');
    expect(formatChineseDate(new Date(2026, 10, 15))).toBe('十一月十五日');
    expect(formatChineseDate(new Date(2026, 11, 30))).toBe('十二月三十日');
  });

  it('formats local ISO dates without UTC drift', () => {
    expect(formatIsoDate(new Date(2026, 5, 15, 23, 45))).toBe('2026-06-15');
  });
});
