import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In dev, Vite serves the app on 5173 and forwards WebSockets to the Bun server on 3000.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { "/ws": { target: "ws://localhost:3000", ws: true } },
  },
});
