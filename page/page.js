// The page around a game written in Blood. It hands over what a player does, and shows and sounds what the game gives back.
// Nothing is decided here.
//
//   play('floe.wasm', lines)    `lines` makes the functions of another file for the same module, the ways to other players

const RATE = 48_000
const KEYS = { ArrowUp: 1, KeyW: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 4, KeyA: 4, ArrowRight: 8, KeyD: 8, Space: 16 | 32, Enter: 32, NumpadEnter: 32, Escape: 64 | 128 }
const TYPING = { ArrowUp: 1, ArrowDown: 2, Enter: 32, Escape: 64 | 128 }
const PAD = [[0, 16 | 32], [1, 64], [2, 16], [9, 128], [12, 1], [13, 2], [14, 4], [15, 8]]
const TAP = 25 // thousandths of a second that a press counts at least, so that no tick misses it

export async function play(address, ...parts) {
  const main = document.querySelector('main'), canvas = document.querySelector('canvas'), field = document.querySelector('input')
  const paint = canvas.getContext('2d', { alpha: false })
  const down = new Map(), fingers = new Map()
  let e = null, game = 0n, busy = false, over = false
  let struck = 0, held = 0, leant = 0, pressed = -TAP, by = matchMedia('(pointer: coarse)').matches ? 2 : 0
  let mouse = null, taps = [], text = '', typing = false, sent = 0
  let audio = null, ends = 0, sea = 0, late = 0

  const ratio = () => devicePixelRatio || 1
  const bytes = (at, count) => new Uint8Array(e.memory.buffer, at >>> 0, count >>> 0)
  const words = (at, count) => new TextDecoder().decode(bytes(at, count).slice())
  const put = (text, at, room) => { const from = new TextEncoder().encode(text).subarray(0, room >>> 0); bytes(at, from.length).set(from); return from.length }

  const gamepad = () => {
    const pad = [...(navigator.getGamepads?.() ?? [])].find(p => p && p.mapping === 'standard')
    if (!pad || document.hidden || !document.hasFocus()) return { bits: 0, lean: 0, x: 0, y: 0 }
    const bits = PAD.reduce((all, [i, bit]) => pad.buttons[i]?.pressed ? all | bit : all, 0)
    const [x, y] = pad.axes, side = Math.abs(x) >= Math.abs(y)
    return { bits, lean: side ? (x > .5 ? 8 : x < -.5 ? 4 : 0) : (y > .5 ? 2 : y < -.5 ? 1 : 0), x: Math.round(x * 32767), y: Math.round(y * 32767) }
  }

  const env = {
    page_glass(wide, high) {
      const box = main.getBoundingClientRect(), view = new DataView(e.memory.buffer)
      view.setUint32(wide >>> 0, Math.floor(box.width * ratio()), true)
      view.setUint32(high >>> 0, Math.floor(box.height * ratio()), true)
      return (by === 2 ? 1 : 0) | (document.hidden ? 2 : 0)
    },
    page_hands(at, room) {
      const now = performance.now(), pad = gamepad(), box = canvas.getBoundingClientRect()
      const place = ([x, y]) => [Math.round((x - box.left) * ratio()), Math.round((y - box.top) * ratio())]
      if (pad.bits & ~held & 16) pressed = now
      if (pad.bits || pad.lean) by = 1
      struck |= (pad.bits & ~held) | (pad.lean & ~leant)
      held = pad.bits; leant = pad.lean
      let all = held
      for (const bits of down.values()) all |= bits
      if (now - pressed < TAP) all |= 16
      for (const [id, f] of fingers) if (f.gone && now - f.since >= TAP) fingers.delete(id)
      const numbers = [all, struck, pad.x, pad.y, by, mouse ? 1 : 0, ...(mouse ? place(mouse) : [0, 0]), fingers.size, taps.length]
      for (const [id, f] of fingers) numbers.push(id, ...place(f.at))
      for (const t of taps) numbers.push(...place(t))
      struck = 0; taps = []
      const out = new Int32Array(e.memory.buffer, at >>> 0, room >>> 0)
      out.set(numbers.slice(0, out.length))
      return Math.min(numbers.length, out.length)
    },
    page_text(at, room) { const now = text; text = ''; return put(now, at, room) },
    page_show(wide, high, times, at, count) {
      if (canvas.width !== wide || canvas.height !== high) { canvas.width = wide; canvas.height = high }
      canvas.style.width = wide * times / ratio() + 'px'
      canvas.style.height = high * times / ratio() + 'px'
      const dots = new Uint8ClampedArray(e.memory.buffer, at >>> 0, (count >>> 0) * 4)
      paint.putImageData(new ImageData(dots, wide, high), 0, 0)
      const corner = dots[0] << 16 | dots[1] << 8 | dots[2]
      if (corner !== sea) { sea = corner; main.style.background = '#' + corner.toString(16).padStart(6, '0') }
    },
    page_hungry() {
      if (audio?.state !== 'running') return 0
      return Math.max(0, Math.min(4800, Math.round((0.06 - (ends - audio.currentTime)) * RATE)))
    },
    page_sound(at, count) {
      const all = new Int16Array(e.memory.buffer, at >>> 0, count >>> 0), n = all.length >> 1
      if (!audio || !n) return
      const buffer = audio.createBuffer(2, n, RATE), source = audio.createBufferSource()
      for (const ear of [0, 1]) { const line = buffer.getChannelData(ear); for (let i = 0; i < n; i++) line[i] = all[i * 2 + ear] / 32768 }
      source.buffer = buffer
      source.connect(audio.destination)
      ends = Math.max(ends, audio.currentTime + 0.01)
      source.start(ends)
      ends += n / RATE
    },
    // On a phone its own window for sending things, else the clipboard. Both exist only on https and on this computer.
    page_copy(at, count) {
      const words_ = words(at, count)
      if (by === 2 && navigator.share) { navigator.share({ url: words_ }).catch(() => {}); return 2 }
      if (!navigator.clipboard) return 0
      navigator.clipboard.writeText(words_).catch(() => {})
      return 1
    },
    page_typing(on) {
      if (typing === !!on) return
      typing = !!on
      down.clear()
      if (!typing) return field.blur()
      field.value = ''; sent = 0
      field.focus()
    },
    page_address: (at, room) => put(location.origin, at, room),
  }
  for (const part of parts) Object.assign(env, part({ memory: () => e.memory.buffer, soon: () => { if (document.hidden) frame() } }))

  const { instance } = await WebAssembly.instantiate(await (await fetch(address)).arrayBuffer(), { env })
  e = instance.exports
  const timed = call => { const from = performance.now(), out = call(); if (performance.now() - from > 100) late++; return out }
  game = timed(() => e.start())

  // Also called at once in the handlers below: browsers only let a player's own press open a keyboard, a window for sending
  // or the sound. One call more than needed is harmless.
  function frame() {
    if (busy || over || !e) return
    busy = true
    try { timed(() => e.frame(game)) } catch (error) { over = true; main.textContent = 'Something went wrong. Please load the page again.'; throw error } finally { busy = false }
  }
  const each = () => { frame(); requestAnimationFrame(each) }
  requestAnimationFrame(each)
  // Nobody sees a hidden page, and it is not painted, but its match goes on.
  const clock = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 16)'])))
  clock.onmessage = () => { if (document.hidden) frame() }

  const wake = () => {
    try { audio ??= new AudioContext({ sampleRate: RATE }) } catch { return }
    if (audio.state !== 'running') audio.resume()
  }
  addEventListener('keydown', ev => {
    if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return
    // While a code is typed the letters belong to the field. A phone's keyboard gives no `code`, only a `key`.
    const bits = typing ? TYPING[ev.key] ?? 0 : KEYS[ev.code] ?? 0
    if (!bits) return
    ev.preventDefault()
    down.set(ev.code, bits)
    struck |= bits
    if (bits & 16) pressed = performance.now()
    by = 0
    wake(); frame()
  })
  addEventListener('keyup', ev => down.delete(ev.code))
  addEventListener('blur', () => { down.clear(); fingers.clear() })
  addEventListener('paste', ev => { if (!typing) { text += ev.clipboardData.getData('text/plain').slice(0, 1000); frame() } })
  // The game's text becomes what stands in the field, whatever a phone's keyboard does with it.
  field.addEventListener('input', () => { text += '\b'.repeat(sent) + field.value; sent = [...field.value].length })

  main.addEventListener('pointerdown', ev => {
    ev.preventDefault()
    const at = [ev.clientX, ev.clientY]
    if (ev.pointerType === 'mouse') { mouse = at; by = 0; return }
    by = 2
    fingers.set(ev.pointerId, { at, from: at, since: performance.now(), gone: false })
  })
  main.addEventListener('pointermove', ev => {
    const at = [ev.clientX, ev.clientY], f = fingers.get(ev.pointerId)
    if (ev.pointerType === 'mouse') mouse = at
    else if (f) f.at = at
  })
  main.addEventListener('pointerup', ev => {
    const f = fingers.get(ev.pointerId)
    if (ev.pointerType === 'mouse') { if (ev.button === 0) taps.push([ev.clientX, ev.clientY]) }
    else if (f) {
      if (Math.hypot(f.at[0] - f.from[0], f.at[1] - f.from[1]) < 12) taps.push(f.from)
      f.gone = true
    }
    wake(); frame()
    // Whoever has put the keyboard away gets it back with the next tap.
    if (typing && document.activeElement !== field) field.focus()
  })
  main.addEventListener('pointercancel', ev => fingers.delete(ev.pointerId))
  addEventListener('pagehide', () => { if (!over) { over = true; e.leave(game) } })
  addEventListener('pageshow', ev => { if (ev.persisted) location.reload() })
  // For tests: what the module tells about itself, as decimal text, and how many calls took longer than a tenth of a second.
  const text_of = number => String(BigInt.asUintN(64, number))
  return { tell: what => text_of(e.tell(game, what)), known: ticks => text_of(e.known(ticks)), late: () => late }
}
