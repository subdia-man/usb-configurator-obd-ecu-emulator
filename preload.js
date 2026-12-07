const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  getPorts: () => ipcRenderer.invoke('get-ports'),
  saveJson: (settings) => ipcRenderer.invoke('save-json', settings),
  loadJson: () => ipcRenderer.invoke('load-json'),
  sendBinary: (payload) => ipcRenderer.invoke('send-binary', payload),
  onProgress: (callback) => ipcRenderer.on('transfer-progress', (_event, value) => callback(value))
});
