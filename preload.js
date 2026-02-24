const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    // Window Controls
    minimize: () => ipcRenderer.send('minimize'),
    close: () => ipcRenderer.send('close'),

    // Cash Operations
    openCash: (data) => ipcRenderer.invoke('cash:open', data),
    getCashStatus: () => ipcRenderer.invoke('cash:getStatus'),
    addCashMovement: (data) => ipcRenderer.invoke('cash:movement', data),
    closeCash: (data) => ipcRenderer.invoke('cash:close', data),

    // Sales & Fiscal
    listSales: (filters) => ipcRenderer.invoke('sales:list', filters),

    // Settings
    getSetting: (key) => ipcRenderer.invoke('settings:get', key),
    setSetting: (data) => ipcRenderer.invoke('settings:set', data),

    // Logs
    addLog: (data) => ipcRenderer.invoke('logs:add', data),

    // Generic
    send: (channel, data) => ipcRenderer.send(channel, data),
    on: (channel, func) => ipcRenderer.on(channel, (event, ...args) => func(...args)),
});
