import { describe, expect, it, vi } from 'vitest';
import { AnalysisError, AnalysisService, parseResponseText } from './analysis';

const validRequest = {
  content: '今天完成了重要的工作，心里很踏实。',
  language: 'zh' as const,
};

describe('AnalysisService', () => {
  it('sends the expected request and parses JSON mode output', async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  label: '感恩',
                  intensity: 4,
                  insight: '你珍惜今天的收获',
                  keywords: ['收获', '踏实', '感恩'],
                }),
              },
            },
          ],
        }),
        { status: 200 },
      ),
    );
    const service = new AnalysisService({
      getApiKey: async () => 'secret',
      fetchFn,
    });

    await expect(service.run(validRequest)).resolves.toMatchObject({
      label: '感恩',
      intensity: 4,
    });

    const [, request] = fetchFn.mock.calls[0];
    const body = JSON.parse(String(request.body));
    expect(body.model).toBe('deepseek-v4-flash');
    expect(body.response_format).toEqual({ type: 'json_object' });
    expect(body.thinking).toEqual({ type: 'disabled' });
    expect(request.headers.Authorization).toBe('Bearer secret');
  });

  it('handles missing keys, API errors and malformed responses', async () => {
    const missingKey = new AnalysisService({
      getApiKey: async () => null,
    });
    await expect(missingKey.run(validRequest)).rejects.toMatchObject({
      code: 'MISSING_API_KEY',
    });

    const apiError = new AnalysisService({
      getApiKey: async () => 'secret',
      fetchFn: vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ error: { message: '额度不足' } }),
          { status: 402 },
        ),
      ),
    });
    await expect(apiError.run(validRequest)).rejects.toEqual(
      new AnalysisError('API_ERROR', '额度不足'),
    );

    expect(() => parseResponseText('not-json', 'zh')).toThrow(
      'DeepSeek 返回了无效结果',
    );
  });

  it('maps aborted requests to a timeout error', async () => {
    const service = new AnalysisService({
      getApiKey: async () => 'secret',
      timeoutMs: 1,
      fetchFn: vi.fn((_url, init) => {
        return new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        });
      }) as typeof fetch,
    });

    await expect(service.run(validRequest)).rejects.toMatchObject({
      code: 'TIMEOUT',
    });
  });
});
