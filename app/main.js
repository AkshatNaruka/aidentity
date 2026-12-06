/**
 * Aidentity desktop app — Electron main process.
 *
 * Starts the local server in-process, then loads it in a window. No remote
 * content, no telemetry, no network access beyond the loopback interface.
 */

const path = require("path");
const { app, BrowserWindow, ipcMain, shell, dialog, Tray, Menu, nativeImage, Notification } = require("electron");
const { createServer } = require("./server");
const { gradeFile, summarize } = require("./lib/quick-grade");

app.setName("Aidentity");
app.setPath("userData", `${process.env.HOME}/Library/Application Support/Aidentity`);

const PORT = Number(process.env.AIDENTITY_PORT) || 7419;
const CATALOG_URL = process.env.AIDENTITY_SITE_URL || "https://akshatnaruka.github.io/aidentity/";
let server;
let token;
let ctx;
let tray;
let mainWindow;

function createWindow(url) {
  const win = new BrowserWindow({
    width: 1240,
    height: 840,
    minWidth: 940,
    minHeight: 620,
    backgroundColor: "#f7f4ed",
    icon: path.join(__dirname, "icon.png"),
    titleBarStyle: process.platform === "darwin" ? "hiddenInset" : "default",
    trafficLightPosition: { x: 16, y: 18 },
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  win.loadURL(url);

  // Open external links in the user's browser, never inside the app shell.
  win.webContents.setWindowOpenHandler(({ url: target }) => {
    if (/^https?:/.test(target)) shell.openExternal(target);
    return { action: "deny" };
  });

  win.webContents.on("will-navigate", (event, target) => {
    if (!target.startsWith(`http://127.0.0.1:${PORT}`)) {
      event.preventDefault();
      shell.openExternal(target);
    }
  });

  win.on("closed", () => {
    if (mainWindow === win) mainWindow = null;
  });

  return win;
}

function showWindow() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.show();
    mainWindow.focus();
    return;
  }
  mainWindow = createWindow(`http://127.0.0.1:${PORT}/?token=${token}`);
}

async function quickGrade() {
  const options = {
    title: "Grade a SKILL.md",
    properties: ["openFile"],
    filters: [{ name: "Skill file", extensions: ["md"] }],
  };
  const result = mainWindow ? await dialog.showOpenDialog(mainWindow, options) : await dialog.showOpenDialog(options);
  if (result.canceled || !result.filePaths.length) return;
  const file = result.filePaths[0];
  try {
    const summary = summarize(gradeFile(file));
    if (Notification.isSupported()) new Notification({ title: summary.title, body: summary.body }).show();
    const { response } = await dialog.showMessageBox({
      type: summary.grade === "A" || summary.grade === "B" ? "info" : "warning",
      title: "Aidentity quick grade",
      message: summary.title,
      detail: `${summary.body}\n${summary.detail}\n\n${file}`,
      buttons: ["OK", "Reveal file"],
      defaultId: 0,
      cancelId: 0,
    });
    if (response === 1) shell.showItemInFolder(file);
  } catch (error) {
    await dialog.showMessageBox({
      type: "error",
      title: "Aidentity quick grade",
      message: "Could not grade this file",
      detail: error.message,
    });
  }
}

function createTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, "icon.png"));
  tray = new Tray(icon.resize({ width: 18, height: 18 }));
  tray.setToolTip("Aidentity");
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: "Quick grade a SKILL.md…", click: quickGrade },
      { type: "separator" },
      { label: "Open Aidentity", click: showWindow },
      { label: "Open skill directory", click: () => shell.openExternal(CATALOG_URL) },
      { type: "separator" },
      { label: "Quit Aidentity", role: "quit" },
    ])
  );
  tray.on("click", showWindow);
}

app.whenReady().then(() => {
  const cwd = process.env.AIDENTITY_CWD || process.cwd();
  const created = createServer({ cwd });
  server = created.server;
  token = created.token;
  ctx = created.ctx;

  server.listen(PORT, "127.0.0.1", () => {
    mainWindow = createWindow(`http://127.0.0.1:${PORT}/?token=${token}`);
  });

  createTray();

  app.on("activate", showWindow);
});

// Native helpers the renderer cannot do from a sandboxed page.
ipcMain.handle("aidentity:choose-folder", async () => {
  const result = await dialog.showOpenDialog({ properties: ["openDirectory", "createDirectory"] });
  if (result.canceled || !result.filePaths.length) return null;
  ctx.cwd = result.filePaths[0];
  return ctx.cwd;
});

ipcMain.handle("aidentity:reveal", async (_event, target) => {
  if (typeof target === "string" && target) shell.showItemInFolder(target);
});

ipcMain.handle("aidentity:open-external", async (_event, url) => {
  if (typeof url === "string" && /^https?:/.test(url)) await shell.openExternal(url);
});

app.on("window-all-closed", () => {
  if (server) server.close();
  if (process.platform !== "darwin") app.quit();
});

app.on("before-quit", () => {
  if (server) server.close();
});
