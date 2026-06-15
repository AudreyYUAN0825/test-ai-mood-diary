# MoodInk · AI 情绪日记本

一个纯 HTML、CSS、JavaScript 实现的 AI 情绪日记。

## 使用

1. 使用现代浏览器直接打开 `index.html`。
2. 点击右上角设置按钮，填入 DeepSeek API Key。
3. 在右上角选择“中文”或“EN”，用对应语言写下不少于 10 个字符。
4. 点击“分析情绪”。

日记内容保存在浏览器 IndexedDB，API Key 保存在 localStorage。仅在进行情绪分析时，当前日记正文会发送给 DeepSeek API。
输入语言偏好会保存在当前浏览器中，AI 洞察和关键词会使用所选语言返回。

API Base URL 为 `https://api.deepseek.com`，当前分析模型为 `deepseek-v4-flash`。请求使用 OpenAI 兼容的 Chat Completions `messages` 结构和 JSON mode。

## 本地预览

如果浏览器限制 `file://` 页面的存储或网络请求，可在此目录运行：

```bash
python3 -m http.server 8000
```

然后访问 `http://localhost:8000`。
