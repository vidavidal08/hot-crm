import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.png", "logo-hot.jpg"],
      manifest: {
        name: "Hot CRM - Hot Marketing Digital",
        short_name: "Hot CRM",
        description: "CRM en tiempo real de Hot Marketing Digital — Diseñamos ecosistemas digitales a tu alcance",
        theme_color: "#07090f",
        background_color: "#07090f",
        display: "standalone",
        start_url: "/",
        icons: [
          {
            src: "/pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: {
    minify: "esbuild",
  },
  server: {
    proxy: {
      "/api": {
        target: "https://api-hot-crm.hot-marketing-digital.com",
        changeOrigin: true,
        secure: true,
      },
      "/socket.io": {
        target: "https://api-hot-crm.hot-marketing-digital.com",
        changeOrigin: true,
        ws: true,
      },
    },
  },
});
