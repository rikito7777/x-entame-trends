import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages は https://rikito7777.github.io/x-entame-trends/ で配信されるため base を合わせる。
// ローカル確認などで別のパスに出すときは環境変数 VITE_BASE で上書きできる。
export default defineConfig({
  base: process.env.VITE_BASE ?? "/x-entame-trends/",
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    port: 5173,
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
  },
});
