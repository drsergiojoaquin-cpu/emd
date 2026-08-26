import { app, BrowserWindow, ipcMain, dialog, shell } from "electron";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isDev = process.env.NODE_ENV === "development";

function dataDir(): string {
  const dir = path.join(app.getPath("userData"), "data");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function keyPath(key: string): string {
  const safeKey = key.replace(/[^a-zA-Z0-9_-]/g, "_");
  return path.join(dataDir(), `${safeKey}.json`);
}

function readStore(key: string): unknown {
  const file = keyPath(key);
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, "utf-8"));
  } catch {
    return null;
  }
}

function writeStore(key: string, value: unknown): void {
  const file = keyPath(key);
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2), "utf-8");
  fs.renameSync(tmp, file);
}

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    title: "NutriDieta",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) {
    mainWindow.loadURL("http://localhost:5173");
    mainWindow.webContents.openDevTools({ mode: "detach" });
  } else {
    mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

ipcMain.handle("store:get", (_event, key: string) => readStore(key));
ipcMain.handle("store:set", (_event, key: string, value: unknown) => {
  writeStore(key, value);
  return true;
});

ipcMain.handle("app:getVersion", () => app.getVersion());

ipcMain.handle("dialog:exportJson", async (_event, defaultName: string, content: string) => {
  const win = mainWindow;
  if (!win) return { canceled: true };
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: "Exportar respaldo",
    defaultPath: defaultName,
    filters: [{ name: "JSON", extensions: ["json"] }],
  });
  if (canceled || !filePath) return { canceled: true };
  fs.writeFileSync(filePath, content, "utf-8");
  return { canceled: false, filePath };
});

ipcMain.handle("dialog:importJson", async () => {
  const win = mainWindow;
  if (!win) return { canceled: true };
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    title: "Importar respaldo",
    properties: ["openFile"],
    filters: [{ name: "JSON", extensions: ["json"] }],
  });
  if (canceled || filePaths.length === 0) return { canceled: true };
  const content = fs.readFileSync(filePaths[0], "utf-8");
  return { canceled: false, content };
});

ipcMain.handle("plan:exportPdf", async (_event, defaultName: string) => {
  const win = mainWindow;
  if (!win) return { canceled: true };
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: "Exportar plan a PDF",
    defaultPath: defaultName,
    filters: [{ name: "PDF", extensions: ["pdf"] }],
  });
  if (canceled || !filePath) return { canceled: true };
  const data = await win.webContents.printToPDF({
    printBackground: true,
    pageSize: "Letter",
    margins: { marginType: "printableArea" },
  });
  fs.writeFileSync(filePath, data);
  return { canceled: false, filePath };
});
