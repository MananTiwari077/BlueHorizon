import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import siteContent from "./plugins/site-content.js";

export default defineConfig({
  plugins: [tailwindcss(), siteContent()],
});
