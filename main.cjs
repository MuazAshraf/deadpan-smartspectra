const { app, BrowserWindow, ipcMain, session } = require('electron')
const { parseEnv } = require('node:util')
const { existsSync, readFileSync } = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const env = path.join(__dirname, '.env')
function readKey(name) {
  return process.env[name] ||
    (existsSync(env) && parseEnv(readFileSync(env, 'utf8'))[name])
}
const home = pathToFileURL(path.join(__dirname, 'index.html')).href

// The native SDK owns the camera. Only a score, timestamp or UI hint crosses IPC.
let camera, pending
let writer
let draining = Promise.resolve()
function stop() {
  writer?.abort()
  writer = null
  pending = null
  if (camera) {
    const current = camera
    camera = null
    draining = current.stopAsync().finally(() => current.destroy()).catch(() => {
      // Close the process if native teardown cannot guarantee release.
      app.exit(1)
    })
  }
  return draining
}

app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 1240, height: 810, minWidth: 940, minHeight: 660,
    backgroundColor: '#170a11', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), sandbox: true, contextIsolation: true }
  })
  const web = win.webContents
  web.setWindowOpenHandler(() => ({ action: 'deny' }))
  web.on('will-navigate', e => e.preventDefault())
  session.defaultSession.setPermissionRequestHandler((_w, _p, grant) => grant(false))

  const local = event => event.sender === web && event.senderFrame === web.mainFrame && web.getURL() === home
  ipcMain.handle('improv', async (event, first, second) => {
    if (!local(event) || writer) return
    writer = new AbortController()
    const signal = AbortSignal.any([writer.signal, AbortSignal.timeout(9500)])
    try {
      return await require('./improv.cjs').improv(readKey('OPENAI_API_KEY'), first, second, signal)
    } catch {
      return null
    }
  })
  ipcMain.handle('camera', async (event, on) => {
    if (!local(event)) return
    if (!on) return stop()
    const key = readKey('SMARTSPECTRA_API_KEY')
    if (!key) return 'Set SMARTSPECTRA_API_KEY in your Deadpan .env and restart, or play in practice mode.'
    if (camera || pending) return
    const request = pending = Symbol()
    const problem = 'Camera unavailable. Check camera access and your SmartSpectra key, then retry.'
    try {
      await draining
      if (pending !== request || web.isDestroyed()) return
      pending = null
      const { openCamera } = require('./camera.cjs')
      const active = () => camera === source && !web.isDestroyed()
      const source = openCamera(key, frame => {
        if (active()) web.send('frame', frame)
      }, () => {
        if (!active()) return
        web.send('frame', { error: problem })
        void stop()
      })
      camera = source
      source.start()
    } catch {
      await stop()
      return problem
    }
  })
  web.on('render-process-gone', stop)
  web.on('did-start-loading', stop)
  win.on('close', e => {
    e.preventDefault()
    stop().then(() => { if (!win.isDestroyed()) win.destroy() })
  })
  win.loadURL(home)
})
app.on('window-all-closed', () => app.quit())
