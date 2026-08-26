/// <reference types="vite/client" />

interface NutriApi {
  storeGet: (key: string) => Promise<unknown>;
  storeSet: (key: string, value: unknown) => Promise<boolean>;
  getVersion: () => Promise<string>;
  exportJson: (defaultName: string, content: string) => Promise<{ canceled: boolean; filePath?: string }>;
  importJson: () => Promise<{ canceled: boolean; content?: string }>;
  exportPlanPdf: (defaultName: string) => Promise<{ canceled: boolean; filePath?: string }>;
}

interface Window {
  nutriApi: NutriApi;
}
