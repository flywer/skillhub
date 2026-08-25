import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'url'
import { resolve } from 'path'
import { validateBasePath } from './base-path-config'
import { installDocPlugin } from './install-doc-plugin'

const JS_BUILD_TARGET = 'es2020'
const LEGACY_BROWSER_TARGETS = ['chrome83', 'edge83', 'firefox78', 'safari14']

const CONFIG_DIR = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig(({ mode }) => {
  // loadEnv also includes matching process.env values, so container/CI overrides win
  // over the checked-in defaults.
  const env = loadEnv(mode, CONFIG_DIR, '')
  const installDocOptions = {
    // Backend server address baked into the generated /install/skillhub.md document
    // (used as the skillhub CLI `--registry` value inside the doc).
    serverBaseUrl: env.VITE_SERVER_BASE_URL || 'http://localhost:8080',
    webBaseUrl: env.SKILLHUB_PUBLIC_BASE_URL || 'http://localhost:3000',
  }

  return {
    base: validateBasePath(process.env.VITE_BASE_PATH ?? '/'),
    plugins: [react(), installDocPlugin(installDocOptions)],
    resolve: {
      alias: {
        '@': resolve(CONFIG_DIR, './src'),
      },
    },
    build: {
      target: JS_BUILD_TARGET,
      cssTarget: LEGACY_BROWSER_TARGETS,
    },
    optimizeDeps: {
      esbuildOptions: {
        target: JS_BUILD_TARGET,
      },
    },
    test: {
      exclude: ['**/node_modules/**', '**/e2e/**'],
      testTimeout: 30000,
      hookTimeout: 30000,
    },
    server: {
      port: 3000,
      watch: {
        usePolling: true,
        interval: 150,
      },
      proxy: {
        '/api': {
          target: 'http://localhost:8080',
          changeOrigin: true,
        },
        '/oauth2': {
          target: 'http://localhost:8080',
          changeOrigin: true,
        },
      },
    },
  }
})
