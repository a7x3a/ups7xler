const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  onBackendLog: (callback) => ipcRenderer.on('backend-log', (_event, value) => callback(value)),
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  deleteJob: (jobId) => ipcRenderer.invoke('delete-job', jobId),
});
