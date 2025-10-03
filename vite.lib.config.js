import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

export default defineConfig({
  plugins: [react()],
  build: {
    lib: {
      entry: path.resolve(__dirname, 'src/micro/index.jsx'),
      name: 'ModuleUI',
      fileName: 'module-ui',
      formats: ['es', 'umd'],
    },
    rollupOptions: {
      // 外部依赖（由宿主提供）
      external: ['react', 'react-dom', 'antd', '@ant-design/icons'],
      output: {
        globals: {
          react: 'React',
          'react-dom': 'ReactDOM',
          antd: 'antd',
          '@ant-design/icons': 'icons',
        },
        // 固定样式文件名，便于宿主引用
        assetFileNames: (assetInfo) => {
          if (assetInfo.name && assetInfo.name.endsWith('.css')) {
            return 'module-ui.css'
          }
          return '[name][extname]'
        },
      },
    },
    cssMinify: true,
    sourcemap: false,
    emptyOutDir: false,
    outDir: 'dist',
  },
})
