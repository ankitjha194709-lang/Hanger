const { app, BrowserWindow, ipcMain, Tray, Menu } = require('electron');
const path = require('path');
const { autoUpdater } = require('electron-updater');
// electron-store requires dynamic import in newer versions if it's ESM, 
// but assuming CJS install works. If not, we will handle it dynamically.
let Store;

let mainWindow;
let splashWindow;
let tray;

async function createWindow() {
  if (!Store) {
    const storeModule = await import('electron-store');
    Store = storeModule.default;
  }
  
  const store = new Store({
    encryptionKey: 'Hanger_Secure_Enclave_Key_2026' // Basic encryption
  });

  splashWindow = new BrowserWindow({
    width: 640,
    height: 360,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });
  splashWindow.loadFile(path.join(__dirname, 'splash.html'));

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    title: 'Sky Desk',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true
    },
    icon: path.join(__dirname, 'assets', 'icon.png')
  });

  // Launch on startup
  app.setLoginItemSettings({
    openAtLogin: true,
    path: app.getPath('exe')
  });

  const isDev = !app.isPackaged;

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  // Setup IPC for electron-store
  ipcMain.handle('store-get', (event, key) => {
    return store.get(key);
  });
  
  ipcMain.handle('store-set', (event, key, val) => {
    store.set(key, val);
    return true;
  });

  ipcMain.on('close-splash', () => {
    if (splashWindow && !splashWindow.isDestroyed()) {
      splashWindow.close();
    }
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
    }
  });

  // Auto Updater
  autoUpdater.checkForUpdatesAndNotify();

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
  
  if (splashWindow) {
    splashWindow.on('closed', () => {
      splashWindow = null;
    });
  }
}

function createTray() {
  // Use a placeholder icon for the tray
  // In a real app, you'd place a small icon.png in the assets folder
  try {
    tray = new Tray(path.join(__dirname, 'assets', 'icon.png'));
    const contextMenu = Menu.buildFromTemplate([
      { label: 'Open Hanger', click: () => {
        if (mainWindow) {
          mainWindow.show();
        } else {
          createWindow();
        }
      }},
      { type: 'separator' },
      { label: 'Quit', click: () => app.quit() }
    ]);
    tray.setToolTip('Hanger Agent Portal');
    tray.setContextMenu(contextMenu);
    
    // Notification badges simulation
    tray.setTitle('3'); // Shows a little '3' next to the icon on macOS, Windows tray handles it differently
  } catch (err) {
    console.log("Tray icon missing, skipping tray setup for now.");
  }
}

app.whenReady().then(() => {
  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
