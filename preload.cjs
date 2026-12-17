const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('sensor', {
  improv: (first, second) => ipcRenderer.invoke('improv', first, second),
  start: () => ipcRenderer.invoke('camera', true),
  stop: () => ipcRenderer.invoke('camera', false),
  listen: receive => { ipcRenderer.on('frame', (_, data) => receive(data)) }
})
