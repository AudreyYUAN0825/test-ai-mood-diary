import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatChineseDate } from '../shared/date';
import { INPUT_COPY } from '../shared/copy';
import type {
  EmotionAnalysis,
  InputLanguage,
  JournalEntry,
  Preferences,
} from '../shared/types';
import { AnalysisResult } from './components/AnalysisResult';
import { DetailModal } from './components/DetailModal';
import { Editor } from './components/Editor';
import { HistoryPanel } from './components/HistoryPanel';
import { ManualModal } from './components/ManualModal';
import { SettingsModal } from './components/SettingsModal';
import { Trajectory } from './components/Trajectory';

const PAGE_SIZE = 20;
const DEFAULT_PREFERENCES: Preferences = {
  draft: '',
  inputLanguage: 'zh',
};

export default function App() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [preferences, setPreferences] =
    useState<Preferences>(DEFAULT_PREFERENCES);
  const [ready, setReady] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<{
    emotion: EmotionAnalysis;
    language: InputLanguage;
  } | null>(null);
  const [error, setError] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [detailEntry, setDetailEntry] = useState<JournalEntry | null>(null);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([
      window.moodink.entries.list(),
      window.moodink.preferences.load(),
      window.moodink.settings.hasApiKey(),
    ])
      .then(([loadedEntries, loadedPreferences, keyConfigured]) => {
        if (!active) return;
        setEntries(loadedEntries);
        setPreferences(loadedPreferences);
        setHasApiKey(keyConfigured);
        setReady(true);
      })
      .catch(() => {
        if (!active) return;
        setReady(true);
        showToast('本地数据初始化失败');
      });
    return () => {
      active = false;
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, [showToast]);

  useEffect(() => {
    document.documentElement.lang = INPUT_COPY[preferences.inputLanguage].htmlLang;
  }, [preferences.inputLanguage]);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      void window.moodink.preferences.save(preferences).catch(() => {
        showToast('草稿保存失败');
      });
    }, 180);
    return () => clearTimeout(timer);
  }, [preferences, ready, showToast]);

  const saveEntry = useCallback(
    async (
      content: string,
      language: InputLanguage,
      emotion: EmotionAnalysis,
    ) => {
      const entry = await window.moodink.entries.create({
        content,
        language,
        emotion,
      });
      const clearedPreferences = { draft: '', inputLanguage: language };
      await window.moodink.preferences.save(clearedPreferences);
      setEntries((current) =>
        [entry, ...current].sort((a, b) => b.createdAt - a.createdAt),
      );
      setPreferences(clearedPreferences);
      setVisibleCount((current) =>
        Math.max(PAGE_SIZE, Math.min(current + 1, entries.length + 1)),
      );
      setResult({ emotion, language });
      setError('');
      showToast('日记已安静地收好');
    },
    [entries.length, showToast],
  );

  const handleAnalyze = useCallback(async () => {
    const content = preferences.draft.trim();
    if (content.length < 10 || analyzing) return;
    const language = preferences.inputLanguage;
    setAnalyzing(true);
    setError('');
    try {
      const emotion = await window.moodink.analysis.run({ content, language });
      await saveEntry(content, language, emotion);
    } catch (analysisError) {
      setError(
        analysisError instanceof Error
          ? analysisError.message
          : '分析失败，请稍后重试',
      );
    } finally {
      setAnalyzing(false);
    }
  }, [analyzing, preferences, saveEntry]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSettingsOpen(false);
        setManualOpen(false);
        setDetailEntry(null);
      }
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key === 'Enter' &&
        preferences.draft.trim().length >= 10 &&
        !analyzing
      ) {
        event.preventDefault();
        void handleAnalyze();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [analyzing, handleAnalyze, preferences.draft]);

  const now = useMemo(() => new Date(), []);
  const weekday = now.toLocaleDateString('zh-CN', { weekday: 'long' });
  const englishWeekday = now
    .toLocaleDateString('en-US', { weekday: 'long' })
    .toUpperCase();
  const copy = INPUT_COPY[preferences.inputLanguage];

  const updateDraft = (draft: string) => {
    setPreferences((current) => ({ ...current, draft }));
    setResult(null);
    setError('');
  };

  const changeLanguage = (inputLanguage: InputLanguage) => {
    setPreferences((current) => ({ ...current, inputLanguage }));
    showToast(
      inputLanguage === 'en'
        ? 'Switched to English input'
        : '已切换为中文输入',
    );
    requestAnimationFrame(() => document.querySelector('textarea')?.focus());
  };

  const saveApiKey = async (apiKey: string) => {
    if (apiKey.trim()) {
      await window.moodink.settings.saveApiKey(apiKey);
      setHasApiKey(true);
      showToast('DeepSeek API Key 已安全保存');
    }
  };

  const removeApiKey = async () => {
    await window.moodink.settings.removeApiKey();
    setHasApiKey(false);
    showToast('DeepSeek API Key 已移除');
  };

  const clearData = async () => {
    if (!window.confirm('确定清空全部日记吗？此操作无法撤销。')) return;
    if (!window.confirm('最后确认：永久删除所有 MoodInk 日记？')) return;
    try {
      await window.moodink.entries.clear();
      setEntries([]);
      setVisibleCount(PAGE_SIZE);
      setSettingsOpen(false);
      setDetailEntry(null);
      showToast('本地日记已全部清空');
    } catch {
      showToast('清空失败，请稍后再试');
    }
  };

  return (
    <div className={`app-shell${ready ? ' ready' : ''}`}>
      <header className="header">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true" />
          <div className="brand-name">
            MoodInk <span>情绪日记</span>
          </div>
        </div>
        <div className="header-meta">
          <span className="current-date">
            {now.getFullYear()}年{formatChineseDate(now)} · {weekday}
          </span>
          <span className="entry-total">
            <strong>{entries.length}</strong>篇记录
          </span>
          <div
            className="language-switch"
            role="group"
            aria-label="日记输入语言"
          >
            {(['zh', 'en'] as const).map((language) => (
              <button
                className={`language-option${
                  preferences.inputLanguage === language ? ' active' : ''
                }`}
                type="button"
                key={language}
                aria-pressed={preferences.inputLanguage === language}
                onClick={() => changeLanguage(language)}
              >
                {language === 'zh' ? '中文' : 'EN'}
              </button>
            ))}
          </div>
          <button
            className="icon-button"
            type="button"
            aria-label="打开设置"
            title="设置"
            onClick={() => setSettingsOpen(true)}
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21h-4v-.09A1.7 1.7 0 0 0 8.6 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3v-4h.09A1.7 1.7 0 0 0 4.6 8.6a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3h4v.09A1.7 1.7 0 0 0 15.4 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9c.13.37.35.7.65.96.3.26.68.4 1.07.4H21v4h-.09A1.7 1.7 0 0 0 19.4 15Z" />
            </svg>
          </button>
        </div>
      </header>

      <div className="workspace">
        <main className="writing-room">
          <div className="writing-wrap">
            <div className="day-kicker">TODAY · {englishWeekday}</div>
            <h1 className="day-title">{formatChineseDate(now)}</h1>
            <p className="day-prompt">{copy.prompt}</p>
            <Editor
              value={preferences.draft}
              language={preferences.inputLanguage}
              analyzing={analyzing}
              onChange={updateDraft}
              onAnalyze={handleAnalyze}
            />
            {error ? (
              <div className="error-box show" role="alert">
                <span>{error}</span>
                <div className="error-actions">
                  <button
                    className="text-button"
                    type="button"
                    onClick={handleAnalyze}
                  >
                    重试分析
                  </button>
                  <button
                    className="text-button"
                    type="button"
                    onClick={() => setManualOpen(true)}
                  >
                    改为手动记录
                  </button>
                </div>
              </div>
            ) : null}
            {result ? (
              <AnalysisResult
                emotion={result.emotion}
                language={result.language}
              />
            ) : null}
          </div>
        </main>
        <HistoryPanel
          entries={entries}
          visibleCount={visibleCount}
          onSelect={setDetailEntry}
          onLoadMore={() => setVisibleCount((current) => current + PAGE_SIZE)}
        />
      </div>
      <Trajectory entries={entries} />

      {settingsOpen ? (
        <SettingsModal
          open
          hasApiKey={hasApiKey}
          onClose={() => setSettingsOpen(false)}
          onSaveKey={saveApiKey}
          onRemoveKey={removeApiKey}
          onClearData={clearData}
        />
      ) : null}
      {manualOpen ? (
        <ManualModal
          open
          language={preferences.inputLanguage}
          onClose={() => setManualOpen(false)}
          onSave={(emotion) =>
            saveEntry(
              preferences.draft.trim(),
              preferences.inputLanguage,
              emotion,
            )
          }
        />
      ) : null}
      <DetailModal entry={detailEntry} onClose={() => setDetailEntry(null)} />
      <div className={`toast${toast ? ' show' : ''}`} role="status">
        {toast}
      </div>
    </div>
  );
}
