const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  getPorts: () => ipcRenderer.invoke('get-ports'),
  saveAndSend: (payload) => ipcRenderer.invoke('save-and-send', payload),
  // Подписка на события прогресса от главного процесса
  onProgress: (callback) => ipcRenderer.on('transfer-progress', (_event, value) => callback(value))
});
