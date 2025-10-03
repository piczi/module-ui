import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

// Full bundle: 打包进 react / react-dom / antd / @ant-design/icons
export default defineConfig({
  plugins: [react()],
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  build: {
    lib: {
      entry: path.resolve(__dirname, 'src/micro/index.jsx'),
      name: 'ModuleUI',
      fileName: 'module-ui.full',
      formats: ['umd'],
    },
    rollupOptions: {
      // 不 external，全部打包进来
      external: [],
      output: {
        exports: 'named',
        entryFileNames: 'module-ui.full.umd.js',
        // 在 UMD 顶部注入最小 polyfill，防止依赖访问 process/global 报错
        intro: 'var process = window.process || { env: { NODE_ENV: "production" } }; var global = window;',
        // 固定样式文件名
        assetFileNames: (assetInfo) => {
          if (assetInfo.name && assetInfo.name.endsWith('.css')) {
            return 'module-ui.full.css'
          }
          return '[name][extname]'
        },
      },
    },
    cssMinify: true,
    cssCodeSplit: false,
    sourcemap: false,
    emptyOutDir: false,
    outDir: 'dist',
  },
})
