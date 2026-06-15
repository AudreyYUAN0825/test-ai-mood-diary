import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { JournalEntry } from '../../shared/types';
import { HistoryPanel } from './HistoryPanel';

const entries: JournalEntry[] = Array.from({ length: 21 }, (_, index) => ({
  id: String(index),
  createdAt: 100 - index,
  date: '2026-06-15',
  time: '10:00',
  content: `日记内容 ${index}`,
  language: 'zh',
  wordCount: 10,
  emotion: {
    label: '平静',
    intensity: 3,
    insight: '平静的一刻',
    keywords: ['平静', '此刻', '觉察'],
  },
}));

describe('HistoryPanel', () => {
  it('paginates and opens an entry', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onLoadMore = vi.fn();
    render(
      <HistoryPanel
        entries={entries}
        visibleCount={20}
        onSelect={onSelect}
        onLoadMore={onLoadMore}
      />,
    );

    expect(screen.getAllByRole('button', { name: /日记内容/ })).toHaveLength(20);
    await user.click(screen.getByText('日记内容 0'));
    expect(onSelect).toHaveBeenCalledWith(entries[0]);
    await user.click(screen.getByRole('button', { name: '加载更多记录' }));
    expect(onLoadMore).toHaveBeenCalledOnce();
  });
});
