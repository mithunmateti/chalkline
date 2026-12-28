const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktop', { lock: (on) => ipcRenderer.invoke('lock', on) });
