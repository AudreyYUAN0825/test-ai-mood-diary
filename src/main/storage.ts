import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { formatIsoDate, formatTime } from '../shared/date';
import { normalizeAnalysis } from '../shared/emotions';
import type {
  CreateEntryInput,
  InputLanguage,
  JournalEntry,
  PersistedData,
  Preferences,
} from '../shared/types';

const DATA_FILE = 'moodink-data.json';

const DEFAULT_DATA: PersistedData = {
  version: 1,
  entries: [],
  preferences: {
    draft: '',
    inputLanguage: 'zh',
  },
};

function clone<T>(value: T): T {
  return structuredClone(value);
}

function isLanguage(value: unknown): value is InputLanguage {
  return value === 'zh' || value === 'en';
}

function normalizeEntry(value: unknown): JournalEntry | null {
  if (!value || typeof value !== 'object') return null;
  const item = value as Record<string, unknown>;
  const language = isLanguage(item.language) ? item.language : 'zh';
  const content = typeof item.content === 'string' ? item.content.slice(0, 2000) : '';
  const createdAt = Number(item.createdAt);

  if (
    typeof item.id !== 'string' ||
    !content ||
    !Number.isFinite(createdAt) ||
    typeof item.date !== 'string' ||
    typeof item.time !== 'string'
  ) {
    return null;
  }

  try {
    return {
      id: item.id,
      createdAt,
      date: item.date,
      time: item.time,
      content,
      language,
      wordCount: content.length,
      emotion: normalizeAnalysis(item.emotion, language),
    };
  } catch {
    return null;
  }
}

export function normalizePersistedData(value: unknown): PersistedData {
  if (!value || typeof value !== 'object') return clone(DEFAULT_DATA);
  const candidate = value as Record<string, unknown>;
  const rawPreferences =
    candidate.preferences && typeof candidate.preferences === 'object'
      ? (candidate.preferences as Record<string, unknown>)
      : {};
  const entries = Array.isArray(candidate.entries)
    ? candidate.entries
        .map(normalizeEntry)
        .filter((entry): entry is JournalEntry => entry !== null)
        .sort((a, b) => b.createdAt - a.createdAt)
    : [];

  return {
    version: 1,
    entries,
    preferences: {
      draft:
        typeof rawPreferences.draft === 'string'
          ? rawPreferences.draft.slice(0, 2000)
          : '',
      inputLanguage: isLanguage(rawPreferences.inputLanguage)
        ? rawPreferences.inputLanguage
        : 'zh',
    },
  };
}

export class JournalStore {
  private readonly filePath: string;
  private cache: PersistedData | null = null;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(
    userDataPath: string,
    private readonly now: () => Date = () => new Date(),
  ) {
    this.filePath = path.join(userDataPath, DATA_FILE);
  }

  async listEntries(): Promise<JournalEntry[]> {
    const data = await this.load();
    return clone(data.entries);
  }

  async createEntry(input: CreateEntryInput): Promise<JournalEntry> {
    const content = input.content.trim().slice(0, 2000);
    if (!content) throw new Error('日记正文不能为空');
    if (!isLanguage(input.language)) throw new Error('不支持的输入语言');

    const emotion = normalizeAnalysis(input.emotion, input.language);
    const now = this.now();
    const entry: JournalEntry = {
      id: randomUUID(),
      createdAt: now.getTime(),
      date: formatIsoDate(now),
      time: formatTime(now),
      content,
      language: input.language,
      wordCount: content.length,
      emotion,
    };

    await this.update((data) => ({
      ...data,
      entries: [entry, ...data.entries].sort(
        (a, b) => b.createdAt - a.createdAt,
      ),
    }));

    return clone(entry);
  }

  async clearEntries(): Promise<void> {
    await this.update((data) => ({ ...data, entries: [] }));
  }

  async loadPreferences(): Promise<Preferences> {
    const data = await this.load();
    return clone(data.preferences);
  }

  async savePreferences(preferences: Preferences): Promise<Preferences> {
    const normalized: Preferences = {
      draft: String(preferences.draft ?? '').slice(0, 2000),
      inputLanguage: isLanguage(preferences.inputLanguage)
        ? preferences.inputLanguage
        : 'zh',
    };
    await this.update((data) => ({ ...data, preferences: normalized }));
    return clone(normalized);
  }

  private async load(): Promise<PersistedData> {
    if (this.cache) return this.cache;

    try {
      const raw = await readFile(this.filePath, 'utf8');
      this.cache = normalizePersistedData(JSON.parse(raw));
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== 'ENOENT') {
        await this.preserveCorruptFile();
      }
      this.cache = clone(DEFAULT_DATA);
      await this.write(this.cache);
    }
    return this.cache;
  }

  private async preserveCorruptFile(): Promise<void> {
    try {
      await rename(this.filePath, `${this.filePath}.corrupt-${Date.now()}`);
    } catch {
      // The recovery write below remains the source of truth.
    }
  }

  private async update(
    updater: (data: PersistedData) => PersistedData,
  ): Promise<void> {
    const operation = this.writeQueue.then(async () => {
      const current = clone(await this.load());
      const next = normalizePersistedData(updater(current));
      await this.write(next);
      this.cache = next;
    });
    this.writeQueue = operation.catch(() => undefined);
    return operation;
  }

  private async write(data: PersistedData): Promise<void> {
    await mkdir(path.dirname(this.filePath), { recursive: true });
    const temporaryPath = `${this.filePath}.tmp`;
    await writeFile(temporaryPath, `${JSON.stringify(data, null, 2)}\n`, {
      encoding: 'utf8',
      mode: 0o600,
    });
    await rename(temporaryPath, this.filePath);
  }
}
