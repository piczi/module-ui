import React, { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'

function App() {
  const [mounted, setMounted] = useState(false)
  const [micro, setMicro] = useState(null)

  async function loadAndMount() {
    if (mounted) return
    // 远程 URL：示例用相对路径指向上级项目 dist，可替换为你的 CDN 地址
    // 方案1：共享依赖，加载轻量包（module-ui.umd.js + 宿主自身的 React/antd）
    // 方案2：无需共享依赖，加载全量包（module-ui.full.umd.js）

    // 这里演示方案2：全量包（无需额外引入依赖）
    // 使用环境变量指定远程微模块基础URL（必须以 / 结尾）
    // 例如：VITE_MICRO_BASE=http://localhost:4173/
    const base = import.meta.env.VITE_MICRO_BASE || 'http://localhost:4173/'
    const jsUrl = new URL('module-ui.full.umd.js', base).href
    const cssUrl = new URL('module-ui.full.css', base).href

    await new Promise((resolve, reject) => {
      // 先加载CSS
      const l = document.createElement('link')
      l.rel = 'stylesheet'
      l.href = cssUrl
      l.onload = resolve
      l.onerror = reject
      document.head.appendChild(l)
    })

    await new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = jsUrl
      s.async = true
      s.onload = resolve
      s.onerror = reject
      document.head.appendChild(s)
    })

    // UMD 会挂载到 window.ModuleUI
    const mod = window.ModuleUI
    const mountFn = mod?.mount ?? mod?.default?.mount
    if (!mountFn) {
      console.error('微模块未正确加载: window.ModuleUI.mount 不存在')
      return
    }

    const container = document.getElementById('micro-container')
    const handler = mountFn(container, { /* 可传 props */ })
    setMicro(handler)
    setMounted(true)
  }

  function unmount() {
    if (micro) {
      micro.unmount()
      setMicro(null)
    }
    setMounted(false)
  }

  return (
    <div style={{ padding: 24 }}>
      <h2>Host App</h2>
      <div style={{ display: 'flex', gap: 12 }}>
        <button onClick={loadAndMount} disabled={mounted}>加载并显示微模块</button>
        <button onClick={unmount} disabled={!mounted}>卸载微模块</button>
      </div>
      <div id="micro-container" style={{ marginTop: 16 }} />
    </div>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
