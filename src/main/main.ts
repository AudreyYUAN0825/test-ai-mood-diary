import path from 'node:path';
import {
  app,
  BrowserWindow,
  ipcMain,
  safeStorage,
  shell,
} from 'electron';
import { AnalysisService } from './analysis';
import { registerIpcHandlers } from './ipc';
import { ApiKeyStore } from './key-store';
import { installApplicationMenu } from './menu';
import { JournalStore } from './storage';

declare const MAIN_WINDOW_VITE_DEV_SERVER_URL: string | undefined;
declare const MAIN_WINDOW_VITE_NAME: string;

if (process.env.MOODINK_USER_DATA_DIR) {
  app.setPath('userData', process.env.MOODINK_USER_DATA_DIR);
}

function createWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 920,
    minHeight: 680,
    show: false,
    title: 'MoodInk',
    backgroundColor: '#f5f0e7',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 18, y: 18 },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
    },
  });

  window.once('ready-to-show', () => window.show());
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url);
    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (event) => event.preventDefault());

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    void window.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    void window.loadFile(
      path.join(
        __dirname,
        `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`,
      ),
    );
  }

  if (process.env.MOODINK_E2E === '1') {
    window.webContents.once('did-finish-load', () => {
      window.webContents.send('moodink:e2e-ready');
    });
  }

  return window;
}

app.whenReady().then(() => {
  const userDataPath = app.getPath('userData');
  const store = new JournalStore(userDataPath);
  const keyStore = new ApiKeyStore(userDataPath, safeStorage);
  const analysis = new AnalysisService({
    getApiKey: () => keyStore.read(),
    e2eMode: process.env.MOODINK_E2E_AI_MODE,
  });

  registerIpcHandlers({
    ipcMain,
    store,
    keyStore,
    analysis,
    developmentUrl: MAIN_WINDOW_VITE_DEV_SERVER_URL,
  });
  installApplicationMenu();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' || process.env.MOODINK_E2E === '1') {
    app.quit();
  }
});
