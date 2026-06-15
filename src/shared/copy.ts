import type { InputLanguage } from './types';

export const INPUT_COPY: Record<
  InputLanguage,
  {
    htmlLang: string;
    prompt: string;
    placeholder: string;
    inputLabel: string;
    editorLabel: string;
    analyze: string;
    analyzing: string;
    systemPrompt: string;
  }
> = {
  zh: {
    htmlLang: 'zh-CN',
    prompt: '此刻，心里是什么天气？',
    placeholder: '慢慢写下来。不必完整，也不必正确……',
    inputLabel: '日记正文（中文）',
    editorLabel: '用中文写日记',
    analyze: '分析情绪',
    analyzing: '正在感受…',
    systemPrompt: `你是一个中文情绪分析助手。用户会输入中文日记。只输出以下格式的纯JSON，不要任何解释或markdown：
{
  "label": "开心|平静|悲伤|焦虑|愤怒|感恩|迷茫|兴奋 之一",
  "intensity": 1到5的整数,
  "insight": "中文的一句话洞察，直指状态本质，不超过20字",
  "keywords": ["中文词1", "中文词2", "中文词3"]
}`,
  },
  en: {
    htmlLang: 'en',
    prompt: 'What is the weather inside you right now?',
    placeholder:
      'Write it down slowly. It does not need to be complete or perfect...',
    inputLabel: 'Journal entry in English',
    editorLabel: 'Write a journal entry in English',
    analyze: 'Analyze mood',
    analyzing: 'Listening...',
    systemPrompt: `You are an emotion analysis assistant. The user will write a journal entry in English. Return only valid JSON in this exact shape, with no explanation or markdown:
{
  "label": "开心|平静|悲伤|焦虑|愤怒|感恩|迷茫|兴奋",
  "intensity": an integer from 1 to 5,
  "insight": "one concise insight in English, no more than 80 characters",
  "keywords": ["English keyword 1", "English keyword 2", "English keyword 3"]
}
The label must remain one of the listed Chinese values for application compatibility.`,
  },
};
