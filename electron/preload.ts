import { contextBridge, ipcRenderer } from "electron";

const api = {
  storeGet: (key: string) => ipcRenderer.invoke("store:get", key),
  storeSet: (key: string, value: unknown) => ipcRenderer.invoke("store:set", key, value),
  getVersion: () => ipcRenderer.invoke("app:getVersion"),
  exportJson: (defaultName: string, content: string) =>
    ipcRenderer.invoke("dialog:exportJson", defaultName, content),
  importJson: () => ipcRenderer.invoke("dialog:importJson"),
  exportPlanPdf: (defaultName: string) => ipcRenderer.invoke("plan:exportPdf", defaultName),
};

contextBridge.exposeInMainWorld("nutriApi", api);

export type NutriApi = typeof api;
