// The ways to other players, for a page: sockets to the meeting server, direct lines, and what else only a browser can do.
// Nothing is decided here. Blood calls, and what happens waits in one list until Blood takes it with web_next.
//
//   play('floe.wasm', lines)      page.js puts lines({ memory, soon }) among the module's imports
//   memory()  the module's memory as it is now          soon()  something has come: a page that nobody sees runs a frame

const [UP, DOWN, TOLD, CARD, OPEN, PACKET, SHUT, LINK, HIDDEN, SHOWN] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
const FROM = 5 // the first byte of what the meeting server passes on from another player
const CHOKED = 16384 // bytes that may wait in front of a socket or a line before a packet is left out
const LARGEST = 16000 // no single thing is larger
const KEPT = 1024 // packets in the list; a page that does not look for a while finds the newest
const DEAD = 8192 // packets lost that way without one look: the game behind the list is dead
const OURS = 'blood-net' // the name of the browser's lock, and how every name on a shelf begins

// A browser may load a page in secret before its player has asked for it. That one waits here, else it would sit down in a match.
if (document.prerendering) await new Promise(done => document.addEventListener('prerenderingchange', done, { once: true }))

// Where this tab keeps what lasts. A browser that keeps nothing refuses even the look.
const store = name => { try { return globalThis[name] } catch { return null } }
let shelf = null, gone = false, looked = false
// page.js listens to this event once the game has looked for the first time.
const elsewhere = () => { if (gone && looked) queueMicrotask(() => dispatchEvent(new Event('elsewhere'))) }
const has_lock = (name, steal) => new Promise(tell => {
  if (!navigator.locks) return tell(true)
  const late = new AbortController()
  let had = false
  const keep = () => { had = true; tell(true); return new Promise(() => {}) }
  const lose = () => { tell(false); if (had) { gone = true; shelf = null; elsewhere() } }
  navigator.locks.request(name, steal ? { steal } : { signal: late.signal }, keep).catch(lose)
  setTimeout(() => late.abort(), 1000) // a page that is loaded again meets its old self here, which lets go within the second
})
// Two tabs are two players. The first has the browser's lock and the shelf that outlives it. With fingers the newest tab is the player, because each link
// that is tapped in a chat opens another one: it takes the lock away, and the older tab keeps nothing any more and says goodbye.
// Every other tab has a shelf that lasts as long as itself, and a lock whose name stands there. So it stays who it is when it is loaded again, even if the
// first has gone by then. Whoever copies a tab copies that shelf too. The copy does not get the lock, and begins as somebody new.
const tabs = store('sessionStorage'), own = tabs?.getItem(OURS)
if (own && await has_lock(own)) shelf = tabs
else {
  for (const name of Object.keys(tabs ?? {})) if (name.startsWith(OURS)) tabs.removeItem(name)
  if (await has_lock(OURS, matchMedia('(pointer: coarse)').matches)) shelf = store('localStorage')
  else {
    shelf = tabs
    const name = `${OURS} ${Math.random()}`
    try { tabs.setItem(OURS, name); has_lock(name) } catch {}
  }
}

export function lines({ memory, soon }) {
  const list = [], sockets = new Map(), all = new Map(), kept = new Map()
  let packets = 0, lost = 0, shown = ''

  const bytes = (at, count) => new Uint8Array(memory(), at >>> 0, count >>> 0)
  const text = (at, count) => new TextDecoder().decode(bytes(at, count))
  const is_packet = ([kind, , data]) => kind === PACKET || (kind === TOLD && data[0] === FROM)
  const push = (kind, n = 0, data = new Uint8Array()) => {
    if (data.length > LARGEST) return
    const one = [kind, n, data]
    if (is_packet(one) && ++packets > KEPT) {
      list.splice(list.findIndex(is_packet), 1)
      packets -= 1
      if (++lost === DEAD) { for (const socket of sockets.values()) socket.close(); for (const [n, line] of all) end(n, line) }
    }
    list.push(one)
    soon()
  }
  // A line that has been dropped tells nothing any more. One that ends by itself says so.
  const tell = (kind, n, line, data) => { if (all.get(n) === line) push(kind, n, data) }
  const drop = n => { const line = all.get(n); all.delete(n); try { (line?.pc ?? line?.road)?.close() } catch {} }
  const end = (n, line) => { if (all.get(n) === line) { drop(n); push(SHUT, n) } }

  // The browser looks for addresses for a second at the most. Then its description goes out in one piece. `ready`: what has to come first.
  const describe = async (n, line, ready) => {
    const { pc } = line
    try {
      await ready
      await pc.setLocalDescription() // the offer, or the answer to theirs
      await new Promise(done => {
        pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') done() }
        pc.onicegatheringstatechange()
        setTimeout(done, 1000)
      })
      tell(CARD, n, line, new TextEncoder().encode(pc.localDescription.sdp))
    } catch { end(n, line) }
  }
  const talk = async (n, line) => {
    try {
      await line.road.ready // for as long as Blood waits: it drops the line
      const { datagrams } = line.road
      // Else a page that is busy for a moment finds a single packet. The second name is that of older browsers.
      datagrams['incomingMaxBufferedDatagrams' in datagrams ? 'incomingMaxBufferedDatagrams' : 'incomingHighWaterMark'] = KEPT
      line.out = (datagrams.createWritable?.() ?? datagrams.writable).getWriter()
      tell(OPEN, n, line)
      for (const reader = datagrams.readable.getReader(); ;) {
        const { value, done } = await reader.read()
        if (done) break
        tell(PACKET, n, line, value)
      }
    } catch {}
    end(n, line)
  }

  // What the game has put there itself is no news, also when its player goes back to it.
  const link = address => { const { hash } = new URL(address); if (hash.length > 1 && hash !== shown) push(LINK, 0, new TextEncoder().encode(hash.slice(1))) }
  const seen = () => push(document.hidden ? HIDDEN : SHOWN)
  // By now the game may have written its own code over it. An entry that page.js has marked is no link that anybody opens: whoever comes to one went back, and
  // its code is as old as the entry.
  addEventListener('hashchange', event => { if (history.state === null) link(event.newURL) })
  document.addEventListener('visibilitychange', seen)
  link(location.href)
  if (document.hidden) seen()
  // The first WebRTC line since a browser was started holds its page up for most of a second. That time is spent now, while the game is still being loaded, and
  // not when a friend comes into a game that is running.
  setTimeout(() => { try { new RTCPeerConnection().close() } catch {} })

  return {
    web_call(n, at, count) {
      let socket
      try { socket = new WebSocket(text(at, count)) } catch { return push(DOWN, n) }
      sockets.set(n, socket)
      socket.binaryType = 'arraybuffer'
      socket.onopen = () => { if (sockets.has(n)) push(UP, n) }
      socket.onmessage = ({ data }) => { if (sockets.has(n) && typeof data !== 'string') push(TOLD, n, new Uint8Array(data)) }
      socket.onclose = () => { if (sockets.delete(n)) push(DOWN, n) }
    },
    web_hang_up(n) { const socket = sockets.get(n); sockets.delete(n); socket?.close() },
    web_tell(n, at, count) {
      const socket = sockets.get(n)
      if (socket?.readyState !== 1 || socket.bufferedAmount > CHOKED) return 0
      socket.send(bytes(at, count))
      return 1
    },
    web_next(at, room) {
      lost = 0
      if (!looked) { looked = true; elsewhere() }
      const next = list.shift()
      if (!next) return 0
      const [kind, n, data] = next, out = bytes(at, room)
      if (is_packet(next)) packets -= 1
      out[0] = kind
      new DataView(memory()).setUint32((at >>> 0) + 1, n, true)
      out.set(data, 5)
      return 5 + data.length
    },
    web_begin(n, offers, at, count) {
      const line = { offers }
      all.set(n, line)
      try {
        const pc = line.pc = new RTCPeerConnection({ iceServers: text(at, count).split(' ').filter(Boolean).map(urls => ({ urls })) })
        const channel = line.channel = pc.createDataChannel('', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 })
        channel.binaryType = 'arraybuffer'
        channel.onopen = () => tell(OPEN, n, line)
        channel.onmessage = ({ data }) => { if (typeof data !== 'string') tell(PACKET, n, line, new Uint8Array(data)) }
        channel.onclose = () => end(n, line)
        pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') end(n, line) }
        if (offers) describe(n, line)
      } catch { end(n, line) }
    },
    // Their description comes twice, written as an offer and as an answer. Which of the two it is follows from who began. The same one again is no news.
    web_meet(n, offer, offer_count, answer, answer_count) {
      const line = all.get(n)
      if (!line?.pc || line.met) return
      line.met = true
      if (line.offers) line.pc.setRemoteDescription({ type: 'answer', sdp: text(answer, answer_count) }).catch(() => end(n, line))
      else describe(n, line, line.pc.setRemoteDescription({ type: 'offer', sdp: text(offer, offer_count) }))
    },
    web_reach(n, at, count) {
      const [address, print = ''] = text(at, count).split('#'), line = { ahead: 0 }
      all.set(n, line)
      if (!/^[0-9a-f]{64}$/i.test(print)) return end(n, line)
      const value = Uint8Array.from(print.match(/../g), pair => parseInt(pair, 16))
      try { line.road = new WebTransport(address, { serverCertificateHashes: [{ algorithm: 'sha-256', value }] }) } catch { return end(n, line) }
      line.road.closed.catch(() => {}).then(() => end(n, line))
      talk(n, line)
    },
    web_send(n, at, count) {
      const line = all.get(n)
      try {
        if (line?.channel?.readyState === 'open' && line.channel.bufferedAmount <= CHOKED) { line.channel.send(bytes(at, count)); return 1 }
        if (line?.out && line.ahead <= CHOKED) {
          const data = bytes(at, count).slice()
          line.ahead += data.length
          line.out.write(data).catch(() => {}).then(() => { line.ahead -= data.length })
          return 1
        }
      } catch {}
      return 0
    },
    web_drop: drop,
    // The room says its code at every step. After 200 changes of its address in ten seconds Chrome takes no notice of any more, not even of its player's.
    web_show(at, count) {
      shown = count ? '#' + text(at, count) : ''
      if (location.hash === shown) return
      try { history.replaceState(history.state, '', shown || location.pathname + location.search) } catch {}
    },
    web_now: () => BigInt(Math.round(performance.now() * 1e6)),
    web_wall: () => BigInt(Date.now()),
    web_draw(at, count) { crypto.getRandomValues(bytes(at, count)) },
    // The whole length, also if there was room for less. Without a shelf the page plays on with a key for this one time.
    web_get(at, count, into, room) {
      const name = `${OURS} ${text(at, count)}`
      let found = kept.get(name)
      try { found ??= shelf?.getItem(name) } catch {}
      const data = Uint8Array.from((found ?? '').match(/../g) ?? [], pair => parseInt(pair, 16))
      bytes(into, room).set(data.subarray(0, room >>> 0))
      return data.length
    },
    web_put(at, count, from, size) {
      const name = `${OURS} ${text(at, count)}`, hex = Array.from(bytes(from, size), b => b.toString(16).padStart(2, '0')).join('')
      kept.set(name, hex)
      try { shelf.setItem(name, hex); return 1 } catch { return 0 }
    },
  }
}
