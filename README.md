# MoodInk · AI 情绪日记本

MoodInk 是一个使用 Electron、React 和 TypeScript 构建的 macOS 情绪日记客户端。日记和草稿只保存在本机，DeepSeek API Key 由 macOS Keychain 加密。

## 功能

- 中文和英文日记输入，自动保存未完成草稿
- DeepSeek 情绪分析、情绪强度、关键词和简短洞察
- AI 请求失败时可手动选择情绪并保存
- 本地历史记录、详情查看、分页和最近 30 篇情绪轨迹
- `Command/Ctrl + Enter` 快捷分析
- 双重确认后清空全部本地日记

## 技术结构

- `src/main`：Electron 主进程、本地持久化、Keychain 和 DeepSeek 请求
- `src/preload`：通过 `contextBridge` 暴露最小类型化 IPC API
- `src/renderer`：React 界面
- `src/shared`：主进程和渲染进程共享的类型及领域逻辑

窗口启用了 `contextIsolation` 和 sandbox，关闭了 `nodeIntegration`。渲染进程无法访问文件系统、Node.js 或 API Key 明文。

## 开发

要求：

- Node.js 22 或更高版本
- npm 10 或更高版本
- macOS（打包 DMG 时需要）

```bash
npm install
npm start
```

## 测试与验证

```bash
npm run lint
npm run typecheck
npm test
npm run test:e2e
```

Electron E2E 测试使用独立的临时 `userData` 目录和主进程模拟 AI，不会调用真实 DeepSeek API，也不会读取或修改真实日记。

完整验收：

```bash
npm run verify
```

该命令依次执行 lint、类型检查、Vitest、Playwright Electron E2E、生产构建和 macOS Apple Silicon 安装包生成。

## 构建与打包

生成可运行的 `.app`：

```bash
npm run build
```

生成 Apple Silicon DMG 和 ZIP：

```bash
npm run make
```

输出位于 `out/`。本地构建默认不签名。发布时可设置：

```bash
export APPLE_IDENTITY="Developer ID Application: ..."
```

Forge 会使用该身份进行签名。公证凭据应通过 CI 的安全环境变量或 Keychain profile 配置，不应写入仓库。

## 本地数据与隐私

应用数据位于 Electron 的 `userData` 目录，macOS 默认路径为：

```text
~/Library/Application Support/MoodInk/
```

- `moodink-data.json`：日记、草稿和输入语言偏好
- `deepseek-key.enc`：经 Electron `safeStorage` 和 macOS Keychain 加密的 API Key

数据文件使用临时文件加原子替换写入。若 JSON 损坏，原文件会重命名为 `moodink-data.json.corrupt-*`，应用随后恢复一个空数据文件。

只有点击“分析情绪”时，当前日记正文才会发送至 `https://api.deepseek.com`。自动化测试不发送网络请求。

## DeepSeek

当前模型为 `deepseek-v4-flash`，使用 OpenAI 兼容的 Chat Completions、JSON Output，并显式关闭 thinking mode。真实 API 冒烟测试需在应用设置中自行配置 Key。

## 数据迁移

桌面版使用独立数据目录，不会自动读取旧浏览器版的 IndexedDB 或 localStorage。
