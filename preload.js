/**
 * @file preload.js
 * @description Secure Electron preload script exposing minimal native desktop APIs
 * (Gateway base URL and CSV file save dialog) to the renderer process.
 */

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopApi', {
    apiBaseUrl: 'http://127.0.0.1:4100/api',
    exportCsv: (filename, content) => ipcRenderer.invoke('export-csv', { filename, content }),
    quitApp: () => ipcRenderer.invoke('quit-app')
});
