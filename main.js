const { app, BrowserWindow, screen, globalShortcut } = require('electron');

let win;

function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;

  win = new BrowserWindow({
    width: Math.floor(width * 0.15),
    height: height,
    x: Math.floor(width * 0.85),
    y: 0,
    alwaysOnTop: true,
    frame: false,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  win.loadFile('index.html');
}

app.whenReady().then(() => {
  createWindow();

  globalShortcut.register('CommandOrControl+2', () => {
    win.isVisible() ? win.hide() : win.show();
  });

  // OPEN MODAL
  globalShortcut.register('CommandOrControl+3', () => {
    win.show();
    win.webContents.send('open-modal');
  });
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});