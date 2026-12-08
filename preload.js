const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  getPorts: () => ipcRenderer.invoke('get-ports'),
  connectDevice: (payload) => ipcRenderer.invoke('connect-device', payload),
  disconnectDevice: () => ipcRenderer.invoke('disconnect-device'),
  saveJson: (settings) => ipcRenderer.invoke('save-json', settings),
  loadJson: () => ipcRenderer.invoke('load-json'),
  saveBin: (settings) => ipcRenderer.invoke('save-bin', settings),
  previewBin: (settings) => ipcRenderer.invoke('preview-bin', settings),
  sendBinary: (settings) => ipcRenderer.invoke('send-binary', settings),
  onProgress: (callback) => ipcRenderer.on('transfer-progress', (_event, value) => callback(value)),
  onDisconnected: (callback) => ipcRenderer.on('device-disconnected', (_event, reason) => callback(reason))
});
