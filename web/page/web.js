// The ways to other players, for a page: sockets to the meeting server, direct lines, and what else only a browser can do.
// Nothing is decided here. Blood calls, and what happens waits in one list until Blood takes it with web_next.
// Written for docs/spec/ways.md; nobody has run it.
//
//   import { lines } from './web.js'      page.js puts lines({ memory, soon }) among the module's imports
//   memory()  the module's memory as it is now          soon()  something has come: a hidden page runs a frame

const [UP, DOWN, TOLD, CARD, OPEN, PACKET, SHUT, LINK, HIDDEN, SHOWN] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
const FROM = 5 // the first byte of what the meeting server passes on from another player
const CHOKED = 16384 // bytes that may wait in front of a socket or a line before a packet is left out
const LARGEST = 16000 // no single thing is larger
const KEPT = 1024 // packets in the list; a page that does not look for a while finds the newest
const DEAD = 8192 // packets lost that way without one look: the game behind the list is dead

// Two tabs of one browser are two players. The first has the browser's own key, the next one a key that lasts as long as the tab.
// A page that is loaded again may meet its own old self here, which lets go within the second.
const first = !navigator.locks || await new Promise(tell => {
  const hold = () => { tell(true); return new Promise(() => {}) }
  navigator.locks.request('blood-net', { signal: AbortSignal.timeout(1000) }, hold).catch(() => tell(false))
})

export function lines({ memory, soon }) {
  const list = [], sockets = new Map(), all = new Map(), kept = new Map()
  let waiting = 0, lost = 0

  const bytes = (at, count) => new Uint8Array(memory(), at >>> 0, count >>> 0)
  const text = (at, count) => new TextDecoder().decode(bytes(at, count).slice())
  const say = words => new TextEncoder().encode(words)
  const push = (kind, n = 0, data = say('')) => {
    if (data.length > LARGEST) return
    const packet = kind === PACKET || (kind === TOLD && data[0] === FROM)
    if (packet && ++waiting > KEPT) {
      list.splice(list.findIndex(one => one[3]), 1)
      waiting -= 1
      if (++lost === DEAD) { for (const socket of sockets.values()) socket.close(); for (const other of all.keys()) drop(other) }
    }
    list.push([kind, n, data, packet])
    soon()
  }
  const drop = n => { const line = all.get(n); all.delete(n); try { (line?.pc ?? line?.road)?.close() } catch {} }
  const end = (n, line) => { if (all.get(n) === line) { drop(n); push(SHUT, n) } }

  // Addresses are gathered for at most a second. Then the description goes out in one piece.
  const describe = async (n, line, made) => {
    try {
      const { pc } = line
      await pc.setLocalDescription(await made)
      await new Promise(done => {
        setTimeout(done, 1000)
        pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') done() }
        pc.onicegatheringstatechange()
      })
      if (all.get(n) === line) push(CARD, n, say(pc.localDescription.sdp))
    } catch { end(n, line) }
  }
  const road = async (n, line) => {
    try {
      await line.road.ready // for as long as Blood waits: it drops the line
      if (all.get(n) !== line) return line.road.close()
      const { datagrams } = line.road
      if ('incomingMaxBufferedDatagrams' in datagrams) datagrams.incomingMaxBufferedDatagrams = 1024
      else datagrams.incomingHighWaterMark = 1024
      line.out = (datagrams.createWritable?.() ?? datagrams.writable).getWriter()
      push(OPEN, n)
      for (const reader = datagrams.readable.getReader(); ;) {
        const { value, done } = await reader.read()
        if (done || all.get(n) !== line) break
        push(PACKET, n, value)
      }
    } catch {}
    end(n, line)
  }

  const link = () => { if (location.hash.length > 1) push(LINK, 0, say(location.hash.slice(1))) }
  addEventListener('hashchange', link)
  document.addEventListener('visibilitychange', () => push(document.hidden ? HIDDEN : SHOWN))
  link()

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
      socket.send(bytes(at, count).slice())
      return 1
    },
    web_next(at, room) {
      const next = list.shift()
      if (!next) return 0
      const [kind, n, data, packet] = next, out = bytes(at, room)
      lost = 0
      if (packet) waiting -= 1
      out[0] = kind
      new DataView(memory()).setUint32((at >>> 0) + 1, n, true)
      out.set(data, 5)
      return 5 + data.length
    },
    web_begin(n, offers, at, count) {
      const line = {}
      all.set(n, line)
      try {
        const pc = line.pc = new RTCPeerConnection({ iceServers: text(at, count).split(' ').filter(Boolean).map(urls => ({ urls })) })
        line.channel = pc.createDataChannel('', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 })
        line.channel.binaryType = 'arraybuffer'
        line.channel.onopen = () => push(OPEN, n)
        line.channel.onmessage = ({ data }) => { if (typeof data !== 'string') push(PACKET, n, new Uint8Array(data)) }
        line.channel.onclose = () => end(n, line)
        pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') end(n, line) }
        if (offers) describe(n, line, pc.createOffer())
      } catch { end(n, line) }
    },
    // `offers`: whether this page made the offer; then `sdp` is the answer to it.
    web_meet(n, offers, at, count) {
      const line = all.get(n), sdp = text(at, count)
      if (!line?.pc) return
      const met = line.pc.setRemoteDescription({ type: offers ? 'answer' : 'offer', sdp })
      if (offers) met.catch(() => end(n, line))
      else describe(n, line, met.then(() => line.pc.createAnswer()))
    },
    web_reach(n, at, count) {
      const [address, print = ''] = text(at, count).split('#'), line = {}
      all.set(n, line)
      if (!/^[0-9a-f]{64}$/.test(print)) return end(n, line)
      const value = Uint8Array.from(print.match(/../g), pair => parseInt(pair, 16))
      try { line.road = new WebTransport(address, { serverCertificateHashes: [{ algorithm: 'sha-256', value }] }) } catch { return end(n, line) }
      line.road.closed.catch(() => {}).then(() => end(n, line))
      road(n, line)
    },
    web_send(n, at, count) {
      const line = all.get(n)
      if (line?.channel?.readyState === 'open' && line.channel.bufferedAmount <= CHOKED) { line.channel.send(bytes(at, count).slice()); return 1 }
      if (line?.out && line.out.desiredSize > -32) { line.out.write(bytes(at, count).slice()).catch(() => {}); return 1 }
      return 0
    },
    web_drop: drop,
    web_show(at, count) { history.replaceState(null, '', '#' + text(at, count)) },
    web_now: () => BigInt(Math.round(performance.now() * 1e6)),
    web_wall: () => BigInt(Date.now()),
    web_draw(at, count) { crypto.getRandomValues(bytes(at, count)) },
    // Browsers that keep nothing for a page play on with a key for this one time.
    web_get(at, count, into, room) {
      const name = 'blood-net ' + text(at, count)
      let found = kept.get(name)
      try { found ??= (first ? localStorage : sessionStorage).getItem(name) } catch {}
      const data = Uint8Array.from((found ?? '').match(/../g) ?? [], pair => parseInt(pair, 16)).subarray(0, room >>> 0)
      bytes(into, room).set(data)
      return data.length
    },
    web_put(at, count, from, size) {
      const name = 'blood-net ' + text(at, count), hex = [...bytes(from, size)].map(b => b.toString(16).padStart(2, '0')).join('')
      kept.set(name, hex)
      try { (first ? localStorage : sessionStorage).setItem(name, hex); return 1 } catch { return 0 }
    },
  }
}
