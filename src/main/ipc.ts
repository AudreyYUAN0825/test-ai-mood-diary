import type { IpcMain, IpcMainInvokeEvent } from 'electron';
import { IPC_CHANNELS } from '../shared/channels';
import type {
  AnalysisRequest,
  CreateEntryInput,
  Preferences,
} from '../shared/types';
import type { AnalysisService } from './analysis';
import type { ApiKeyStore } from './key-store';
import type { JournalStore } from './storage';

interface IpcDependencies {
  ipcMain: IpcMain;
  store: JournalStore;
  keyStore: ApiKeyStore;
  analysis: AnalysisService;
  developmentUrl?: string;
}

function assertTrustedSender(
  event: IpcMainInvokeEvent,
  developmentUrl?: string,
): void {
  if (event.senderFrame !== event.sender.mainFrame) {
    throw new Error('拒绝来自子框架的 IPC 请求');
  }

  const senderUrl = event.senderFrame.url;
  if (developmentUrl) {
    const expectedOrigin = new URL(developmentUrl).origin;
    if (new URL(senderUrl).origin !== expectedOrigin) {
      throw new Error('拒绝来自未知来源的 IPC 请求');
    }
    return;
  }

  if (!senderUrl.startsWith('file://')) {
    throw new Error('拒绝来自未知来源的 IPC 请求');
  }
}

export function registerIpcHandlers({
  ipcMain,
  store,
  keyStore,
  analysis,
  developmentUrl,
}: IpcDependencies): void {
  const handle = <T extends unknown[], R>(
    channel: string,
    handler: (event: IpcMainInvokeEvent, ...args: T) => Promise<R>,
  ) => {
    ipcMain.handle(channel, async (event, ...args: T) => {
      assertTrustedSender(event, developmentUrl);
      return handler(event, ...args);
    });
  };

  handle(IPC_CHANNELS.entriesList, async () => store.listEntries());
  handle(
    IPC_CHANNELS.entriesCreate,
    async (_event, input: CreateEntryInput) => store.createEntry(input),
  );
  handle(IPC_CHANNELS.entriesClear, async () => store.clearEntries());

  handle(IPC_CHANNELS.settingsHasApiKey, async () => keyStore.has());
  handle(
    IPC_CHANNELS.settingsSaveApiKey,
    async (_event, apiKey: string) => {
      if (typeof apiKey !== 'string') throw new Error('API Key 格式无效');
      await keyStore.save(apiKey);
    },
  );
  handle(IPC_CHANNELS.settingsRemoveApiKey, async () => keyStore.remove());

  handle(IPC_CHANNELS.preferencesLoad, async () => store.loadPreferences());
  handle(
    IPC_CHANNELS.preferencesSave,
    async (_event, preferences: Preferences) =>
      store.savePreferences(preferences),
  );
  handle(
    IPC_CHANNELS.analysisRun,
    async (_event, request: AnalysisRequest) => analysis.run(request),
  );
}

export { assertTrustedSender };
