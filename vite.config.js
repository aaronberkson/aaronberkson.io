import path from "path"
import { defineConfig, loadEnv } from "vite"   // <— loadEnv added
import react from "@vitejs/plugin-react"
import svgr from "vite-plugin-svgr"

export default defineConfig(({ mode }) => {
  // Allow .env/.env.local to control host/port/HMR; sensible defaults for LAN dev
  const env = loadEnv(mode, process.cwd(), "")
  const HOST = env.VITE_HOST || "0.0.0.0"
  const PORT = Number(env.VITE_PORT || 5173)
  const HMR_HOST = env.VITE_HMR_HOST || undefined      // e.g. your Mac's Wi‑Fi IP
  const USE_HTTPS = env.VITE_HTTPS === "true"          // optional, see .env.local

  return {
    resolve: {
      alias: {
        // ensure all "three" imports (and its example files) resolve correctly
        three: path.resolve(__dirname, "node_modules/three"),
        // If you later want "@/..." imports, uncomment:
        // "@": path.resolve(__dirname, "src"),
      }
    },

    // Treat GLB/GLTF/BIN as static assets (works in dev + build)
    assetsInclude: ["**/*.glb", "**/*.gltf", "**/*.bin"],

    optimizeDeps: {
      // pre-bundle three.js and any example modules you plan to import
      include: [
        "three",
        "three/examples/jsm/loaders/SVGLoader.js",
        "three/src/extras/ShapeUtils.js",
        "three/examples/jsm/controls/OrbitControls.js",
        "three/examples/jsm/loaders/GLTFLoader.js"
      ]
    },

    plugins: [
      react(),
      svgr({
        svgrOptions: {
          icon: true
        }
      })
    ],

    // ⬇️ LAN & mobile-friendly dev server
    server: {
      host: HOST,                 // "0.0.0.0" exposes to your LAN (phone/tablet)
      port: PORT,
      strictPort: true,
      https: USE_HTTPS ? {} : false,  // flip with VITE_HTTPS=true if you need HTTPS
      cors: true,
      hmr: {
        host: HMR_HOST,           // set to your Wi‑Fi IP if HMR is flaky
        clientPort: PORT
      },
      proxy: {
        "/api": {
          target:       process.env.VITE_FEEDBACK_API,
          changeOrigin: true,
          secure:       false,
          rewrite:      (path) => path.replace(/^\/api/, "")
        }
      }
    },

    // ⬇️ LAN preview for testing the production build locally on devices
    preview: {
      host: HOST,
      port: Number(env.VITE_PREVIEW_PORT || 4173),
      strictPort: true
    }
  }
})
