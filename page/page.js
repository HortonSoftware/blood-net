// The page around a game written in Blood. It hands over what a player does, and shows and sounds what the game gives back.
// Nothing is decided here.
//
//   await play('floe.wasm', lines)    `lines` makes the functions of another file for the same module, the ways to other players

const RATE = 48_000
const [UP, DOWN, LEFT, RIGHT, BUTTON, YES, BACK, MENU] = [1, 2, 4, 8, 16, 32, 64, 128] // as in screen/hands.blood
const KEYS = {
  ArrowUp: UP, ArrowDown: DOWN, ArrowLeft: LEFT, ArrowRight: RIGHT, KeyW: UP, KeyS: DOWN, KeyA: LEFT, KeyD: RIGHT,
  Space: BUTTON | YES, Enter: YES, NumpadEnter: YES, Escape: BACK | MENU,
}
const TYPING = { ArrowUp: UP, ArrowDown: DOWN, ArrowLeft: LEFT, ArrowRight: RIGHT, Enter: YES, Escape: BACK | MENU }
const PAD = [[0, BUTTON | YES], [1, BACK], [2, BUTTON], [9, MENU], [12, UP], [13, DOWN], [14, LEFT], [15, RIGHT]]
const TAP = 25 // thousandths of a second that a press counts at least, so that no tick misses it
const STILL = 12 // a finger that has moved less than this was a tap
const EDGE = 20 // so near the side of the glass an iPhone takes a finger for Back
const NOTCH = 60 // the part of a wheel's notch, about 100, that makes a row
const [BELOW, HERE] = ['below', 'here'] // our two entries in the history: Back leads from the second to the first

export async function play(address, ...parts) {
  const main = document.querySelector('main'), canvas = document.querySelector('canvas'), field = document.querySelector('input')
  const down = new Map(), fingers = new Map(), phone = matchMedia('(pointer: coarse)') // or a tablet
  const calm = matchMedia('(prefers-reduced-motion: reduce)') // what somebody can ask of their device
  let e = null, game = 0n, busy = false, over = false, late = 0, last = 0
  let struck = 0, held = 0, leant = 0, pressed = -TAP, by = phone.matches ? 2 : 0, laid = by
  let mouse = null, moved = false, turned = 0, rows = 0, taps = [], text = '', typing = false, sent = 0
  let paint = null, glass = [0, 0], times = 1, sea = -1, audio = null, ends = 0, lit = null, begun = false, here = '', shares = true

  // Behind another tab, or for a fifth of a second without a picture: a page in a frame that was scrolled out of sight gets none, and does not count as hidden.
  const unseen = () => document.hidden || performance.now() - last > 200
  const ratio = () => devicePixelRatio || 1
  const bytes = (at, count) => new Uint8Array(e.memory.buffer, at >>> 0, count >>> 0)
  const words = (at, count) => new TextDecoder().decode(bytes(at, count).slice())
  const put = (text, at, room) => { const from = new TextEncoder().encode(text).subarray(0, room >>> 0); bytes(at, from.length).set(from); return from.length }

  // All gamepads count as one: every button of each, and the stick that is pushed farthest. A site that shows this page in a frame may forbid them.
  const gamepads = () => { try { return navigator.getGamepads?.() ?? [] } catch { return [] } }
  const gamepad = () => {
    let bits = 0, x = 0, y = 0
    if (!document.hidden && document.hasFocus()) for (const pad of gamepads()) {
      if (pad?.mapping !== 'standard') continue
      for (const [i, bit] of PAD) if (pad.buttons[i]?.pressed) bits |= bit
      if (Math.hypot(pad.axes[0], pad.axes[1]) > Math.hypot(x, y)) [x, y] = pad.axes
    }
    const lean = Math.abs(x) >= Math.abs(y) ? (x > .5 ? RIGHT : x < -.5 ? LEFT : 0) : (y > .5 ? DOWN : y < -.5 ? UP : 0)
    return { bits, lean, x: Math.round(x * 32767), y: Math.round(y * 32767) }
  }

  // The player has pressed something. Only now a page may sound, and only now it may count on staying where it is.
  const wake = () => {
    if (over) return
    begun = true
    try { audio ??= new AudioContext({ sampleRate: RATE }) } catch {}
    audio?.resume().catch(() => {}) // also if it says that it runs: it may be about to stop, see `visibilitychange`
    // Else a phone in the lobby would lock itself. A browser that says no is asked again with the next press.
    if (!lit) {
      lit = true
      navigator.wakeLock?.request('screen').then(lock => { lit = lock; lock.onrelease = () => { lit = null }; if (over) lock.release() }, () => { lit = null })
    }
    // On many phones a thumb that pulls in from the edge means Back, and the stick lies there. So Back only leads to an entry of ours.
    if (history.state !== HERE) { history.replaceState(BELOW, '', location.href); history.pushState(HERE, '', location.href) }
  }

  const env = {
    page_glass(wide, high) {
      const box = main.getBoundingClientRect(), view = new DataView(e.memory.buffer)
      // 2560 dots at a ratio of 1.5 come as 1706.6666: rounded down that would be a dot less, and a much smaller picture.
      glass = [Math.round(box.width * ratio()), Math.round(box.height * ratio())]
      view.setUint32(wide >>> 0, glass[0], true)
      view.setUint32(high >>> 0, glass[1], true)
      // The rows of a menu stand higher for fingers. A tap was meant for the row that stood there: for another hand they are laid out anew only behind it.
      if (!taps.length && ![...fingers.values()].some(f => f.still)) laid = by
      return (laid === 2 ? 1 : 0) | (unseen() ? 2 : 0) | (calm.matches ? 4 : 0)
    },
    page_hands(at, room) {
      const now = performance.now(), pad = gamepad(), box = canvas.getBoundingClientRect(), fresh = pad.bits & ~held
      // In dots of the picture that was shown last. Rounded down: a finger just left of it is not in its first column.
      const place = ([x, y]) => [Math.floor((x - box.left) * ratio() / times), Math.floor((y - box.top) * ratio() / times)]
      if (fresh) queueMicrotask(wake) // behind this call: to make the sound can take a tenth of a second
      if (fresh & BUTTON) pressed = now
      if (pad.bits || Math.hypot(pad.x, pad.y) > 7849) by = 1
      struck |= fresh | (pad.lean & ~leant)
      held = pad.bits; leant = pad.lean
      if (rows) { struck |= rows > 0 ? DOWN : UP; rows -= Math.sign(rows) }
      let all = held
      for (const bits of down.values()) all |= bits
      if (now - pressed < TAP) all |= BUTTON
      for (const [id, f] of fingers) if (f.gone && now - f.since >= TAP) fingers.delete(id)
      const numbers = [all, struck, pad.x, pad.y, by, moved ? 1 : 0, ...(moved ? place(mouse) : [0, 0]), fingers.size, taps.length]
      for (const [id, f] of fingers) numbers.push(id, ...place(f.at))
      for (const t of taps) numbers.push(...place(t))
      struck = 0; moved = false; taps = []
      const out = new Int32Array(e.memory.buffer, at >>> 0, room >>> 0)
      out.set(numbers.slice(0, out.length))
      return Math.min(numbers.length, out.length)
    },
    page_text(at, room) { const now = text; text = ''; return put(now, at, room) },
    page_show(wide, high, size, at, count) {
      // Not before: a canvas that nothing shines through is a black box until something is painted on it.
      paint ??= canvas.getContext('2d', { alpha: false })
      if (canvas.width !== wide || canvas.height !== high) { canvas.width = wide; canvas.height = high }
      times = size
      // In the middle, but on whole dots of the glass: else some dots of the picture would be wider than others.
      const [width, height] = [wide * times, high * times], [left, top] = [glass[0] - width, glass[1] - height].map(rest => Math.floor(rest / 2))
      for (const [side, dots] of Object.entries({ left, top, width, height })) canvas.style[side] = dots / ratio() + 'px'
      const dots = new Uint8ClampedArray(e.memory.buffer, at >>> 0, (count >>> 0) * 4)
      paint.putImageData(new ImageData(dots, wide, high), 0, 0)
      // All around it, also beside a phone's notch, is the colour of its corner.
      const corner = dots[0] << 16 | dots[1] << 8 | dots[2]
      if (corner !== sea) { sea = corner; main.style.background = document.documentElement.style.background = '#' + corner.toString(16).padStart(6, '0') }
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
    // A phone has a window of its own for sending things. If the browser refuses it, which it says too late for this press, the next one copies. Else the text is
    // marked in a field and copied from there: that says at once whether it went, which `clipboard` does not.
    page_copy(at, count) {
      const all = words(at, count)
      if (laid === 2 && shares && navigator.share) {
        navigator.share(/^https?:/.test(all) ? { url: all } : { text: all }).catch(error => { if (error.name === 'NotAllowedError') shares = false })
        return 2
      }
      const box = Object.assign(document.createElement('textarea'), { value: all, readOnly: true })
      box.style.cssText = 'position: fixed; top: 0; left: 0; opacity: 0; font-size: 16px'
      document.body.append(box)
      box.focus()
      box.setSelectionRange(0, all.length)
      const went = document.execCommand('copy')
      box.remove()
      if (!went) navigator.clipboard?.writeText(all).catch(() => {})
      return went ? 1 : 0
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
  for (const part of parts) Object.assign(env, part({ memory: () => e.memory.buffer, soon: () => { if (unseen()) frame() } }))

  const { instance } = await WebAssembly.instantiateStreaming(fetch(address), { env })
  e = instance.exports
  const timed = call => { const from = performance.now(), out = call(); if (performance.now() - from > 100) late++; return out }
  game = timed(() => e.start())
  if (!game) throw Error('the game did not start')

  // For good. `text` stands in place of the picture from now on.
  const stop = text => {
    over = true
    if (text) main.textContent = text
    clock.terminate()
    audio?.close()
    lit?.release?.()
  }
  // Also called at once in the handlers below: browsers only let a player's own press open a keyboard, a window for sending
  // or the sound. One call more than needed is harmless.
  function frame() {
    if (busy || over || !game) return
    busy = true
    try { timed(() => e.frame(game)); here = location.href } catch (error) { stop('Something went wrong. Please load the page again.'); throw error } finally { busy = false }
  }
  // Twice, because on a slow phone a picture itself may take that long.
  const each = () => { last = performance.now(); frame(); last = performance.now(); if (!over) requestAnimationFrame(each) }
  requestAnimationFrame(each)
  // A page that nobody sees is not painted, but its match goes on.
  const clock = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 16)'])))
  clock.onmessage = () => { if (unseen()) frame() }
  const let_go = () => { down.clear(); fingers.clear() }
  // A phone that is put away is silent: some browsers play on in the pocket. On a PC the music goes on behind another tab.
  document.addEventListener('visibilitychange', () => { if (document.hidden) { let_go(); if (phone.matches) audio?.suspend().catch(() => {}) } else if (begun) wake() })

  addEventListener('keydown', ev => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return
    // While a code is typed the letters belong to the field. A phone's keyboard gives no `code`, only a `key`.
    const bits = typing ? TYPING[ev.key] ?? 0 : KEYS[ev.code] ?? 0
    if (!bits) return
    ev.preventDefault()
    if (ev.repeat) return
    down.set(ev.code, bits)
    struck |= bits
    if (bits & BUTTON) pressed = performance.now()
    if (!typing || !phone.matches) by = 0 // the keyboard that a tap has brought is no other hand
    wake(); frame()
  })
  // A Mac does not say which keys were let go while its command key was down.
  addEventListener('keyup', ev => { if (ev.key === 'Meta') down.clear(); else down.delete(ev.code) })
  addEventListener('blur', let_go)
  addEventListener('paste', ev => { if (!typing) { text += ev.clipboardData.getData('text/plain').slice(0, 1000); wake(); frame() } })
  // The game's text becomes what stands in the field, whatever a phone's keyboard does with it.
  field.addEventListener('input', () => { if (typing) { text += '\b'.repeat(sent) + field.value; sent = [...field.value].length } })

  const lifted = () => {
    wake(); frame()
    // Whoever has put the keyboard away gets it back with the next tap.
    if (typing) field.focus()
  }
  main.addEventListener('pointerdown', ev => {
    if (ev.pointerType === 'mouse') return
    ev.preventDefault() // else the browser makes up a mouse behind the finger, and its click takes the keyboard away
    by = 2
    const at = [ev.clientX, ev.clientY]
    fingers.set(ev.pointerId & 0x7FFFFFFF, { at, from: at, since: performance.now(), still: true, gone: false })
  })
  main.addEventListener('pointermove', ev => {
    const at = [ev.clientX, ev.clientY], f = fingers.get(ev.pointerId & 0x7FFFFFFF)
    if (ev.pointerType === 'mouse') { moved ||= mouse?.[0] !== at[0] || mouse?.[1] !== at[1]; mouse = at; return }
    if (!f) return
    f.at = at
    if (Math.hypot(at[0] - f.from[0], at[1] - f.from[1]) >= STILL) f.still = false
  })
  main.addEventListener('pointerup', ev => {
    const f = fingers.get(ev.pointerId & 0x7FFFFFFF)
    if (ev.pointerType === 'mouse') { by = 0; if (ev.button === 0) taps.push([ev.clientX, ev.clientY]) }
    else if (f) { f.gone = true; if (f.still) taps.push(f.from) }
    // On an iPhone it is not this event but `touchend`, right behind it, that counts as something the player did.
    if (ev.pointerType !== 'touch' || !('ontouchend' in window)) lifted()
  })
  main.addEventListener('pointercancel', ev => fingers.delete(ev.pointerId & 0x7FFFFFFF))
  main.addEventListener('touchend', ev => { if (ev.cancelable) ev.preventDefault(); lifted() })
  main.addEventListener('touchstart', ev => {
    if ([...ev.changedTouches].some(t => t.clientX < EDGE || t.clientX > innerWidth - EDGE)) ev.preventDefault()
  }, { passive: false })
  // A thumb that rests is no wish for the browser's menu.
  main.addEventListener('contextmenu', ev => ev.preventDefault())
  // A row for each notch. A touchpad sends many small parts of one. Who turns back begins anew, and ten rows wait at the most.
  addEventListener('wheel', ev => {
    const part = ev.deltaY * [1, 33, 100][ev.deltaMode]
    turned = turned * part < 0 ? part : turned + part
    if (rows * part < 0) rows = 0
    if (Math.abs(turned) < NOTCH) return
    rows = Math.max(-10, Math.min(10, rows + Math.sign(turned))); turned = 0
    by = 0
  }, { passive: true })

  // `null` is an entry that is not ours: somebody typed another link into the address, and web.js hears of it.
  addEventListener('popstate', ev => {
    if (over || ev.state === null) return
    history.pushState(HERE, '', here)
    struck |= MENU
    frame()
  })
  // Goodbye to the others, so that nobody has to wait for this player.
  const leave = text => { if (!over) { stop(text); e.leave(game) } }
  addEventListener('pagehide', () => leave(''))
  // That tab may be closed by the time somebody looks at this one again, so a tap takes the game back.
  addEventListener('elsewhere', () => { if (over) return; leave('This game goes on in another tab. Tap to play it here.'); main.addEventListener('pointerup', () => location.reload()) })
  // The browser had put the page away and shows it again as it was. Its match is gone.
  addEventListener('pageshow', ev => { if (ev.persisted) location.reload() })
  // For tests: what the module tells about itself, as decimal text, and how many calls took longer than a tenth of a second.
  const text_of = number => String(BigInt.asUintN(64, number))
  return { tell: what => text_of(e.tell(game, what)), known: ticks => text_of(e.known(ticks)), late: () => late }
}
