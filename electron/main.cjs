const { app, BrowserWindow, ipcMain, protocol, net, session, shell } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const DIST = path.join(__dirname, '..', 'dist');
let win, locked = false;
// The posture model needs WebGL. This lets it run in software on laptops without a usable GPU. Only our own files are ever loaded.
app.commandLine.appendSwitch('enable-unsafe-swiftshader');
// A real origin (not file://) so the camera, WebAssembly and saved data all behave.
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

function setLock(on) {
  locked = on;
  win.setKiosk(on);
  win.setAlwaysOnTop(on, 'screen-saver');
  if (on) win.focus();
}
function create() {
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 380, minHeight: 600, backgroundColor: '#000000', autoHideMenuBar: true, title: 'Chalkline',
    icon: path.join(DIST, 'icon-512.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://chalkline/')) e.preventDefault(); });
  // Reloading would strand a locked window, so release it whenever the page goes away.
  win.webContents.on('render-process-gone', () => setLock(false));
  win.webContents.on('did-start-loading', () => { if (locked) setLock(false); });
  win.on('blur', () => { if (locked) setTimeout(() => locked && win && win.focus(), 150); });
  win.on('closed', () => { win = null; });
  win.loadURL('app://chalkline/index.html');
}
app.whenReady().then(() => {
  protocol.handle('app', (req) => {
    const file = path.normalize(path.join(DIST, decodeURIComponent(new URL(req.url).pathname)));
    if (file !== DIST && !file.startsWith(DIST + path.sep)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  const ok = new Set(['media', 'notifications', 'fullscreen']);
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(ok.has(perm) && wc.getURL().startsWith('app://chalkline/')));
  ipcMain.handle('lock', (e, on) => { if (win && e.sender === win.webContents) setLock(on === true); });
  create();
  app.on('activate', () => { if (!win) create(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
