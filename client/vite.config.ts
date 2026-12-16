import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  // 127.0.0.1 (not "localhost") avoids IPv6 surprises on macOS. Port 5050 avoids AirPlay on port 5000.
  const api = env.VITE_API_URL || "http://127.0.0.1:5050";
  return {
    plugins: [react()],
    server: { port: 5173, proxy: { "/api": { target: api, changeOrigin: true } } },
    preview: { proxy: { "/api": { target: api, changeOrigin: true } } },
  };
});
