import { INPUT_COPY } from '../shared/copy';
import { normalizeAnalysis } from '../shared/emotions';
import type {
  AnalysisErrorShape,
  AnalysisRequest,
  EmotionAnalysis,
} from '../shared/types';

const API_URL = 'https://api.deepseek.com/chat/completions';
const MODEL = 'deepseek-v4-flash';
const REQUEST_TIMEOUT_MS = 30_000;

export class AnalysisError extends Error {
  constructor(
    public readonly code: AnalysisErrorShape['code'],
    message: string,
  ) {
    super(message);
    this.name = 'AnalysisError';
  }
}

function parseResponseText(
  rawText: string,
  language: AnalysisRequest['language'],
): EmotionAnalysis {
  const cleaned = rawText.trim().replace(/```json|```/gi, '').trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new AnalysisError(
      'INVALID_RESPONSE',
      'DeepSeek 返回了无效结果',
    );
  }

  try {
    return normalizeAnalysis(parsed, language);
  } catch (error) {
    throw new AnalysisError(
      'INVALID_RESPONSE',
      error instanceof Error ? error.message : 'DeepSeek 返回了无效结果',
    );
  }
}

export interface AnalysisServiceOptions {
  getApiKey: () => Promise<string | null>;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
  e2eMode?: string;
}

export class AnalysisService {
  private readonly fetchFn: typeof fetch;
  private readonly timeoutMs: number;

  constructor(private readonly options: AnalysisServiceOptions) {
    this.fetchFn = options.fetchFn ?? fetch;
    this.timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
  }

  async run(request: AnalysisRequest): Promise<EmotionAnalysis> {
    const content = request.content.trim();
    if (content.length < 10) {
      throw new AnalysisError('INVALID_RESPONSE', '日记至少需要 10 个字符');
    }
    if (content.length > 2000) {
      throw new AnalysisError('INVALID_RESPONSE', '日记不能超过 2000 个字符');
    }
    if (request.language !== 'zh' && request.language !== 'en') {
      throw new AnalysisError('INVALID_RESPONSE', '不支持的输入语言');
    }

    if (this.options.e2eMode === 'success') {
      return normalizeAnalysis(
        {
          label: request.language === 'en' ? '兴奋' : '平静',
          intensity: 4,
          insight:
            request.language === 'en'
              ? 'You are moving forward with quiet confidence.'
              : '你正在安稳地向前走',
          keywords:
            request.language === 'en'
              ? ['confidence', 'progress', 'calm']
              : ['安稳', '前行', '觉察'],
        },
        request.language,
      );
    }
    if (this.options.e2eMode === 'failure') {
      throw new AnalysisError('API_ERROR', '模拟的 DeepSeek 服务错误');
    }

    const apiKey = await this.options.getApiKey();
    if (!apiKey) {
      throw new AnalysisError(
        'MISSING_API_KEY',
        '请先在右上角设置中填写 DeepSeek API Key',
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await this.fetchFn(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: MODEL,
          messages: [
            {
              role: 'system',
              content: INPUT_COPY[request.language].systemPrompt,
            },
            { role: 'user', content },
          ],
          response_format: { type: 'json_object' },
          thinking: { type: 'disabled' },
          temperature: 0.2,
          max_tokens: 300,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let message = `DeepSeek API 请求失败（${response.status}）`;
        try {
          const errorPayload = (await response.json()) as {
            error?: { message?: string };
          };
          message = errorPayload.error?.message || message;
        } catch {
          // Keep the HTTP status fallback.
        }
        throw new AnalysisError('API_ERROR', message);
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const rawText = data.choices?.[0]?.message?.content;
      if (!rawText) {
        throw new AnalysisError(
          'INVALID_RESPONSE',
          'DeepSeek 没有返回可解析的分析结果',
        );
      }
      return parseResponseText(rawText, request.language);
    } catch (error) {
      if (error instanceof AnalysisError) throw error;
      if (
        controller.signal.aborted ||
        (error &&
          typeof error === 'object' &&
          'name' in error &&
          error.name === 'AbortError')
      ) {
        throw new AnalysisError('TIMEOUT', 'DeepSeek 请求超时，请稍后重试');
      }
      throw new AnalysisError(
        'NETWORK_ERROR',
        '无法连接 DeepSeek，请检查网络后重试',
      );
    } finally {
      clearTimeout(timer);
    }
  }
}

export { parseResponseText };
