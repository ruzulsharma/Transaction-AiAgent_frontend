import { defineConfig } from "vite"
import react from "@vitejs/plugin-react-swc"
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from "url"
import path from "path"

// Correctly recreate __dirname for ESM
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// export default defineConfig({
//   plugins: [react(), tailwindcss()],
//   resolve: {
//     alias: {
//       // This maps the "@" symbol to your "src" folder
//       "@": path.resolve(__dirname, "./src"),
//     },
//   },
// })

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  server: {
    proxy: {
      '/api': {
        target: 'https://transaction-aiagent.onrender.com',
        changeOrigin: true,
      }
    }
  }
})