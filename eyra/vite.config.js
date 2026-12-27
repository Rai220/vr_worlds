import { defineConfig } from 'vite'
export default defineConfig(({mode}) => ({
  base: './',
  define: { __EYRA_ATLAS__: 'null' },
  build: {
    target: 'es2022',
    ...(mode === 'offline' ? {
      assetsInlineLimit: Infinity,
      chunkSizeWarningLimit: 2500,
      rollupOptions: { output: { inlineDynamicImports: true } }
    } : {
      chunkSizeWarningLimit: 750,
      rollupOptions: { output: { manualChunks: { three: ['three'] } } }
    })
  }
}))
