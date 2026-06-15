import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MoodInkApi } from '../shared/types';
import App from './App';

function createApi(): MoodInkApi {
  return {
    entries: {
      list: vi.fn().mockResolvedValue([]),
      create: vi.fn().mockImplementation(async (input) => ({
        id: 'entry-1',
        createdAt: 1,
        date: '2026-06-15',
        time: '10:00',
        content: input.content,
        language: input.language,
        wordCount: input.content.length,
        emotion: input.emotion,
      })),
      clear: vi.fn().mockResolvedValue(undefined),
    },
    settings: {
      hasApiKey: vi.fn().mockResolvedValue(false),
      saveApiKey: vi.fn().mockResolvedValue(undefined),
      removeApiKey: vi.fn().mockResolvedValue(undefined),
    },
    preferences: {
      load: vi
        .fn()
        .mockResolvedValue({ draft: '', inputLanguage: 'zh' }),
      save: vi.fn().mockImplementation(async (value) => value),
    },
    analysis: {
      run: vi.fn().mockResolvedValue({
        label: '开心',
        intensity: 4,
        insight: '你正在感受今天的明亮',
        keywords: ['开心', '明亮', '今天'],
      }),
    },
  };
}

describe('App', () => {
  beforeEach(() => {
    window.moodink = createApi();
  });

  it('restores and saves draft, switches language and analyzes an entry', async () => {
    const user = userEvent.setup();
    render(<App />);
    const textarea = await screen.findByLabelText('日记正文（中文）');
    const analyze = screen.getByRole('button', { name: '分析情绪' });
    expect(analyze).toBeDisabled();

    await user.type(textarea, '今天发生了令人开心的事情。');
    expect(analyze).toBeEnabled();
    await waitFor(() =>
      expect(window.moodink.preferences.save).toHaveBeenCalledWith({
        draft: '今天发生了令人开心的事情。',
        inputLanguage: 'zh',
      }),
    );

    await user.click(analyze);
    expect(await screen.findByText('你正在感受今天的明亮')).toBeVisible();
    expect(screen.getByText('日记已安静地收好')).toBeVisible();
    expect(window.moodink.entries.create).toHaveBeenCalledOnce();

    await user.click(screen.getByRole('button', { name: 'EN' }));
    expect(screen.getByLabelText('Journal entry in English')).toBeVisible();
    expect(
      screen.getByText('What is the weather inside you right now?'),
    ).toBeVisible();
  });

  it('shows failure recovery and saves a manual emotion', async () => {
    const user = userEvent.setup();
    vi.mocked(window.moodink.analysis.run).mockRejectedValue(
      new Error('模拟服务错误'),
    );
    render(<App />);
    const textarea = await screen.findByLabelText('日记正文（中文）');
    await user.type(textarea, '今天有一些复杂的感受需要记录。');
    await user.click(screen.getByRole('button', { name: '分析情绪' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('模拟服务错误');
    await user.click(screen.getByRole('button', { name: '改为手动记录' }));
    expect(screen.getByRole('dialog', { name: '手动记录心情' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: /感恩/ }));
    await user.click(screen.getByRole('button', { name: '保存这篇日记' }));
    expect(window.moodink.entries.create).toHaveBeenCalledWith(
      expect.objectContaining({
        emotion: expect.objectContaining({ label: '感恩' }),
      }),
    );
  });

  it('manages key status and requires two confirmations to clear entries', async () => {
    const user = userEvent.setup();
    vi.mocked(window.moodink.settings.hasApiKey).mockResolvedValue(true);
    const confirms = vi
      .spyOn(window, 'confirm')
      .mockReturnValueOnce(true)
      .mockReturnValueOnce(true);
    render(<App />);
    await user.click(await screen.findByRole('button', { name: '打开设置' }));

    expect(screen.getByText('API Key 已配置')).toBeVisible();
    await user.type(screen.getByLabelText('DeepSeek API Key'), 'new-secret');
    await user.click(screen.getByRole('button', { name: '保存新 Key' }));
    expect(window.moodink.settings.saveApiKey).toHaveBeenCalledWith(
      'new-secret',
    );

    await user.click(screen.getByRole('button', { name: '打开设置' }));
    await user.click(screen.getByRole('button', { name: '清空所有数据' }));
    expect(confirms).toHaveBeenCalledTimes(2);
    expect(window.moodink.entries.clear).toHaveBeenCalledOnce();
  });
});
