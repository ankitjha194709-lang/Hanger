const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  storeGet: (key) => ipcRenderer.invoke('store-get', key),
  storeSet: (key, val) => ipcRenderer.invoke('store-set', key, val)
});

contextBridge.exposeInMainWorld('electron', {
  closeSplash: () => ipcRenderer.send('close-splash')
});
