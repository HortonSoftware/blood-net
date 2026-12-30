// bun tools/steam/gen.ts SDK_FOLDER
//
// Reads Valve's steam_api.json and writes what this library needs of it: steam/valve/functions.blood, structs.blood and
// consts.blood, and beside this file what `b run records.main` checks them with. Last it writes steam_api64.def, the names of
// all functions that the folder steam declares: tools/setup.ps1 makes the file out of it that our programs are linked with.
// Only for the day on which a new SDK comes in, or a function of Valve's is declared by hand. SDK_FOLDER is .tools/valve-1.61
// after the first run of that check. It needs bun and, from .tools, zig in the path.
//
// Where a field lies is not worked out here: Valve's headers go through a C++ compiler for each system.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [sdk] = process.argv.slice(2)
const here = import.meta.dir, out = join(here, '../../steam/valve')
const api = await Bun.file(join(sdk, 'steam', 'steam_api.json')).json()
const INTERFACES = ['ISteamNetworkingSockets', 'ISteamNetworkingUtils', 'ISteamNetworkingMessages', 'ISteamMatchmaking',
  'ISteamFriends', 'ISteamUser', 'ISteamUtils', 'ISteamGameServer', 'ISteamParties', 'ISteamApps', 'ISteamUserStats']
// Structs whose helper functions are taken along, and callbacks of the chosen interfaces.
const HELPERS = ['SteamNetworkingIPAddr', 'SteamNetworkingIdentity', 'SteamNetworkingMessage_t', 'SteamNetworkingConfigValue_t']
const CALLBACK_RANGES = [[100, 199], [200, 299], [300, 399], [500, 599], [700, 799], [1000, 1199], [1200, 1299], [5300, 5399]]
// One value or many? The JSON does not say it for these, and no compiler can tell: read Valve's comment on every pointer that a count follows.
const ARRAYS = new Set(['SendMessages.pOutMessageNumberOrResult', 'GetPOPList.list', 'GetInstalledDepots.pvecDepots', 'GetDownloadedLeaderboardEntry.pDetails'])
// Not in the JSON at all: written down here from steam_api.h and steam_api_internal.h.
const DISPATCH = [
  ['SteamAPI_GetHSteamPipe', 'int', []], ['SteamGameServer_GetHSteamPipe', 'int', []],
  ['SteamAPI_ManualDispatch_Init', 'void', []], ['SteamAPI_ManualDispatch_RunFrame', 'void', [['hSteamPipe', 'int']]],
  ['SteamAPI_ManualDispatch_GetNextCallback', 'bool', [['hSteamPipe', 'int'], ['pCallbackMsg', 'CallbackMsg_t *']]],
  ['SteamAPI_ManualDispatch_FreeLastCallback', 'void', [['hSteamPipe', 'int']]],
  ['SteamAPI_ManualDispatch_GetAPICallResult', 'bool', [['hSteamPipe', 'int'], ['hSteamAPICall', 'uint64'], ['pCallback', 'void *'],
    ['cubCallback', 'int'], ['iCallbackExpected', 'int'], ['pbFailed', 'bool *']]],
] as [string, string, [string, string][]][]
const CALLBACK_MSG = { struct: 'CallbackMsg_t', fields: [{ fieldname: 'm_hSteamUser', fieldtype: 'int' }, { fieldname: 'm_iCallback', fieldtype: 'int' },
  { fieldname: 'm_pubParam', fieldtype: 'void *' }, { fieldname: 'm_cubParam', fieldtype: 'int' }] }

const SCALARS: Record<string, string> = { bool: 'bool', char: 'i8', 'unsigned char': 'u8', 'signed char': 'i8', short: 'i16', 'unsigned short': 'u16', int: 'i32',
  'unsigned int': 'u32', 'long long': 'i64', 'unsigned long long': 'u64', float: 'f32', double: 'f64', intptr_t: 'i64', int32_t: 'i32', int64_t: 'i64', uint64_steamid: 'u64', uint64_gameid: 'u64' }
const typedefs = new Map<string, string>(api.typedefs.map((t: any) => [t.typedef, t.type]))
const enums = new Map<string, any>()
const addEnums = (list: any[] = []) => list.forEach(e => enums.set(e.enumname, e))
addEnums(api.enums)
for (const i of api.interfaces) addEnums(i.enums)
for (const s of [...api.structs, ...api.callback_structs]) addEnums(s.enums)
for (const s of api.structs) if (s.struct === 'SteamNetworkingIdentity') s.fields.find((f: any) => f.fieldname === 'm_szUnknownRawString').fieldtype = 'uint8 [128]'
const structs = new Map<string, any>([...api.structs, ...api.callback_structs, CALLBACK_MSG].map((s: any) => [s.struct, s]))
// Those that are not the type of anything: Valve's functions take or give them as plain numbers.
const usedEnums = new Set<string>(['EAccountType', 'EFriendFlags', 'ESteamAPIInitResult', 'ESteamNetConnectionEnd'])
const OPAQUE = new Set(['SteamDatagramRelayAuthTicket', 'SteamDatagramHostedAddress', 'SteamDatagramGameCoordinatorServerLogin'])

/// The Blood name of a plain value, or nothing.
function scalar(t: string): string | undefined {
  t = t.replace(/^const /, '').trim()
  if (SCALARS[t]) return SCALARS[t]
  if (enums.has(t)) { usedEnums.add(t); return 'i32' }
  const d = typedefs.get(t)
  return d === undefined || d === t ? undefined : scalar(d)
}
const isStruct = (t: string) => structs.has(t) || OPAQUE.has(t)

const KEYWORDS = new Set(['test', 'region', 'recur', 'type', 'match', 'move', 'mut', 'fn', 'loop', 'view', 'from', 'layer', 'service', 'bundle', 'fork', 'scope', 'race', 'all', 'is', 'in', 'self', 'priv', 'pub', 'default', 'needs', 'fails', 'fail'])
const snake = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2').replace(/__+/g, '_').replace(/^_|_$/g, '').toLowerCase().replace(/p2_p/g, 'p2p').replace(/i_pv([46])/g, 'ipv$1')
/// m_ulSteamIDLobby -> steam_id_lobby. Two that end up the same keep their full names.
const short = (s: string) => snake(s.replace(/^m_+/, '').replace(/^(?:ppsz|psz|pch|pub|pcb|pcub|punn?|pus|pul|psteam|pps|pp|pb|pe|pn|pfn|rgub|rgch|rgf|rtime|cub|cch|cb|usec|un|ul|us|sz|fl|id|h|e|b|n|i|c|p)(?=[A-Z])/, ''))
function names(list: string[]): string[] {
  const s = list.map(short)
  return s.map((n, i) => { const r = n === '' || /^\d/.test(n) || s.indexOf(n) !== s.lastIndexOf(n) ? snake(list[i].replace(/^m_+/, '')) : n; return KEYWORDS.has(r) ? `${r}_` : r })
}

type Skip = { name: string; why: string }
const skipped: Skip[] = []

function callbackType(t: string): string | undefined {
  const d = typedefs.get(t) ?? (t === 'SteamAPIWarningMessageHook_t' ? 'void (*)(int, const char *)' : undefined)
  const m = d?.match(/^void \(\*\)\((.*)\)$/)
  if (!m) return
  return `fn(${m[1].split(',').map(p => { p = p.trim(); return p === 'const char *' ? 'std.ffi.CStr' : /\*$/.test(p) ? 'std.ffi.Ptr<u8>' : scalar(p) }).join(', ')})`
}

function param(method: string, p: any, name: string): string {
  const flat = (p.paramtype_flat ?? p.paramtype) as string
  const s = scalar(flat)
  if (s) return `${name}: ${s}`
  const cb = callbackType(flat)
  if (cb) return `${name}: Option<${cb}>`
  if (flat === 'const char *') return `${name}: std.ffi.CStr`
  if (/^(void|char|uint8) \*$/.test(flat)) return `@ptr mut ${name}: [u8]`
  if (/^const (void|uint8) \*$/.test(flat)) return `@ptr ${name}: [u8]`
  if (/^SteamNetworkingErrMsg &$/.test(flat)) return `@ptr mut ${name}: [u8]`
  if (/\*\s*const \*$/.test(flat)) return `@ptr ${name}: [u64]`
  if (/\*\*$/.test(flat)) return `@ptr mut ${name}: [u64]`
  const m = flat.match(/^(const )?(\w+) (\*|&)$/)
  if (m) {
    const [, isConst, base, ref] = m
    if (/^ISteam/.test(base)) return `${name}: ${base}`
    if (base === 'size_t') return `mut ${name}: std.ffi.CSize`
    const el = base === 'CSteamID' ? 'u64' : scalar(base)
    if (el && isConst) return `@ptr ${name}: [${el}]`
    if (el) return ('out_array_call' in p || 'array_count' in p || ARRAYS.has(`${method}.${p.paramname}`)) ? `@ptr mut ${name}: [${el}]` : `mut ${name}: ${el}`
    if (isStruct(base)) return isConst ? `@ptr ${name}: ${ref === '*' ? 'Option<[u8]>' : '[u8]'}` : `@ptr mut ${name}: [u8]`
  }
  throw new Error(isStruct(flat) ? `${flat} by value: on Linux and macOS it is packed in a way that Blood cannot say` : `no Blood type for ${flat}`)
}

function result(t: string): string {
  if (t === 'void') return ''
  const s = scalar(t)
  if (s) return ` -> ${s}`
  if (t === 'const char *') return ' -> Option<std.ffi.CStr>'
  const m = t.match(/^(?:const )?(\w+) \*$/)
  if (m?.[1] === 'SteamNetworkingMessage_t') return ' -> u64'
  if (m) return /^ISteam/.test(m[1]) ? ` -> Option<${m[1]}>` : ` -> Option<std.ffi.Ptr<u8>>`
  throw new Error(isStruct(t) ? `${t} by value: on Linux and macOS it is packed in a way that Blood cannot say` : `no Blood type for ${t}`)
}

/// LobbyEnter_t -> LobbyEnter
function blood(t: string) { return t.replace(/_t$/, '').replace(/Callback$/, '') }

const handles = new Set<string>()
function declare(symbol: string, op: string, method: string, self: string | undefined, params: any[], returns: string): string | undefined {
  try {
    const ns = names(params.map(p => p.paramname))
    const ps = params.map((p, i) => param(method, p, ns[i]))
    const r = result(returns)
    const me = self === undefined ? [] : [/^ISteam/.test(self) ? `me: ${self}` : self === 'SteamNetworkingMessage_t' ? 'me: u64' : `@ptr mut me: [u8]`]
    if (self && /^ISteam/.test(self)) handles.add(self)
    ;[...ps, r].forEach(x => { for (const h of x.matchAll(/\bISteam\w+/g)) handles.add(h[0]) })
    return `    fn ${op}(${[...me, ...ps].join(', ')})${r} = "${symbol}"`
  } catch (e) { skipped.push({ name: symbol, why: (e as Error).message }); return }
}

// The functions.
const services: string[] = []
let functions = 0
function service(name: string, doc: string, lines: (string | undefined)[]) {
  const ok = lines.filter(l => l !== undefined)
  functions += ok.length
  services.push(`/// ${doc}\npub shareable extern service ${name} {\n${ok.join('\n')}\n}\n`)
}
const chosen = INTERFACES.map(n => api.interfaces.find((i: any) => i.classname === n))
const accessors: (string | undefined)[] = []
for (const i of chosen) {
  const seen = new Set<string>()
  service(i.classname.replace(/^ISteam/, ''), `${i.classname}, version ${i.version_string}.`, i.methods.map((m: any) => {
    let op = snake(m.methodname_flat.replace(/^SteamAPI_ISteam\w+?_/, ''))
    if (seen.has(op) || KEYWORDS.has(op)) op += '_'
    seen.add(op)
    return declare(m.methodname_flat, op, m.methodname, i.classname, m.params, m.returntype_flat ?? m.returntype)
  }))
  for (const a of i.accessors) accessors.push(declare(a.name_flat, snake(a.name.replace(/^Steam/, '').replace(/_SteamAPI$/, '')), a.name, undefined, [], `${i.classname} *`))
}
service('Accessors', 'Where the interfaces come from. The names carry the version, so a binding fits one SDK.', accessors)
for (const s of HELPERS) {
  const c = structs.get(s)
  service(`${blood(s)}Fns`, `Helper functions of ${s}. ToString and ParseString need a session, the others do not.`,
    c.methods.map((m: any) => declare(m.methodname_flat, snake(m.methodname_flat.replace(`SteamAPI_${s}_`, '')), m.methodname, s, m.params, m.returntype_flat ?? m.returntype)))
}
service('Dispatch', 'Fetching callbacks by hand. The JSON leaves these out, so they are listed in gen.ts.', DISPATCH.map(([n, r, ps]) =>
  declare(n, snake(n.replace(/^SteamAPI_(ManualDispatch_)?/, '')), n, undefined, ps.map(([paramname, paramtype]) => ({ paramname, paramtype })), r)))

// The structs: callbacks of the chosen interfaces and what the functions point at.
const wanted = new Set<string>(['CallbackMsg_t'])
for (const c of api.callback_structs) if (!/^GSStats/.test(c.struct) && CALLBACK_RANGES.some(([a, b]) => c.callback_id >= a && c.callback_id <= b)) wanted.add(c.struct)
for (const s of api.structs) if (chosen.some(i => i.methods.some((m: any) => [m.returntype, ...m.params.map((p: any) => p.paramtype)].some((t: string) => new RegExp(`\\b${s.struct}\\b`).test(t))))) wanted.add(s.struct)
for (const name of [...wanted]) for (const f of structs.get(name).fields) if (structs.has(f.fieldtype)) wanted.add(f.fieldtype)
const readable = (f: any) => !f.private && !/reserve|_pad|^m_pfn/i.test(f.fieldname)
const layouts = [...wanted].filter(n => !OPAQUE.has(n)).map(n => structs.get(n))

const tmp = join(here, '../../out/records')
mkdirSync(tmp, { recursive: true })
const where = (s: any, f: any) => `offsetof(${s.struct}, ${f.fieldname === 'm_int64' ? 'm_val.m_int64' : f.fieldname})`
const table = layouts.map(s => [`sizeof(${s.struct})`, ...s.fields.filter(readable).map((f: any) => where(s, f))])
writeFileSync(join(tmp, 'offsets.cpp'), `#include <cstddef>\n#include "steam/steam_api.h"\n#include "steam/isteamgameserver.h"\n#include "steam/steamnetworkingfakeip.h"\nextern "C" const int offsets[] = {\n${table.map(t => '  ' + t.join(', ')).join(',\n')}\n};\n`)
const TARGETS = { windows: 'x86_64-windows-gnu', linux: 'x86_64-linux-gnu', linux_arm: 'aarch64-linux-gnu', mac: 'x86_64-macos', mac_arm: 'aarch64-macos' }
const read: Record<string, number[]> = {}
for (const [k, target] of Object.entries(TARGETS)) {
  const ll = join(tmp, `offsets-${k}.ll`)
  const r = Bun.spawnSync(['zig', 'c++', '-target', target, '-std=c++17', '-w', '-fno-sanitize=all', '-I', sdk, '-S', '-emit-llvm', join(tmp, 'offsets.cpp'), '-o', ll])
  if (r.exitCode !== 0) throw new Error(`${target}: ${r.stderr.toString().slice(0, 2000)}`)
  read[k] = [...(await Bun.file(ll).text()).match(/@offsets = .*?\[(i32 .*?)\]/)![1].matchAll(/i32 (-?\d+)/g)].map(m => Number(m[1]))
}
const same = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => x === b[i])
for (const k of ['linux_arm', 'mac', 'mac_arm']) if (!same(read[k], read.linux)) throw new Error(`${k} is laid out differently from linux`)

const structText: string[] = []
/// Whether Blood may copy the record as it stands: no text and no list in it.
const copies = (s: any): boolean => s.fields.filter(readable).every((f: any) => structs.has(f.fieldtype) ? copies(structs.get(f.fieldtype)) : !/\[/.test(f.fieldtype))
let stamp = 0
const fill: string[] = [], expect: string[] = []
/// C++ that fills one field, and the Blood test that it came through.
function sample(type: string, cpp: string, b: string): [string, string] {
  const array = type.match(/^([\w ]+?) \[(\d+)\]$/), k = ++stamp % 100 + 1, el = array?.[1] === 'CSteamID' ? 'u64' : array && scalar(array[1])
  // A text fills its place to the last letter, so that one read too short shows.
  if (array?.[1] === 'char') return [`letters(${cpp}, ${k});`, `${b} == letters(${k}, ${Number(array[2]) - 1})`]
  if (array) return [`for (int i = 0; i < ${array[2]}; i++) put(${cpp}[i], ${k}ull + i);`, `${b} == [${el === 'u64' ? `${k} + i` : `(${k} + i).to_${el}()`} for i in 0u64..${array[2]}]`]
  if (structs.has(type)) {
    const fields = structs.get(type).fields.filter(readable), ns = names(fields.map((f: any) => f.fieldname))
    const parts = fields.map((f: any, i: number) => sample(f.fieldtype, `${cpp}.${f.fieldname}`, `${b}.${ns[i]}`))
    return [parts.map((p: any) => p[0]).join(' '), parts.map((p: any) => p[1]).join(' && ')]
  }
  const v = /\*/.test(type) || type === 'CSteamID' || type === 'CGameID' ? 'u64' : scalar(type)!
  // False the first time round and true the second: the padding around it (0xEE) would read as true.
  if (v === 'bool') return [`put(${cpp}, round);`, `${b} == round`]
  if (v[0] === 'f') return [`${cpp} = ${k}.5f;`, `${b} == ${k}.5`]
  // Values that show a wrong sign or a wrong width.
  const n = v[0] === 'i' ? -BigInt(k) - (v === 'i64' ? 1n << 40n : 0n) : (1n << BigInt(Number(v.slice(1)))) - BigInt(k)
  return [`put(${cpp}, ${v[0] === 'i' ? `(unsigned long long)${n}ll` : `${n}ull`});`, `${b} == ${n}`]
}
let at = 0, moved = 0
const positions: string[] = []
for (const s of layouts) {
  const fields = s.fields.filter(readable), n = fields.length + 1
  const big = read.windows.slice(at, at + n), small = read.linux.slice(at, at + n)
  at += n
  if (!same(big, small)) moved++
  const ns = names(fields.map((f: any) => f.fieldname)), name = blood(s.struct)
  positions.push(`static_assert(sizeof(${s.struct}) == AT(${big[0]}, ${small[0]}));`, ...fields.map((f: any, i: number) => `static_assert(${where(s, f)} == AT(${big[i + 1]}, ${small[i + 1]}));`))
  const typed = fields.map((f: any): [string, (o: string) => string] => {
    const array = f.fieldtype.match(/^([\w ]+?) \[(\d+)\]$/)
    if (array && array[1] === 'char') return ['str', o => `text_at(b, ${o}, ${array[2]})`]
    if (array?.[1] === 'CSteamID') return ['Vec<u64>', o => `u64s_at(b, ${o}, ${array[2]})`]
    if (array && scalar(array[1])) { const el = scalar(array[1])!; return [`Vec<${el}>`, o => `${el}s_at(b, ${o}, ${array[2]})`] }
    if (/\*/.test(f.fieldtype)) return ['u64', o => `u64_at(b, ${o})`]
    if (f.fieldtype === 'CSteamID' || f.fieldtype === 'CGameID') return ['u64', o => `u64_at(b, ${o})`]
    const v = scalar(f.fieldtype)
    if (v) return [v, o => `${v}_at(b, ${o})`]
    if (structs.has(f.fieldtype)) return [blood(f.fieldtype), o => `${blood(f.fieldtype)}.read(b, ${o}, p)`]
    throw new Error(`${s.struct}.${f.fieldname}: ${f.fieldtype}`)
  })
  const body = (o: number[]) => `${name} { ${ns.map((x, i) => `${x}: ${typed[i][1](o[i + 1] === 0 ? 'at' : `at + ${o[i + 1]}`)}`).join(', ')} }`
  const samples = fields.map((f: any, i: number) => sample(f.fieldtype, `x->${f.fieldname === 'm_int64' ? 'm_val.m_int64' : f.fieldname}`, `x.${ns[i]}`))
  fill.push(`  { Filled<${s.struct}> x; ${samples.map((p: any) => p[0]).join(' ')} }`)
  expect.push(`    t.one("${s.struct}", steam.valve.${name}.size(t.pack), { b, p => ${samples.length ? `let x = steam.valve.${name}.read(b, 0, p); ${samples.map((p: any) => p[1]).join(' && ')}` : `let _ = steam.valve.${name}.read(b, 0, p); true`} })`)
  const doc = `/// ${s.struct}${s.callback_id ? `, callback ${s.callback_id}` : ''}: ${big[0]} bytes on Windows${big[0] === small[0] ? ' and elsewhere' : `, ${small[0]} elsewhere`}.`
  structText.push(`${doc}\n${copies(s) ? '@derive(Copy)\n' : ''}pub struct ${name} { ${ns.map((x, i) => `pub ${x}: ${typed[i][0]}`).join(', ')} }${s.callback_id ? `\npub const ${name}.NUMBER: i32 = ${s.callback_id}` : ''}
pub fn ${name}.size(${big[0] === small[0] ? '_p' : 'p'}: Pack) -> u64 { ${big[0] === small[0] ? big[0] : `if p is .Large { ${big[0]} } else { ${small[0]} }`} }
pub fn ${name}.read(${fields.length ? 'b' : '_b'}: [u8], ${fields.length ? 'at' : '_at'}: u64, ${same(big.slice(1), small.slice(1)) && !typed.some(t => t[1]('0').endsWith(', p)')) ? '_p' : 'p'}: Pack) -> ${name} {
${same(big.slice(1), small.slice(1)) ? `    ${body(big)}` : `    match p {\n        .Large => ${body(big)}\n        .Small => ${body(small)}\n    }`}
}\n`)
}
const READERS = `/// Valve packs its structs to 8 bytes on Windows and to 4 on Linux and macOS.
@derive(Copy, Eq, Show)
pub enum Pack { Large, Small }
pub fn Pack.here() -> Pack { if std.os.target() is .Windows { .Large } else { .Small } }

priv fn u8_at(b: [u8], at: u64) -> u8 { b[at] }
priv fn bool_at(b: [u8], at: u64) -> bool { b[at] != 0 }
priv fn u16_at(b: [u8], at: u64) -> u16 { std.bytes.load_u16_le(b, at) }
priv fn i16_at(b: [u8], at: u64) -> i16 { u16_at(b, at).to_i16() }
priv fn u32_at(b: [u8], at: u64) -> u32 { std.bytes.load_u32_le(b, at) }
priv fn i32_at(b: [u8], at: u64) -> i32 { u32_at(b, at).to_i32() }
priv fn u64_at(b: [u8], at: u64) -> u64 { std.bytes.load_u64_le(b, at) }
priv fn i64_at(b: [u8], at: u64) -> i64 { u64_at(b, at).to_i64() }
priv fn f32_at(b: [u8], at: u64) -> f32 { std.f32.from_bits(u32_at(b, at)) }
priv fn u8s_at(b: [u8], at: u64, n: u64) -> Vec<u8> { std.slice.to_vec(b[at..at + n]) }
priv fn u16s_at(b: [u8], at: u64, n: u64) -> Vec<u16> {
    let v: Vec<u16> = Vec.with_capacity(n)
    for i in 0..n { v.push(u16_at(b, at + i * 2)) }
    v
}
priv fn u32s_at(b: [u8], at: u64, n: u64) -> Vec<u32> {
    let v: Vec<u32> = Vec.with_capacity(n)
    for i in 0..n { v.push(u32_at(b, at + i * 4)) }
    v
}
priv fn u64s_at(b: [u8], at: u64, n: u64) -> Vec<u64> {
    let v: Vec<u64> = Vec.with_capacity(n)
    for i in 0..n { v.push(u64_at(b, at + i * 8)) }
    v
}
/// The text up to the first zero byte.
priv fn text_at(b: [u8], at: u64, n: u64) -> str {
    let end = at
    while end < at + n && b[end] != 0 { end += 1 }
    std.text.from_utf8_lossy(b[at..end])
}
/// Valve's name for a Steam account, when that is who it is.
pub fn SteamNetworkingIdentity.steam_id(i: SteamNetworkingIdentity) -> Option<u64> { if i.type_ == 16 && i.size == 8 { .Some(u64_at(i.unknown_raw_string, 0)) } else { .None } }
`
const constText = [...usedEnums].sort().map(e => `// ${e}\n${enums.get(e).values.map((v: any) => `pub const ${v.name}: i32 = ${v.value}`).join('\n')}\n`)
// Plain constants. Only numbers, | * + - ~ << and names already seen are worked out; anything else stays out.
const known = new Map<string, bigint>()
const plain: string[] = []
for (const c of api.consts) {
  // These belong to a header that Valve does not hand out: relays in somebody's own data centre.
  if (/SteamDatagram/.test(c.constname)) { skipped.push({ name: c.constname, why: 'in none of the headers' }); continue }
  const type = scalar(c.consttype)
  const sum = c.constval.replace(/\( *\w+ *\)/g, '').replace(/'(.)'/g, (_: string, ch: string) => String(ch.charCodeAt(0)))
    .replace(/\b(0x[0-9a-fA-F]+|\d+)[uUlL]*\b/g, '$1n').replace(/\b[kA-Z]\w+\b/g, (w: string) => known.has(w) ? `(${known.get(w)}n)` : w)
  if (!type || type[0] === 'f' || !/^[\dxa-fA-Fn\s()|*+~<-]+$/.test(sum)) { skipped.push({ name: c.constname, why: `the constant ${c.constval}` }); continue }
  const bits = Number(type.slice(1)), v = type[0] === 'i' ? BigInt.asIntN(bits, eval(sum)) : BigInt.asUintN(bits, eval(sum))
  known.set(c.constname, v)
  plain.push(`pub const ${c.constname}: ${type} = ${v}`)
}
constText.push(`// Plain constants\n${plain.join('\n')}\n`)
const handleText = [...handles].sort().map(h => `@derive(Copy) @repr(transparent)\npub struct ${h} { priv raw: u64 }`)

const files: Record<string, string> = {
  'functions.blood': `/// Written by tools/steam/gen.ts from Valve's SDK 1.61. Do not edit: a change here is a change in the generator.\nnamespace steam.valve\n\n// Pointers to Valve's interfaces.\n${handleText.join('\n')}\n\n${services.join('\n')}`,
  'structs.blood': `/// Written by tools/steam/gen.ts from Valve's SDK 1.61. Do not edit: a change here is a change in the generator.\nnamespace steam.valve\n\n${READERS}\n${structText.join('\n')}`,
  'consts.blood': `/// Written by tools/steam/gen.ts from Valve's SDK 1.61. Do not edit: a change here is a change in the generator.\nnamespace steam.valve\n\n${constText.join('\n')}`,
}
for (const [f, t] of Object.entries(files)) writeFileSync(join(out, f), t)
writeFileSync(join(here, 'fill.cpp'), `// Written by gen.ts: a value into every field that Blood reads, by Valve's own names. expect.blood is its other half.\n#include "fill.h"\nint main(int, char **argv) {\n  out = fopen(argv[1], "wb");\n  for (int round = 0; round < 2; round++) {\n${fill.join('\n')}\n  }\n  accounts();\n  return fclose(out);\n}\n`)
writeFileSync(join(here, 'expect.blood'), `/// Written by gen.ts: what fill.cpp put into every field.
namespace records

fn all(mut t: Reader, round: bool) {
${expect.join('\n')}
}\n`)
writeFileSync(join(here, 'positions.cpp'), `// Written by gen.ts: where Blood expects every field. The C++ compiler confirms it for each system.\n#include <cstddef>\n#include "steam/steam_api.h"\n#include "steam/isteamgameserver.h"\n#include "steam/steamnetworkingfakeip.h"\n#ifdef VALVE_CALLBACK_PACK_SMALL\n#define AT(large, small) small\n#else\n#define AT(large, small) large\n#endif\n${positions.join('\n')}\n`)
// Our own files declare a few by hand, so the names come out of all of them.
const declared = [...new Bun.Glob('**/*.blood').scanSync(join(out, '..'))].flatMap(f => [...readFileSync(join(out, '..', f), 'utf8').matchAll(/^    fn .* = "(Steam\w+)"/gm)].map(m => m[1]))
writeFileSync(join(here, 'steam_api64.def'), `LIBRARY "steam_api64.dll"\nEXPORTS\n${[...new Set(declared)].sort().join('\n')}\n`)
const lines = Object.fromEntries(Object.entries(files).map(([f, t]) => [f, t.split('\n').length - 1]))
console.log(JSON.stringify({ functions, methods: chosen.reduce((n, i) => n + i.methods.length, 0), structs: layouts.length, structs_that_differ: moved, enums: usedEnums.size, constants: plain.length, skipped, lines, total: Object.values(lines).reduce((a, b) => a + b, 0) }, null, 1))
