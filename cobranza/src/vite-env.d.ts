/// <reference types="vite/client" />

interface CobraApi {
  storeGet: (key: string) => Promise<unknown>;
  storeSet: (key: string, value: unknown) => Promise<boolean>;
  getVersion: () => Promise<string>;
  exportJson: (defaultName: string, content: string) => Promise<{ canceled: boolean; filePath?: string }>;
  importJson: () => Promise<{ canceled: boolean; content?: string }>;
  exportPdf: (defaultName: string) => Promise<{ canceled: boolean; filePath?: string }>;
}

interface Window {
  cobraApi: CobraApi;
}
