import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import siteContent from "./plugins/site-content.js";

export default defineConfig({
  plugins: [tailwindcss(), siteContent()],
  // Allow sharing via an ngrok tunnel (`ngrok http 4173`).
  server: { allowedHosts: [".ngrok-free.app", ".ngrok-free.dev", ".ngrok.app", ".ngrok.dev"] },
  preview: { allowedHosts: [".ngrok-free.app", ".ngrok-free.dev", ".ngrok.app", ".ngrok.dev"] },
});
