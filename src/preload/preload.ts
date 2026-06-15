import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../shared/channels';
import type { MoodInkApi } from '../shared/types';

const api: MoodInkApi = {
  entries: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.entriesList),
    create: (input) => ipcRenderer.invoke(IPC_CHANNELS.entriesCreate, input),
    clear: () => ipcRenderer.invoke(IPC_CHANNELS.entriesClear),
  },
  settings: {
    hasApiKey: () => ipcRenderer.invoke(IPC_CHANNELS.settingsHasApiKey),
    saveApiKey: (apiKey) =>
      ipcRenderer.invoke(IPC_CHANNELS.settingsSaveApiKey, apiKey),
    removeApiKey: () =>
      ipcRenderer.invoke(IPC_CHANNELS.settingsRemoveApiKey),
  },
  preferences: {
    load: () => ipcRenderer.invoke(IPC_CHANNELS.preferencesLoad),
    save: (preferences) =>
      ipcRenderer.invoke(IPC_CHANNELS.preferencesSave, preferences),
  },
  analysis: {
    run: (request) => ipcRenderer.invoke(IPC_CHANNELS.analysisRun, request),
  },
};

contextBridge.exposeInMainWorld('moodink', Object.freeze(api));
