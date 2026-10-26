import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    outDir: "dist",
  },
  server: {
    // Puerto distinto al de NutriDieta (5173) para poder correr ambas apps a la vez.
    port: 5174,
    strictPort: true,
  },
});
