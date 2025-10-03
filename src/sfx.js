// 简易音效合成（非背景音乐），使用 Web Audio API 生成短音
// 用法：
// const sfx = createSFX();
// sfx.play('select'|'swap'|'swapBack'|'match'|'drop'|'reset')

export function createSFX() {
  let ctx = null
  let unlocked = false

  function ensureCtx() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (!AudioCtx) return null
      ctx = new AudioCtx()
    }
    return ctx
  }

  function unlock() {
    const c = ensureCtx()
    if (!c || unlocked) return
    // iOS/部分浏览器需要首次手势唤醒
    const osc = c.createOscillator()
    const gain = c.createGain()
    gain.gain.value = 0
    osc.connect(gain).connect(c.destination)
    osc.start()
    osc.stop(c.currentTime + 0.01)
    unlocked = true
  }

  function tone({ freq = 440, type = 'sine', dur = 0.08, vol = 0.08, attack = 0.002, decay = 0.04 }) {
    const c = ensureCtx()
    if (!c) return
    const t0 = c.currentTime

    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t0)

    gain.gain.setValueAtTime(0.0001, t0)
    gain.gain.exponentialRampToValueAtTime(vol, t0 + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay)

    osc.connect(gain).connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + dur)
  }

  // 短噪声脉冲（可经带通/高通过滤），用来模拟牌块碰撞/落地等瞬态声音
  function noiseBurst({ dur = 0.035, vol = 0.18, filter = 'bandpass', freq = 2000, q = 8 }) {
    const c = ensureCtx()
    if (!c) return
    const t0 = c.currentTime
    const length = Math.max(1, Math.floor(dur * c.sampleRate))
    const buffer = c.createBuffer(1, length, c.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.6))

    const src = c.createBufferSource()
    src.buffer = buffer

    const biq = c.createBiquadFilter()
    biq.type = filter
    biq.frequency.value = freq
    biq.Q.value = q

    const gain = c.createGain()
    gain.gain.setValueAtTime(vol, t0)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

    src.connect(biq).connect(gain).connect(c.destination)
    src.start(t0)
    src.stop(t0 + dur)
  }

  // 极短点击声（更“硬”的边缘），叠加在噪声脉冲上更像“碰牌”
  function click({ freq = 2200, dur = 0.02, vol = 0.15, type = 'triangle' }) {
    tone({ freq, type, dur, vol, attack: 0.0015, decay: Math.max(0.012, dur * 0.7) })
  }

  // 明亮清脆的钟声三和弦（消除）
  function chime({ base = 1046.5 /* C6 */, ratio = [1, 5/4, 3/2], step = 0.05, vol = 0.08 }) {
    const c = ensureCtx()
    if (!c) return
    const t0 = c.currentTime
    ratio.forEach((r, i) => {
      const f = base * r
      const start = t0 + i * step
      const osc = c.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(f, start)
      const gain = c.createGain()
      gain.gain.setValueAtTime(0.0001, start)
      // 清脆一些：非常快的起音，较长一点的指数衰减
      gain.gain.exponentialRampToValueAtTime(vol, start + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28)
      osc.connect(gain).connect(c.destination)
      osc.start(start)
      osc.stop(start + 0.32)
    })
  }

  const players = {
    select() {
      unlock()
      // 轻微点击
      click({ freq: 2500, dur: 0.018, vol: 0.09 })
    },
    swap() {
      unlock()
      // 麻将“碰牌”：整体下沉一些，减少尖锐感
      noiseBurst({ dur: 0.034, vol: 0.16, filter: 'bandpass', freq: 1300, q: 7 })
      setTimeout(() => click({ freq: 1700, dur: 0.013, vol: 0.09 }), 6)
    },
    swapBack() {
      unlock()
      // 更钝的回退：频率再低一点
      noiseBurst({ dur: 0.036, vol: 0.15, filter: 'bandpass', freq: 900, q: 3 })
      setTimeout(() => click({ freq: 1400, dur: 0.012, vol: 0.07 }), 8)
    },
    match() {
      unlock()
      // 清脆但更低沉：改为 A5 三和弦（A5-C#6-E6）
      chime({ base: 880, ratio: [1, 5/4, 3/2], step: 0.055, vol: 0.075 })
    },
    drop() {
      unlock()
      // 轻微“落子”感：低频噪声 + 低频正弦叠加
      noiseBurst({ dur: 0.04, vol: 0.14, filter: 'lowpass', freq: 320, q: 0.7 })
      tone({ freq: 160, type: 'sine', dur: 0.05, vol: 0.06, attack: 0.002, decay: 0.05 })
    },
    reset() {
      unlock()
      // 简短确认
      tone({ freq: 520, type: 'triangle', dur: 0.045, vol: 0.07 })
      setTimeout(() => tone({ freq: 420, type: 'triangle', dur: 0.05, vol: 0.065 }), 60)
    },
  }

  return {
    play(name) {
      const fn = players[name]
      if (fn) fn()
    },
  }
}
