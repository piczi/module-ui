import React, { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import MatchGame from '../MatchGame'
import '../MatchGame.css'

export function mount(el, props = {}) {
  if (!el) throw new Error('mount(el, props): el is required')
  const root = createRoot(el)
  root.render(
    <StrictMode>
      <MatchGame embedded {...props} />
    </StrictMode>
  )
  return {
    unmount() {
      root.unmount()
    }
  }
}

export { default as Component } from '../MatchGame'
export default { mount }
