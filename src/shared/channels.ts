export const IPC_CHANNELS = {
  entriesList: 'entries:list',
  entriesCreate: 'entries:create',
  entriesClear: 'entries:clear',
  settingsHasApiKey: 'settings:has-api-key',
  settingsSaveApiKey: 'settings:save-api-key',
  settingsRemoveApiKey: 'settings:remove-api-key',
  preferencesLoad: 'preferences:load',
  preferencesSave: 'preferences:save',
  analysisRun: 'analysis:run',
} as const;
