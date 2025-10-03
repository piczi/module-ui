# Module UI 消消乐微模块（React + Vite + antd）

一个可单独运行的消消乐小游戏，同时支持以“微模块”形式发布并在其他项目中通过远程 URL 嵌入使用。

## 功能特性
- **[双形态输出]** 既可作为独立应用运行，也可构建为可远程加载的 UMD/ES 库。
- **[微模块挂载 API]** 通过 `window.ModuleUI.mount(container, props)` 一行挂载；支持 `unmount()` 卸载。
- **[嵌入模式]** 组件 `MatchGame` 接收 `embedded`（默认 true）以适配宿主布局与样式（`.match-game.embedded`）。
- **[移动/桌面交互]** 触摸滑动与鼠标拖拽均可交换；FLIP 位移动效；匹配/掉落动画。
- **[音效]** 提供“选择/交换/回退/消除/掉落/重置”短促音效，并带“音效开关”。
- **[UI 框架]** antd v5，已适配 React 19 兼容要点（如关闭 wave 重复告警）。

## 目录结构（节选）
- `src/MatchGame.jsx` 游戏主组件，支持 `embedded` 和音效开关
- `src/MatchGame.css` 游戏样式（对嵌入模式与3D合成作了优化）
- `src/sfx.js` 非背景音效（Web Audio API）
- `src/micro/index.jsx` 微模块入口，导出 `mount()` 与命名导出 `Component`
- `vite.config.js` 应用模式配置
- `vite.lib.config.js` 轻量库构建（外部化 react、react-dom、antd）
- `vite.lib.full.config.js` 全量库构建（内置依赖，生成 `module-ui.full.umd.js` 与 `module-ui.full.css`）
- `host-app/` 示例宿主（Vite + React），演示远程加载微模块并通过按钮显示/卸载

## 开发与运行（应用模式）
- 安装依赖：`npm i` 或 `pnpm i`
- 开发启动：`npm run dev`
- 构建应用：`npm run build`
- 本地预览静态产物：`npm run preview`

提示：预览根路径 `http://localhost:4173/` 在仅构建“库模式”时可能返回 404，这不影响通过 URL 加载库文件；若希望首页可打开，请先执行 `npm run build` 生成 `index.html`。

## 构建产物（库模式）
- 轻量库（共享宿主依赖）：`npm run build:lib`
  - 产物：`dist/module-ui.es.js`、`dist/module-ui.umd.js`、样式 `dist/module-ui.css`
  - 适用于宿主已提供 `react/react-dom/antd` 的场景。
- 全量库（内置依赖，推荐远程加载）：`npm run build:lib:full`
  - 产物：`dist/module-ui.full.umd.js`、`dist/module-ui.full.css`
  - 宿主无需单独引入 React/antd。
- 一次性全部构建：`npm run build:all`

本地预览构建产物（用于远程加载）：
- `npm run preview`，默认托管 `dist/` 于 `http://localhost:4173/`
- 可直接访问：
  - `http://localhost:4173/module-ui.full.umd.js`
  - `http://localhost:4173/module-ui.full.css`

## 宿主项目集成（远程 URL 加载）
以全量库为例，宿主无需再引 React/antd。示例宿主位于 `host-app/`：

1) 在根项目执行：
- `npm run build:lib:full && npm run preview`

2) 进入 `host-app/`：
- `npm i`
- 可选：在 `host-app/.env.development` 设置远程基础 URL（末尾保留 `/`）：
  - `VITE_MICRO_BASE=http://localhost:4173/`
- `npm run dev`

3) 宿主加载逻辑（简化版，见 `host-app/src/main.jsx`）：

```js
// 远程基础路径，支持 .env 配置
const base = import.meta.env.VITE_MICRO_BASE || 'http://localhost:4173/'
const jsUrl = new URL('module-ui.full.umd.js', base).href
const cssUrl = new URL('module-ui.full.css', base).href

// 先插入 CSS
const link = document.createElement('link')
link.rel = 'stylesheet'
link.href = cssUrl
document.head.appendChild(link)

// 再插入 JS
await new Promise((resolve, reject) => {
  const s = document.createElement('script')
  s.src = jsUrl
  s.async = true
  s.onload = resolve
  s.onerror = reject
  document.head.appendChild(s)
})

// UMD 全局：window.ModuleUI（已使用 named 导出）
const mod = window.ModuleUI
const mount = mod?.mount ?? mod?.default?.mount
const handler = mount(document.getElementById('micro-container'), {
  // 支持的 props（节选）：
  // embedded: true/false  // 嵌入样式，默认 true
  // soundOn: true/false   // 初始音效开关，默认 true
})

// 卸载
handler.unmount()
```

## 以模块方式直接使用（打包器场景）
若宿主有打包器，可直接使用 ESM：

```js
import '/dist/module-ui.css'
import { mount, Component as MatchGame } from '/dist/module-ui.es.js'

// 1) DOM 挂载
mount(document.getElementById('micro-container'), { embedded: true })

// 2) React 组件
// <MatchGame embedded />
```

## 组件与参数
- **`MatchGame`**：主组件，支持 `embedded` 模式（不占满视口、透明背景），内部提供分数/步数统计、重置按钮、音效开关。
- **`mount(container, props)`**：挂载微模块，返回 `{ unmount() }`。
  - `embedded`: boolean，默认 true。
  - `soundOn`: boolean，默认 true。

## 使用场景
- 在门户/活动页按需嵌入小游戏，快速提升互动度。
- 在运营后台/控制台内嵌，作为轻量娱乐模块放松用户心情。
- 教学/演示场景中，作为微模块加载与卸载示例工程。

## 常见问题（FAQ）
- **预览首页 404**：仅构建库模式时没有 `index.html`，`/` 返回 404 正常。只要能访问 `module-ui.full.umd.js/.css` 即可被宿主加载。若需要首页，请先 `npm run build` 再 `npm run preview`。
- **`process is not defined`**：全量包构建已在 UMD 顶部注入最小 polyfill，若自改配置请保留 `intro`。
- **样式未生效**：请确保宿主先加载 `module-ui.full.css`（或使用打包器引入 `/dist/module-ui.css`）。
- **React 19 + antd 告警**：antd v5 官方支持 React 16~18。当前已降低告警影响（例如禁用 wave）。若需彻底无告警，可将宿主 React 降至 18 或按 antd 文档配置兼容层。
- **屏幕偶发闪烁**：已统一 `translate3d/translateZ(0)` 并启用 `backface-visibility`、`preserve-3d` 稳定合成。若仍出现，可进一步移除滤镜或降低动画幅度。

## 许可证
本项目仅用于演示与集成示例，实际使用请根据团队规范补充许可证信息。
