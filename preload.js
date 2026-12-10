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
  fetchEcuCatalog: () => ipcRenderer.invoke('fetch-ecu-catalog'),
  downloadEcuSlot: (slotIndex) => ipcRenderer.invoke('download-ecu-slot', slotIndex),
  deleteEcuSlot: (slotIndex) => ipcRenderer.invoke('delete-ecu-slot', slotIndex),
  onProgress: (callback) => ipcRenderer.on('transfer-progress', (_event, value) => callback(value)),
  onDisconnected: (callback) => ipcRenderer.on('device-disconnected', (_event, reason) => callback(reason)),
  onSerialLog: (callback) => ipcRenderer.on('serial-log', (_event, entry) => callback(entry)),
  saveLog: (payload) => ipcRenderer.invoke('save-log', payload)
});
