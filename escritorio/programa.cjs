// QWERTY como programa de escritorio: abre el juego guardado en juego/ sin necesitar internet.
const { app, BrowserWindow, Menu, protocol, net, shell, session } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

const RAIZ = path.join(__dirname, 'juego');
const INICIO = 'app://qwerty/index.html';
const MAC = process.platform === 'darwin';
let ventana = null;

// dirección propia (app://qwerty) para que funcionen los módulos y se guarde el progreso
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

function servir(req) {
  let ruta = decodeURIComponent(new URL(req.url).pathname);
  if (ruta.endsWith('/')) ruta += 'index.html';
  const archivo = path.normalize(path.join(RAIZ, ruta));
  if (!archivo.startsWith(RAIZ + path.sep)) return new Response('', { status: 403 });
  return net.fetch(pathToFileURL(archivo).href).catch(() => new Response('', { status: 404 }));
}

const completa = () => ventana?.setFullScreen(!ventana.isFullScreen());

function abrir() {
  ventana = new BrowserWindow({
    width: 1280, height: 800, minWidth: 900, minHeight: 560,
    title: 'QWERTY', backgroundColor: '#03060b', show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  ventana.once('ready-to-show', () => ventana.show());
  ventana.on('closed', () => { ventana = null; });
  // F11 = pantalla completa
  ventana.webContents.on('before-input-event', (e, t) => { if (t.type === 'keyDown' && t.key === 'F11') { completa(); e.preventDefault(); } });
  // cualquier enlace de fuera se abre en el navegador, nunca dentro del juego
  ventana.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) shell.openExternal(url); return { action: 'deny' }; });
  ventana.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://qwerty/')) e.preventDefault(); });
  ventana.loadURL(INICIO);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (ventana) { if (ventana.isMinimized()) ventana.restore(); ventana.focus(); } });
  app.whenReady().then(() => {
    protocol.handle('app', servir);
    const PERMISOS = ['pointerLock', 'fullscreen', 'clipboard-sanitized-write'];
    session.defaultSession.setPermissionRequestHandler((_, permiso, ok) => ok(PERMISOS.includes(permiso)));
    // En Windows va sin menú: Ctrl+W o Ctrl+R cerrarían o reiniciarían el juego a media partida
    Menu.setApplicationMenu(MAC ? Menu.buildFromTemplate([
      { label: 'QWERTY', submenu: [{ role: 'about', label: 'Acerca de QWERTY' }, { type: 'separator' }, { role: 'hide', label: 'Ocultar QWERTY' }, { role: 'quit', label: 'Salir de QWERTY' }] },
      { label: 'Edición', submenu: [{ role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Pegar' }, { role: 'selectAll', label: 'Seleccionar todo' }] },
      { label: 'Ventana', submenu: [{ label: 'Pantalla completa', accelerator: 'Ctrl+Cmd+F', click: completa }, { role: 'minimize', label: 'Minimizar' }] },
    ]) : null);
    abrir();
  });
  app.on('window-all-closed', () => app.quit());
}
