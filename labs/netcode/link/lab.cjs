const http = require('http'), dgram = require('dgram'), fs = require('fs'), { spawn } = require('child_process')
const REPO = require('path').resolve(__dirname, '../../..')
const { chromium } = require('playwright')
const HOST = require('os').networkInterfaces()[Object.keys(require('os').networkInterfaces()).find((k) => k !== 'lo')][0].address
const [port, peers, seconds, loss, delay, jitter, burst = 1, mode = 'double', pattern] = process.argv.slice(2)
const SERVER = +port, WEB = +port + 1000
const wire = { up: [0, 0], down: [0, 0], sizes: {} }
let counting = false
function link(target) {
  const down = dgram.createSocket('udp4'), up = dgram.createSocket('udp4')
  let client = null
  const pass = (dir) => { let bad = 0; let last = 0; const queue = []; if (process.env.ORDER) setInterval(() => { while (queue.length && queue[0][0] <= performance.now()) queue.shift()[1]() }, 1)
    return (msg, send) => {
      if (counting) { wire[dir][0]++; wire[dir][1] += msg.length + 28; if (dir === 'down') { const k = Math.round(msg.length / 20) * 20; wire.sizes[k] = (wire.sizes[k] || 0) + 1 } }
      if (counting) { if (bad > 0) { bad--; return } if (Math.random() < +loss / +burst) { bad = burst - 1; return } }
      const wait = +delay + Math.random() * +jitter
      if (process.env.ORDER) { last = Math.max(last, performance.now() + wait); const due = last; queue.push([due, send]); return }
      wait > 0 ? setTimeout(send, wait) : send()
    } }
  const u = pass('up'), d = pass('down')
  down.on('message', (m, r) => { client = r; u(m, () => up.send(m, target.port, target.address)) })
  up.on('message', (m) => client && d(m, () => down.send(m, client.port, client.address)))
  return new Promise((r) => down.bind(0, HOST, () => r(down.address().port)))
}
const web = http.createServer(async (req, res) => {
  if (req.method !== 'POST') return res.end(fs.readFileSync(__dirname + '/page.html'))
  let body = ''; for await (const c of req) body += c
  const answer = await (await fetch(`http://127.0.0.1:${SERVER}/rtc`, { method: 'POST', body })).json()
  const lines = answer.sdp.split('\r\n'); const out = []; let done = false
  for (const l of lines) {
    if (!l.startsWith('a=candidate')) { out.push(l); continue }
    const f = l.split(' ')
    if (done || f[7] !== 'host' || f[1] !== '1') continue
    done = true
    const p = await link({ address: f[4], port: +f[5] }); f[4] = HOST; f[5] = p; out.push(f.join(' '))
  }
  res.end(JSON.stringify({ type: 'answer', sdp: out.join('\r\n') }))
}).listen(WEB)
const cpu = (pid) => { const f = fs.readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1].split(' '); return (+f[11] + +f[12]) * 10 }
;(async () => {
  const server = spawn(process.env.BIN || REPO + '/target/release/raster-arena-server', [], { cwd: REPO, env: { ...process.env, PORT: port, MAX_CONNECTIONS_PER_IP: '1000', RUST_LOG: process.env.LOG || 'warn' }, stdio: ['ignore', fs.openSync(`/tmp/server-${port}.log`, 'w'), 'inherit'] })
  await new Promise((r) => setTimeout(r, 500))
  const rec = fs.readFileSync(process.env.REC); const inputs = []
  for (let i = 0; i < +peers; i++) { const a = []; for (let t = 0; t < 1500; t++) { const o = 40 + (t * 8 + i) * 15; a.push([rec[o], rec.readFloatLE(o + 1)]) } inputs.push(a) }
  const browser = await chromium.launch(); const page = await browser.newPage()
  page.on('pageerror', (e) => console.log('ERR', e.message))
  await page.goto(`http://127.0.0.1:${WEB}/`)
  let c0; setTimeout(() => {}, 0)
  const run = page.evaluate((a) => window.run(a), { peers: +peers, seconds: +seconds + 3, inputs, room: 'lab', mode })
  while (true) { const h = await (await fetch(`http://127.0.0.1:${SERVER}/health`)).json(); if (h.players >= +peers) break; await new Promise((r) => setTimeout(r, 200)) }
  await new Promise((r) => setTimeout(r, 1500))
  counting = true; c0 = cpu(server.pid); const t0 = Date.now()
  await new Promise((r) => setTimeout(r, +seconds * 1000))
  counting = false; const el = (Date.now() - t0) / 1000; const used = cpu(server.pid) - c0; const t1 = Date.now()
  const got = await run; const logs = got.map((g) => g.log); const closed = got.map((g) => g.closed).filter(Boolean)
  const snaps = logs.flatMap((l) => { if (!l.some((e) => e[0] === 0x85 && e[1] > t0 + 1000)) return []; const s = l.filter((e) => e[0] === 0x85 && e[1] > t0 + 1000 && e[1] < t1); const base = Math.min(...s.map((e) => e[1] - e[3])); const ticks = new Set(s.map((e) => e[2])); const span = (Math.max(...ticks) - Math.min(...ticks)) / 2 + 1; const late = s.map((e) => e[1] - e[3] - base).sort((a, b) => a - b); const at = s.map((e) => e[1]).sort((a, b) => a - b); const gaps = at.slice(1).map((v, i) => v - at[i]).sort((a, b) => a - b); return [{ got: ticks.size / span, late, gaps, size: s.reduce((a, e) => a + e[4], 0) / s.length }] })
  const q = (key, p) => { const a = snaps.flatMap((s) => s[key]).sort((x, y) => x - y); return +a[Math.floor(a.length * p)].toFixed(0) }
  if (!snaps.length) { console.log(JSON.stringify({ loss, delay, jitter, burst, closed })); process.exit() }
  console.log(JSON.stringify({ bin: (process.env.BIN || 'old').split('/').pop(), order: !!process.env.ORDER, closed, peers: +peers, loss, delay, jitter, burst, mode, cpuPct: +(used / el / 10).toFixed(1), up: { pps: +(wire.up[0] / el / peers).toFixed(1), kBps: +(wire.up[1] / el / peers / 1000).toFixed(2), avg: Math.round(wire.up[1] / wire.up[0]) }, down: { pps: +(wire.down[0] / el / peers).toFixed(1), kBps: +(wire.down[1] / el / peers / 1000).toFixed(2), avg: Math.round(wire.down[1] / wire.down[0]) }, arrived: +(100 * snaps.reduce((a, s) => a + s.got, 0) / snaps.length).toFixed(1), snapSize: Math.round(snaps[0].size), lateMs: { p50: q('late', 0.5), p95: q('late', 0.95), p99: q('late', 0.99) }, gapMs: { p95: q('gaps', 0.95), p99: q('gaps', 0.99), max: q('gaps', 0.99999) } }))
  await browser.close(); server.kill(); process.exit(0)
})().catch((e) => { console.log('FAIL', e.message); process.exit(1) })
