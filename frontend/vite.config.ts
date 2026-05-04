import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Прокси на Django: так браузер видит один origin (Vite), а cookie refresh с Path=/auth/refresh остаётся рабочей.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "^/(auth|users|appointments|medical-records|admins|internal)": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
      },
    },
  },
});
