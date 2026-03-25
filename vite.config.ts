import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

function manualChunks(id: string): string | undefined {
  const normalizedId = id.replace(/\\/g, '/')

  if (!normalizedId.includes('/node_modules/')) {
    return undefined
  }

  if (
    normalizedId.includes('/@h5web/app/dist/') ||
    normalizedId.includes('/@h5web/app/node_modules/@h5web/lib/dist/')
  ) {
    return 'viewer-core'
  }

  if (normalizedId.includes('/three/')) {
    return 'viewer-three'
  }

  if (normalizedId.includes('/@react-three/fiber/')) {
    return 'viewer-r3f'
  }

  if (
    normalizedId.includes('/@visx/') ||
    normalizedId.includes('/d3-array/') ||
    normalizedId.includes('/d3-color/') ||
    normalizedId.includes('/d3-format/') ||
    normalizedId.includes('/d3-interpolate/') ||
    normalizedId.includes('/d3-scale/') ||
    normalizedId.includes('/d3-scale-chromatic/')
  ) {
    return 'viewer-support'
  }

  if (
    normalizedId.includes('/@floating-ui/') ||
    normalizedId.includes('/@react-hookz/web/') ||
    normalizedId.includes('/ndarray') ||
    normalizedId.includes('/react-icons/') ||
    normalizedId.includes('/react-is/') ||
    normalizedId.includes('/react-keyed-flatten-children/') ||
    normalizedId.includes('/react-measure/') ||
    normalizedId.includes('/react-reflex/') ||
    normalizedId.includes('/react-slider/') ||
    normalizedId.includes('/react-window/') ||
    normalizedId.includes('/zustand/')
  ) {
    return 'viewer-support'
  }

  return undefined
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const hsdsProxyTarget = env.HSDS_PROXY_TARGET || 'http://147.46.36.244:5101'

  return {
    plugins: [react()],
    build: {
      rollupOptions: {
        output: {
          manualChunks,
        },
      },
    },
    server: {
      proxy: {
        // Proxy all /hsds/* requests to the HSDS server to avoid CORS issues.
        // Override with HSDS_PROXY_TARGET for alternate/dev deployments.
        '/hsds': {
          target: hsdsProxyTarget,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/hsds/, ''),
        },
      },
    },
  }
})
