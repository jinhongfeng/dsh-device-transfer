/**
 * dsh-device-transfer — direct file and message transfer between two DSH instances.
 *
 * Two instances connect through a reachable address (LAN, subnets, VPN, port
 * forwarding). One side initiates; the initiator can always reach the listener,
 * so every payload travels over that single reachable direction:
 *
 *  - the initiator POSTs events to the listener and pushes files to it;
 *  - the listener queues events in its outbox and answers the initiator's
 *    long-poll; when the listener sends a file, the initiator pulls its chunks.
 *
 * Every event carries its own random envelope id; business ids (transferId,
 * messageId) travel in the payload. Deduplication therefore never collapses a
 * later pause/resume/done event into the id of the transfer it belongs to.
 *
 * Files are read directly from their original path when the system file picker
 * supplied it; browser drag-and-drop still streams into the managed outgoing
 * folder. Both directions verify SHA-256 before a received file is reported as
 * complete, and a resumed push always trusts the receiver's saved length.
 *
 * The local Web page talks to this Host half through routes mounted under
 * `/_dsh/dsh-device-transfer/` on the DSH Web server (loopback only).
 */
import http from 'node:http'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import crypto from 'node:crypto'
import { spawn } from 'node:child_process'
import { pipeline } from 'node:stream/promises'
import { Transform } from 'node:stream'

export const name = 'dsh-device-transfer'

const VERSION = 2
const ROUTE_PREFIX = '/_dsh/dsh-device-transfer'
const CHUNK_SIZE = 2 * 1024 * 1024
const POLL_WAIT_MS = 25_000
const JSON_LIMIT = 1 * 1024 * 1024
const MAX_MESSAGES = 400
const MAX_TRANSFERS = 1200
const MAX_PEERS = 40
const MAX_OUTBOX = 500
const MAX_SEEN = 4000
const DEFAULT_PORT = 47822
const DEFAULT_CONCURRENCY = 2
const STALE_MS = 45_000
const RECONNECT_GRACE_MS = 15_000
const MAX_TEXT = 20_000
const HASH_TIMEOUT_MS = 5 * 60 * 1000

const ACTIVE_STATES = new Set(['sending', 'receiving', 'verifying'])
const TERMINAL_STATES = new Set(['done', 'saved', 'declined', 'cancelled'])
const RETRYABLE_STATES = new Set(['failed', 'paused'])

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function randomId(bytes = 12) {
  return crypto.randomBytes(bytes).toString('base64url')
}

function formatError(error) {
  if (!error) return '未知错误'
  if (error.name === 'TimeoutError' || error.name === 'AbortError') return '连接超时'
  const code = error.cause?.code || error.code
  if (code === 'ECONNREFUSED') return '对方地址没有监听（连接被拒绝）'
  if (code === 'EHOSTUNREACH' || code === 'ENETUNREACH') return '网络不可达'
  if (code === 'ECONNRESET') return '连接被重置'
  if (code === 'ENOTFOUND') return '找不到这个地址'
  if (code === 'EACCES' || code === 'EPERM') return '没有权限访问这个位置'
  if (code === 'ENOSPC') return '磁盘空间不足'
  const message = String(error.message || error)
  return message.length > 300 ? message.slice(0, 300) : message
}

function jsonReply(res, status, value) {
  const body = JSON.stringify(value)
  try {
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'content-length': String(Buffer.byteLength(body)),
    })
    res.end(body)
  } catch {
    try {
      res.destroy()
    } catch {}
  }
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > limit) {
        reject(new Error('请求体过大'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
    req.on('aborted', () => reject(new Error('请求被中断')))
  })
}

async function readJson(req) {
  const buffer = await readBody(req, JSON_LIMIT)
  if (!buffer.length) return {}
  return JSON.parse(buffer.toString('utf8'))
}

function sanitizeName(input) {
  const raw = String(input || 'file')
  const base = path.basename(raw.replace(/\\/g, '/'))
  const cleaned = base.replace(/[\u0000-\u001f<>:"/\\|?*]/g, '_').trim()
  return (cleaned || 'file').slice(0, 180)
}

function parseCode(code) {
  const raw = String(code || '').trim()
  if (!raw) return null
  const hashAt = raw.indexOf('#')
  if (hashAt < 0) return null
  const token = raw.slice(hashAt + 1).trim()
  const rest = raw
    .slice(0, hashAt)
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '')
  const match = /^(\[[^\]]+\]|[^:\s/]+):(\d{1,5})$/.exec(rest)
  if (!match || !token) return null
  const port = Number(match[2])
  if (!(port > 0 && port < 65_536)) return null
  const host = match[1].replace(/^\[|\]$/g, '')
  const bracketed = host.includes(':') ? `[${host}]` : host
  return { host, port, token, baseUrl: `http://${bracketed}:${port}` }
}

function sanitizeExternal(value) {
  const raw = String(value || '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^\/+/, '')
    .replace(/\/+$/, '')
  if (!raw || /[\s#/\\]/.test(raw)) return ''
  return raw.slice(0, 120)
}

function parseExternal(value) {
  const raw = sanitizeExternal(value)
  if (!raw) return { host: '', port: 0 }
  const match = /^(\[[^\]]+\]|[^:]+)(?::(\d{1,5}))?$/.exec(raw)
  if (!match) return { host: raw, port: 0 }
  const port = Number(match[2])
  return { host: match[1].replace(/^\[|\]$/g, ''), port: port > 0 && port < 65_536 ? port : 0 }
}

function composeCode(host, port, token) {
  const bracketed = host.includes(':') && !host.startsWith('[') ? `[${host}]` : host
  return `${bracketed}:${port}#${token}`
}

function clampNumber(value, fallback, min, max) {
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.min(max, Math.max(min, Math.floor(number)))
}

async function pathExists(target) {
  try {
    await fsp.access(target)
    return true
  } catch {
    return false
  }
}

async function fileSize(target) {
  try {
    const stat = await fsp.stat(target)
    return stat.size
  } catch {
    return 0
  }
}

async function uniqueTarget(folder, name) {
  const extension = path.extname(name)
  const stem = extension ? name.slice(0, name.length - extension.length) : name
  let candidate = path.join(folder, name)
  for (let index = 1; (await pathExists(candidate)) && index < 1000; index += 1) {
    candidate = path.join(folder, `${stem} (${index})${extension}`)
  }
  return candidate
}

async function moveFile(source, target) {
  try {
    await fsp.rename(source, target)
  } catch (error) {
    if (error?.code !== 'EXDEV') throw error
    await fsp.copyFile(source, target)
    await fsp.unlink(source)
  }
}

async function removeQuietly(target) {
  try {
    await fsp.unlink(target)
  } catch {}
}

async function hashFile(target) {
  const hash = crypto.createHash('sha256')
  for await (const chunk of fs.createReadStream(target)) hash.update(chunk)
  return hash.digest('hex')
}

function isLoopbackAddress(address) {
  if (typeof address !== 'string') return false
  const normalized = address.toLowerCase().split('%', 1)[0]
  if (normalized === '::1') return true
  const mapped = normalized.startsWith('::ffff:') ? normalized.slice('::ffff:'.length) : normalized
  const parts = mapped.split('.')
  return parts.length === 4 && parts[0] === '127' && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255)
}

function requestAuthority(req) {
  const host = req.headers.host
  if (typeof host !== 'string') return undefined
  try {
    const parsed = new URL(`http://${host}`)
    if (parsed.pathname !== '/' || parsed.search !== '' || parsed.hash !== '') return undefined
    return parsed
  } catch {
    return undefined
  }
}

function isLoopbackHostname(hostname) {
  if (hostname === 'localhost' || hostname === '[::1]' || hostname === '::1') return true
  return isLoopbackAddress(hostname)
}

/**
 * The page routes are loopback-only and same-origin only: a foreign Web page
 * cannot drive them through the local port, and a mutation needs an Origin.
 */
function isTrustedLocalRequest(req, requireOrigin) {
  if (!isLoopbackAddress(req.socket?.remoteAddress)) return false
  const authority = requestAuthority(req)
  if (!authority || !isLoopbackHostname(authority.hostname)) return false
  if (req.headers['sec-fetch-site'] === 'cross-site') return false
  const origin = req.headers.origin
  if (origin === undefined) return !requireOrigin
  if (typeof origin !== 'string') return false
  try {
    const parsed = new URL(origin)
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.host === authority.host
  } catch {
    return false
  }
}

function pickFilesWithSystem() {
  return new Promise((resolve, reject) => {
    const platform = process.platform
    let command = ''
    let args = []
    if (platform === 'win32') {
      command = 'powershell.exe'
      const script = [
        '$ErrorActionPreference = "Stop"',
        'Add-Type -AssemblyName System.Windows.Forms | Out-Null',
        '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8',
        '$dialog = New-Object System.Windows.Forms.OpenFileDialog',
        '$dialog.Multiselect = $true',
        '$dialog.Title = "选择要发送的文件 / Select files"',
        '$dialog.CheckFileExists = $true',
        '$dialog.RestoreDirectory = $true',
        'if ($dialog.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { foreach ($name in $dialog.FileNames) { Write-Output $name } }',
      ].join('; ')
      args = ['-NoProfile', '-NonInteractive', '-STA', '-WindowStyle', 'Hidden', '-Command', script]
    } else if (platform === 'darwin') {
      command = 'osascript'
      args = ['-e', 'set theFiles to choose file with prompt "选择要发送的文件 / Select files" with multiple selections allowed', '-e', 'set out to ""', '-e', 'repeat with f in theFiles', '-e', 'set out to out & POSIX path of f & linefeed', '-e', 'end repeat', '-e', 'return out']
    } else {
      command = 'zenity'
      args = ['--file-selection', '--multiple', '--separator=\n', '--title=选择要发送的文件 / Select files']
    }

    let stdout = ''
    let stderr = ''
    let settled = false
    let child
    try {
      child = spawn(command, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
    } catch (error) {
      reject(new Error('无法打开系统文件选择器'))
      return
    }
    const finish = (fn, value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      fn(value)
    }
    const timer = setTimeout(() => {
      try {
        child.kill()
      } catch {}
      finish(reject, new Error('选择文件超时'))
    }, 10 * 60 * 1000)
    if (child.stdout) child.stdout.setEncoding('utf8').on('data', (chunk) => (stdout += chunk))
    if (child.stderr) child.stderr.setEncoding('utf8').on('data', (chunk) => (stderr += chunk))
    child.on('error', () => finish(reject, new Error('无法打开系统文件选择器')))
    child.on('close', (code) => {
      if (code !== 0 && !stdout.trim()) {
        finish(reject, new Error(stderr.trim() ? formatError(new Error(stderr.trim())) : '系统文件选择器已关闭'))
        return
      }
      const files = stdout
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((file) => path.resolve(file))
      finish(resolve, files)
    })
  })
}

export class LanBridge {
  constructor(options = {}) {
    const opts = options && typeof options === 'object' ? options : {}
    this.dataDir = opts.dataDir ? path.resolve(String(opts.dataDir)) : path.join(os.homedir(), '.dsh-lan-bridge')
    this.outDir = path.join(this.dataDir, 'outgoing')
    this.inDir = path.join(this.dataDir, 'incoming')
    this.statePath = path.join(this.dataDir, 'state.json')

    this.config = {
      port: clampNumber(opts.port, DEFAULT_PORT, 0, 65_535),
      displayName: typeof opts.displayName === 'string' ? opts.displayName.trim() : '',
      autoReconnect: opts.autoReconnect !== false,
      maxFileSize: clampNumber(opts.maxFileSize, 8 * 1024 * 1024 * 1024, 1024, 64 * 1024 * 1024 * 1024),
    }
    this.settings = {
      port: this.config.port,
      concurrency: DEFAULT_CONCURRENCY,
      autoReconnect: this.config.autoReconnect,
      externalAddress: '',
      interfaceIp: '',
    }

    this.identity = null
    this.link = null
    this.peers = new Map()
    this.activePeerId = ''
    this.outbox = []
    this.seq = 0
    this.peerSeq = 0
    this.transfers = new Map()
    this.seenEvents = new Set()
    this.pollWaiters = new Set()
    this.server = null
    this.sockets = new Set()
    this.boundPort = 0
    this.startError = null
    this.lastCode = ''
    this.autoConnect = false
    this.stopped = false
    this.flushing = false
    this.pollAbort = null
    this.pollEpoch = 0
    this.saveTimer = null
    this.saveChain = Promise.resolve()
    this.startedAt = Date.now()
    this.retryTimer = null
    this.runningLoops = new Set()
  }

  // ---------------------------------------------------------------- lifecycle

  async start() {
    await this.loadState()
    try {
      await this.startPeerServer(this.settings.port)
    } catch (error) {
      this.startError = formatError(error)
    }
    if (this.settings.autoReconnect && this.autoConnect && this.activePeerId) {
      const peer = this.peers.get(this.activePeerId)
      if (peer && peer.code) this.connect(peer.code).catch(() => {})
    }
    return this
  }

  async stop() {
    this.stopped = true
    if (this.saveTimer) {
      clearTimeout(this.saveTimer)
      this.saveTimer = null
    }
    if (this.retryTimer) {
      clearTimeout(this.retryTimer)
      this.retryTimer = null
    }
    for (const record of this.transfers.values()) {
      if (record.verifyTimer) {
        clearTimeout(record.verifyTimer)
        record.verifyTimer = null
      }
    }
    this.stopPoll()
    for (const waiter of [...this.pollWaiters]) waiter.cancel()
    if (this.server) {
      const server = this.server
      this.server = null
      for (const socket of [...this.sockets]) {
        try {
          socket.destroy()
        } catch {}
      }
      this.sockets.clear()
      await new Promise((resolve) => server.close(() => resolve()))
    }
    await this.saveNow()
  }

  startPeerServer(port) {
    return new Promise((resolve, reject) => {
      const server = http.createServer((req, res) => {
        this.handlePeerRequest(req, res).catch((error) => {
          jsonReply(res, 500, { ok: false, error: formatError(error) })
        })
      })
      server.on('clientError', (_error, socket) => {
        try {
          socket.destroy()
        } catch {}
      })
      server.on('connection', (socket) => {
        this.sockets.add(socket)
        socket.on('close', () => this.sockets.delete(socket))
      })
      server.once('error', reject)
      server.listen(port, '0.0.0.0', () => {
        server.off('error', reject)
        this.server = server
        this.boundPort = server.address().port
        this.startError = null
        resolve()
      })
    })
  }

  // ------------------------------------------------------------- persistence

  async loadState() {
    await fsp.mkdir(this.dataDir, { recursive: true })
    await fsp.mkdir(this.outDir, { recursive: true })
    await fsp.mkdir(this.inDir, { recursive: true })

    let saved = null
    try {
      saved = JSON.parse(await fsp.readFile(this.statePath, 'utf8'))
    } catch {}

    const savedIdentity = saved?.identity
    const name = savedIdentity?.name || this.config.displayName || os.hostname()
    if (
      savedIdentity &&
      typeof savedIdentity.id === 'string' &&
      savedIdentity.id.length >= 6 &&
      typeof savedIdentity.token === 'string' &&
      savedIdentity.token.length >= 8
    ) {
      this.identity = { id: savedIdentity.id, token: savedIdentity.token, name }
    } else {
      this.identity = { id: randomId(12), token: randomId(9), name }
    }

    const savedSettings = saved?.settings
    if (savedSettings && typeof savedSettings === 'object') {
      this.settings = {
        port: clampNumber(savedSettings.port, this.config.port, 0, 65_535),
        concurrency: clampNumber(savedSettings.concurrency, DEFAULT_CONCURRENCY, 1, 8),
        autoReconnect: typeof savedSettings.autoReconnect === 'boolean' ? savedSettings.autoReconnect : this.config.autoReconnect,
        externalAddress: sanitizeExternal(savedSettings.externalAddress),
        interfaceIp: typeof savedSettings.interfaceIp === 'string' ? savedSettings.interfaceIp : '',
      }
    }
    this.lastCode = typeof saved?.lastCode === 'string' ? saved.lastCode : ''
    this.autoConnect = typeof saved?.autoConnect === 'boolean' ? saved.autoConnect : Boolean(this.lastCode)
    this.seq = Math.max(0, Number(saved?.seq) || 0)
    this.activePeerId = typeof saved?.activePeerId === 'string' ? saved.activePeerId : ''

    const addPeer = (raw) => {
      if (!raw || typeof raw.id !== 'string' || !raw.id) return null
      const peer = {
        id: raw.id,
        name: typeof raw.name === 'string' ? raw.name : '',
        endpoint: typeof raw.endpoint === 'string' ? raw.endpoint : '',
        code: typeof raw.code === 'string' ? raw.code : '',
        lastConnectedAt: Number(raw.lastConnectedAt) || 0,
        lastSeenAt: Number(raw.lastSeenAt) || 0,
        renamed: raw.renamed === true,
        messages: Array.isArray(raw.messages)
          ? raw.messages
              .filter((item) => item && typeof item.text === 'string')
              .map((item) => ({
                id: typeof item.id === 'string' ? item.id : randomId(),
                from: item.from === 'peer' ? 'peer' : 'me',
                text: item.text.slice(0, MAX_TEXT),
                at: Number(item.at) || Date.now(),
                deliveredAt: Number(item.deliveredAt) || 0,
                read: item.read === true,
              }))
              .slice(-MAX_MESSAGES)
          : [],
      }
      this.peers.set(peer.id, peer)
      return peer
    }

    if (Array.isArray(saved?.peers)) {
      for (const raw of saved.peers) addPeer(raw)
    }

    let legacyPeer = null
    const hasLegacyData =
      (Array.isArray(saved?.messages) && saved.messages.length > 0) ||
      (Array.isArray(saved?.transfers) && saved.transfers.length > 0) ||
      (typeof saved?.lastCode === 'string' && saved.lastCode.length > 0)
    if (!this.peers.size && hasLegacyData) {
      legacyPeer = addPeer({
        id: 'legacy',
        name: '对方设备',
        code: typeof saved?.lastCode === 'string' ? saved.lastCode : '',
        lastConnectedAt: Date.now(),
        messages: saved?.messages,
      })
    }

    const rawTransfers = Array.isArray(saved?.transfers) ? saved.transfers : []
    for (const raw of rawTransfers) {
      if (!raw || typeof raw.id !== 'string') continue
      let peerId = typeof raw.peerId === 'string' ? raw.peerId : ''
      if (!peerId && legacyPeer) peerId = 'legacy'
      if (!peerId) continue
      if (!this.peers.has(peerId)) {
        if (peerId === 'legacy' && legacyPeer) {
          // already registered
        } else {
          addPeer({ id: peerId, name: '对方设备' })
        }
      }
      const record = {
        id: raw.id,
        peerId,
        dir: raw.dir === 'out' ? 'out' : 'in',
        name: sanitizeName(raw.name),
        size: Math.max(0, Number(raw.size) || 0),
        transferred: Math.max(0, Math.min(Number(raw.size) || 0, Number(raw.transferred) || 0)),
        state: typeof raw.state === 'string' ? raw.state : 'failed',
        error: typeof raw.error === 'string' ? raw.error : null,
        sha256: typeof raw.sha256 === 'string' ? raw.sha256 : '',
        verified: raw.verified === true,
        sourcePath: typeof raw.sourcePath === 'string' ? raw.sourcePath : '',
        staged: raw.staged === true,
        folder: typeof raw.folder === 'string' ? raw.folder : '',
        savedPath: typeof raw.savedPath === 'string' ? raw.savedPath : '',
        pauseReason: typeof raw.pauseReason === 'string' ? raw.pauseReason : '',
        donePending: raw.donePending === true,
        createdAt: Number(raw.createdAt) || Date.now(),
        updatedAt: Number(raw.updatedAt) || Date.now(),
        completedAt: Number(raw.completedAt) || 0,
      }
      if (record.dir === 'out' && !record.sourcePath && !record.staged) {
        record.sourcePath = path.join(this.outDir, record.id)
        record.staged = true
      }
      if (record.size <= 0) continue
      this.transfers.set(record.id, record)
    }

    if (!this.peers.has(this.activePeerId)) {
      const first = this.peers.values().next().value
      this.activePeerId = first ? first.id : ''
    }

    const legacy = this.peers.get('legacy')
    if (
      legacy &&
      !legacy.messages.length &&
      !legacy.code &&
      ![...this.transfers.values()].some((record) => record.peerId === 'legacy')
    ) {
      this.peers.delete('legacy')
      if (this.activePeerId === 'legacy') this.activePeerId = ''
    }

    for (const record of this.transfers.values()) {
      record.speedBps = 0
      record.sampleAt = 0
      record.sampleBytes = 0
      record.queued = false
      record.pulling = false
      record.pushing = false
      record.finalizing = false
      if (record.dir === 'out') {
        const source = this.filePath(record)
        const exists = await pathExists(source)
        if (TERMINAL_STATES.has(record.state)) {
          await this.cleanupOutgoing(record)
          continue
        }
        if (!exists) {
          record.state = 'failed'
          record.error = '源文件已不存在'
          await this.cleanupOutgoing(record)
          continue
        }
        if (record.state === 'sending' || record.state === 'receiving' || record.state === 'queued') {
          record.state = 'paused'
          record.pauseReason = 'link'
        }
        if (record.state === 'verifying') {
          // A finished push only awaits the peer's done event.
          record.state = 'paused'
          record.pauseReason = 'link'
        }
        if (!record.sha256 && record.state !== 'cancelled' && record.state !== 'declined') {
          this.hashOutgoing(record).catch(() => {})
        }
      } else if (record.dir === 'in') {
        if (TERMINAL_STATES.has(record.state)) {
          await removeQuietly(this.partPath(record))
          continue
        }
        if (record.state === 'receiving' || record.state === 'sending' || record.state === 'queued') {
          record.state = 'paused'
          record.pauseReason = 'link'
        }
        const partSize = await fileSize(this.partPath(record))
        record.transferred = Math.max(record.transferred, partSize)
        if (record.state === 'verifying') {
          if (record.sha256 && partSize >= record.size) this.finalizeIncoming(record).catch(() => {})
          else {
            record.state = 'paused'
            record.pauseReason = 'link'
          }
        }
      }
    }

    this.pruneTransfers()
    await this.saveNow()
  }

  saveSoon() {
    if (this.stopped) return
    if (this.saveTimer) return
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null
      this.saveNow().catch(() => {})
    }, 250)
  }

  saveNow() {
    this.saveChain = this.saveChain
      .then(async () => {
        const payload = {
          version: VERSION,
          identity: this.identity,
          settings: this.settings,
          activePeerId: this.activePeerId,
          lastCode: this.lastCode,
          autoConnect: this.autoConnect,
          seq: this.seq,
          peers: [...this.peers.values()].slice(-MAX_PEERS).map((peer) => ({
            id: peer.id,
            name: peer.name,
            endpoint: peer.endpoint,
            code: peer.code,
            lastConnectedAt: peer.lastConnectedAt,
            lastSeenAt: peer.lastSeenAt,
            renamed: peer.renamed,
            messages: peer.messages.slice(-MAX_MESSAGES),
          })),
          transfers: [...this.transfers.values()].slice(-MAX_TRANSFERS).map((record) => ({
            id: record.id,
            peerId: record.peerId,
            dir: record.dir,
            name: record.name,
            size: record.size,
            transferred: record.transferred,
            state: record.state,
            error: record.error,
            sha256: record.sha256,
            verified: record.verified,
            sourcePath: record.sourcePath,
            staged: record.staged,
            folder: record.folder,
            savedPath: record.savedPath,
            pauseReason: record.pauseReason,
            donePending: record.donePending === true,
            createdAt: record.createdAt,
            updatedAt: record.updatedAt,
            completedAt: record.completedAt,
          })),
        }
        const temporary = `${this.statePath}.tmp`
        await fsp.writeFile(temporary, JSON.stringify(payload), 'utf8')
        await fsp.rename(temporary, this.statePath)
      })
      .catch(() => {})
    return this.saveChain
  }

  pruneTransfers() {
    for (const peer of this.peers.values()) {
      if (peer.messages.length > MAX_MESSAGES) peer.messages.splice(0, peer.messages.length - MAX_MESSAGES)
    }
    if (this.transfers.size <= MAX_TRANSFERS) return
    const ordered = [...this.transfers.values()].sort((a, b) => (a.updatedAt || 0) - (b.updatedAt || 0))
    const excess = this.transfers.size - MAX_TRANSFERS
    for (let index = 0; index < excess; index += 1) {
      const record = ordered[index]
      if (!record) continue
      if (!TERMINAL_STATES.has(record.state) && record.state !== 'failed') continue
      if (record.dir === 'out') this.cleanupOutgoing(record).catch(() => {})
      else this.cleanupIncoming(record).catch(() => {})
      this.transfers.delete(record.id)
    }
  }

  prunePeers() {
    if (this.peers.size <= MAX_PEERS) return
    const ordered = [...this.peers.values()].sort((a, b) => (a.lastConnectedAt || 0) - (b.lastConnectedAt || 0))
    for (const peer of ordered) {
      if (this.peers.size <= MAX_PEERS) break
      if (peer.id === this.activePeerId || peer.id === this.link?.peerId) continue
      this.peers.delete(peer.id)
    }
  }

  // ------------------------------------------------------------- peer records

  displayName(peer) {
    if (!peer) return this.identity?.name || os.hostname()
    return peer.name || '对方设备'
  }

  ensurePeer(peerId, name) {
    const id = typeof peerId === 'string' ? peerId : ''
    if (!id) return null
    let peer = this.peers.get(id)
    if (!peer) {
      peer = {
        id,
        name: String(name || ''),
        endpoint: '',
        code: '',
        lastConnectedAt: 0,
        lastSeenAt: 0,
        renamed: false,
        messages: [],
      }
      this.peers.set(id, peer)
      this.prunePeers()
    }
    if (name && !peer.renamed) peer.name = String(name).slice(0, 64)
    if (this.activePeerId === 'legacy') this.adoptLegacy(id)
    return peer
  }

  adoptLegacy(peerId) {
    if (peerId === 'legacy') return
    const legacy = this.peers.get('legacy')
    if (!legacy) return
    const peer = this.peers.get(peerId)
    if (!peer) return
    for (const message of legacy.messages) {
      if (!peer.messages.some((item) => item.id === message.id)) peer.messages.push(message)
    }
    peer.messages = peer.messages.slice(-MAX_MESSAGES)
    for (const record of this.transfers.values()) {
      if (record.peerId === 'legacy') record.peerId = peerId
    }
    if (!peer.code && legacy.code) peer.code = legacy.code
    peer.lastConnectedAt = Math.max(peer.lastConnectedAt || 0, legacy.lastConnectedAt || 0)
    this.peers.delete('legacy')
    this.activePeerId = peerId
  }

  currentPeerId() {
    return this.link?.peerId || this.activePeerId || ''
  }

  currentPeer() {
    const id = this.currentPeerId()
    return id ? this.peers.get(id) || null : null
  }

  transferForEvent(event, peerId) {
    const id = typeof event?.transferId === 'string' ? event.transferId : ''
    if (!id) return null
    const record = this.transfers.get(id)
    if (!record) return null
    if (peerId && record.peerId !== peerId) return null
    return record
  }

  // ---------------------------------------------------------------- addresses

  localAddresses() {
    const list = []
    const interfaces = os.networkInterfaces()
    for (const [label, entries] of Object.entries(interfaces)) {
      for (const entry of entries || []) {
        if (entry.family !== 'IPv4' || entry.internal) continue
        list.push({ label, ip: entry.address })
      }
    }
    const rank = (entry) => {
      if (entry.ip.startsWith('192.168.')) return 0
      if (entry.ip.startsWith('10.')) return 1
      if (/^172\.(1[6-9]|2\d|3[01])\./.test(entry.ip)) return 2
      if (entry.ip.startsWith('169.254.')) return 9
      return 3
    }
    list.sort((a, b) => rank(a) - rank(b) || a.ip.localeCompare(b.ip))
    return list
  }

  selectedAddress() {
    const list = this.localAddresses()
    if (!list.length) return null
    return list.find((entry) => entry.ip === this.settings.interfaceIp) || list[0]
  }

  selfCode() {
    const port = this.boundPort || this.settings.port
    const external = parseExternal(this.settings.externalAddress)
    if (external.host) return composeCode(external.host, external.port || port, this.identity.token)
    const primary = this.selectedAddress()
    return composeCode(primary ? primary.ip : os.hostname(), port, this.identity.token)
  }

  platformLabel() {
    if (process.platform === 'win32') return 'Windows'
    if (process.platform === 'darwin') return 'macOS'
    if (process.platform === 'linux') return 'Linux'
    return process.platform
  }

  snapshot() {
    const port = this.boundPort || this.settings.port
    const token = this.identity.token
    const interfaces = this.localAddresses().map((entry) => ({
      label: entry.label,
      ip: entry.ip,
      code: composeCode(entry.ip, port, token),
    }))
    const selected = this.selectedAddress()
    const external = parseExternal(this.settings.externalAddress)
    const fullCode = external.host
      ? composeCode(external.host, external.port || port, token)
      : composeCode(selected ? selected.ip : os.hostname(), port, token)
    const link = this.linkSnapshot()
    const linkedPeerId = link?.peerId || ''
    const active = this.peers.get(this.activePeerId) || null

    const unreadOf = (peer) => peer.messages.filter((message) => message.from === 'peer' && !message.read).length
    const pendingOf = (peer) =>
      [...this.transfers.values()].filter((record) => record.peerId === peer.id && record.dir === 'in' && record.state === 'offered').length

    const peers = [...this.peers.values()]
      .sort((a, b) => (b.lastConnectedAt || 0) - (a.lastConnectedAt || 0))
      .slice(0, 30)
      .map((peer) => ({
        id: peer.id,
        name: this.displayName(peer),
        endpoint: this.endpointText(peer),
        lastConnectedAt: peer.lastConnectedAt || 0,
        lastSeenAt: peer.lastSeenAt || 0,
        connected: peer.id === linkedPeerId && link?.status === 'connected',
        reconnectable: !!peer.code,
        unread: unreadOf(peer),
        pending: pendingOf(peer),
      }))

    const records = active
      ? [...this.transfers.values()]
          .filter((record) => record.peerId === active.id)
          .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
          .slice(0, 200)
          .map((record) => this.serializeTransfer(record))
      : []

    const messages = active
      ? active.messages.slice(-200).map((message) => ({
          id: message.id,
          from: message.from,
          text: message.text,
          at: message.at,
          delivered: !!message.deliveredAt,
          read: message.read === true,
        }))
      : []

    let activeCount = 0
    let offeredCount = 0
    let unreadCount = 0
    for (const peer of this.peers.values()) unreadCount += unreadOf(peer)
    for (const record of this.transfers.values()) {
      if (record.state === 'offered') offeredCount += 1
      else if (ACTIVE_STATES.has(record.state) || record.state === 'waiting' || record.state === 'paused') activeCount += 1
    }

    return {
      ok: true,
      version: VERSION,
      identity: {
        name: this.identity.name,
        deviceName: this.identity.name,
        instanceId: this.identity.id,
        port,
        platform: this.platformLabel(),
        listening: !this.startError,
        startError: this.startError,
        codes: interfaces,
        primaryCode: fullCode,
        selectedIp: selected ? selected.ip : '',
      },
      address: {
        fullCode,
        selectedIp: selected ? selected.ip : '',
        externalAddress: this.settings.externalAddress,
        codes: interfaces,
      },
      settings: {
        name: this.identity.name,
        port: this.settings.port,
        boundPort: port,
        concurrency: this.settings.concurrency,
        autoReconnect: this.settings.autoReconnect,
        externalAddress: this.settings.externalAddress,
        interfaceIp: this.settings.interfaceIp,
        maxFileSize: this.config.maxFileSize,
      },
      link,
      activePeer: active
        ? {
            id: active.id,
            name: this.displayName(active),
            endpoint: this.endpointText(active),
            connected: active.id === linkedPeerId && link?.status === 'connected',
            status: active.id === linkedPeerId ? link?.status || 'disconnected' : 'offline',
            role: active.id === linkedPeerId ? link?.role || '' : '',
            error: active.id === linkedPeerId ? link?.error || '' : '',
            since: active.id === linkedPeerId ? link?.since || 0 : 0,
            lastSeenAt: active.id === linkedPeerId ? link?.lastSeenAt || 0 : active.lastSeenAt || 0,
            unread: unreadOf(active),
            pending: pendingOf(active),
          }
        : null,
      peers,
      messages,
      transfers: records,
      stats: {
        active: activeCount,
        offered: offeredCount,
        unread: unreadCount,
        peers: this.peers.size,
        alert: unreadCount + offeredCount,
      },
      dataDir: this.dataDir,
    }
  }

  endpointOf(code) {
    const parsed = parseCode(code)
    if (!parsed) return ''
    const bracketed = parsed.host.includes(':') ? `[${parsed.host}]` : parsed.host
    return `${bracketed}:${parsed.port}`
  }

  endpointText(peer) {
    if (!peer) return ''
    const raw = peer.endpoint || this.endpointOf(peer.code)
    return String(raw || '')
      .replace(/^https?:\/\//i, '')
      .replace(/\/+$/, '')
  }

  serializeTransfer(record) {
    return {
      id: record.id,
      peerId: record.peerId,
      dir: record.dir,
      name: record.name,
      size: record.size,
      transferred: record.transferred || 0,
      state: record.state,
      error: record.error || '',
      verified: record.verified === true,
      sha256: record.sha256 || '',
      pauseReason: record.pauseReason || '',
      queued: record.queued === true,
      speedBps: Math.max(0, Math.round(record.speedBps || 0)),
      folder: record.folder || '',
      savedPath: record.savedPath || '',
      createdAt: record.createdAt || 0,
      updatedAt: record.updatedAt || 0,
      completedAt: record.completedAt || 0,
    }
  }

  linkSnapshot() {
    const link = this.link
    if (!link) return null
    const stale = link.role === 'inbound' && Date.now() - (link.lastSeenAt || 0) > STALE_MS
    return {
      status: stale ? 'disconnected' : link.status,
      role: link.role,
      peerId: link.peerId || '',
      peerName: link.peerName,
      endpoint: link.endpoint,
      since: link.since,
      lastSeenAt: link.lastSeenAt,
      error: link.error,
    }
  }

  // ---------------------------------------------------------------- connection

  async connect(code) {
    const target = parseCode(code)
    if (!target) throw new Error('地址码无效：应为 192.168.1.5:47822#密钥 的形式')
    if (this.stopped) throw new Error('插件尚未启动')
    if (this.retryTimer) {
      clearTimeout(this.retryTimer)
      this.retryTimer = null
    }

    if (this.link) {
      this.pauseForLink()
      this.stopPoll()
    }
    const link = {
      role: 'outbound',
      status: 'connecting',
      endpoint: target.baseUrl,
      token: target.token,
      peerName: '',
      peerId: '',
      since: 0,
      lastSeenAt: 0,
      error: null,
    }
    this.link = link
    this.outbox = []
    this.peerSeq = 0
    this.lastCode = String(code).trim()

    try {
      const response = await fetch(`${target.baseUrl}/api/handshake`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          token: target.token,
          name: this.identity.name,
          instanceId: this.identity.id,
          endpoint: this.selfCode(),
        }),
        signal: AbortSignal.timeout(8000),
      })
      const data = await response.json().catch(() => null)
      if (response.status === 401) throw new Error('密钥不匹配，请重新复制对方的地址码')
      if (response.status === 400 && data?.error) throw new Error(data.error)
      if (!response.ok || !data?.ok) throw new Error(data?.error || `对方拒绝连接（HTTP ${response.status}）`)
      if (data.instanceId === this.identity.id) throw new Error('不能连接到本机自己')

      link.peerName = String(data.name || '')
      link.peerId = String(data.instanceId || '')
      link.status = 'connected'
      link.since = Date.now()
      link.lastSeenAt = Date.now()
      link.error = null
      this.autoConnect = true

      const peer = this.ensurePeer(link.peerId, link.peerName)
      if (peer) {
        peer.code = String(code).trim()
        peer.endpoint = target.baseUrl
        peer.lastConnectedAt = Date.now()
        peer.lastSeenAt = Date.now()
        if (!peer.renamed && link.peerName) peer.name = link.peerName
        link.peerName = this.displayName(peer)
        this.activePeerId = peer.id
      }
      this.saveSoon()
      this.startPoll()
      this.flushOutbox().catch(() => {})
      this.resumeLinkPaused()
      this.redeliverMessages(link.peerId)
      this.redeliverDone(link.peerId)
      this.reofferWaiting()
      return this.snapshot()
    } catch (error) {
      link.status = 'error'
      link.error = formatError(error)
      this.saveSoon()
      const retryable = !/密钥|不能连接|地址码无效|拒绝/.test(link.error)
      if (retryable && this.settings.autoReconnect && !this.stopped) this.scheduleRetry(this.lastCode)
      throw new Error(link.error)
    }
  }

  scheduleRetry(code) {
    if (this.retryTimer || !code) return
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null
      if (this.stopped) return
      if (this.link && this.link.status === 'connected') return
      this.connect(code).catch(() => {})
    }, 8000)
    if (this.retryTimer.unref) this.retryTimer.unref()
  }

  async disconnect() {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer)
      this.retryTimer = null
    }
    this.pauseForLink()
    this.stopPoll()
    this.link = null
    this.outbox = []
    this.peerSeq = 0
    this.lastCode = ''
    this.autoConnect = false
    this.saveSoon()
    return this.snapshot()
  }

  stopPoll() {
    this.pollEpoch += 1
    if (this.pollAbort) {
      try {
        this.pollAbort.abort()
      } catch {}
    }
    this.pollAbort = null
  }

  startPoll() {
    this.stopPoll()
    const link = this.link
    if (!link || link.role !== 'outbound' || this.stopped) return
    const epoch = this.pollEpoch
    const controller = new AbortController()
    this.pollAbort = controller

    const loop = async () => {
      let backoff = 1200
      while (!this.stopped && this.pollEpoch === epoch && this.link === link) {
        try {
          const signal =
            typeof AbortSignal.any === 'function'
              ? AbortSignal.any([controller.signal, AbortSignal.timeout(POLL_WAIT_MS + 15_000)])
              : controller.signal
          const response = await fetch(`${link.endpoint}/api/poll?since=${this.peerSeq}&wait=${POLL_WAIT_MS}`, {
            headers: {
              'x-lan-token': link.token,
              'x-lan-id': this.identity.id,
              'x-lan-name': encodeURIComponent(this.identity.name),
            },
            signal,
          })
          if (response.status === 401) {
            link.status = 'error'
            link.error = '密钥不匹配，请重新粘贴对方的地址码'
            this.pauseForLink()
            this.saveSoon()
            return
          }
          if (!response.ok) throw new Error(`轮询失败（HTTP ${response.status}）`)
          const data = await response.json().catch(() => null)
          if (!data || !data.ok) throw new Error(data?.error || '对方返回了无效数据')

          if (link.status !== 'connected') {
            this.resumeLinkPaused()
            this.redeliverMessages(link.peerId)
      this.redeliverDone(link.peerId)
          }
          link.status = 'connected'
          link.error = null
          link.lastSeenAt = Date.now()
          if (!link.peerName && data.name) link.peerName = String(data.name)
          if (link.peerId) {
            const peer = this.peers.get(link.peerId)
            if (peer) peer.lastSeenAt = Date.now()
          }

          const events = Array.isArray(data.events) ? data.events : []
          for (const item of events) {
            const event = item?.event
            const seq = Number(item?.seq)
            if (Number.isFinite(seq)) this.peerSeq = Math.max(this.peerSeq, seq)
            await this.applyPeerEvent(event, link.peerId)
          }
          if (typeof data.seq === 'number') this.peerSeq = Math.max(this.peerSeq, data.seq)
          await this.flushOutbox()
          backoff = 1200
        } catch (error) {
          if (this.stopped || this.pollEpoch !== epoch) return
          if (link.status === 'connected') this.pauseForLink()
          link.status = 'connecting'
          link.error = formatError(error)
          this.saveSoon()
          await sleep(backoff)
          backoff = Math.min(backoff * 2, 10_000)
        }
      }
    }
    loop()
  }

  touchInbound() {
    const link = this.link
    if (link && link.role === 'inbound') {
      link.lastSeenAt = Date.now()
      link.status = 'connected'
      link.error = null
    }
  }

  ensureInboundLink(peerId, encodedName) {
    const id = typeof peerId === 'string' ? peerId : ''
    let name = ''
    if (typeof encodedName === 'string' && encodedName) {
      try {
        name = decodeURIComponent(encodedName)
      } catch {
        name = encodedName
      }
    }
    const now = Date.now()
    const link = this.link
    if (link) {
      if (link.role === 'outbound') {
        if (id) link.peerId = link.peerId || id
        if (id && name && !link.peerName) link.peerName = name
        this.ensurePeer(link.peerId || id, name)
        return
      }
      if (!id || link.peerId === id) {
        const reconnected = link.status !== 'connected' || now - (link.lastSeenAt || 0) > RECONNECT_GRACE_MS
        link.lastSeenAt = now
        link.status = 'connected'
        link.error = null
        if (name && !link.peerName) link.peerName = name
        const peer = this.ensurePeer(id || link.peerId, name)
        if (peer) {
          peer.lastConnectedAt = peer.lastConnectedAt || now
          peer.lastSeenAt = now
          if (!id) this.activePeerId = peer.id
        }
        if (id) this.activePeerId = id
        this.saveSoon()
        if (reconnected) {
          this.resumeLinkPaused()
          this.redeliverMessages(link.peerId)
      this.redeliverDone(link.peerId)
          this.reofferWaiting()
        }
        return
      }
      this.pauseForLink()
    }
    this.link = {
      role: 'inbound',
      status: 'connected',
      endpoint: '',
      token: this.identity.token,
      peerName: name,
      peerId: id,
      since: now,
      lastSeenAt: now,
      error: null,
    }
    this.lastCode = ''
    this.outbox = []
    const peer = this.ensurePeer(id, name)
    if (peer) {
      peer.lastConnectedAt = now
      peer.lastSeenAt = now
    }
    this.activePeerId = id || this.activePeerId
    this.resumeLinkPaused()
    this.redeliverMessages(this.link.peerId)
    this.redeliverDone(this.link.peerId)
    this.reofferWaiting()
    this.saveSoon()
  }

  reofferWaiting() {
    if (!this.link) return
    for (const record of this.transfers.values()) {
      if (record.dir === 'out' && record.state === 'waiting' && record.peerId === this.link.peerId) {
        this.deliverOffer(record)
      }
    }
  }

  redeliverMessages(peerId) {
    const peer = this.peers.get(peerId)
    if (!peer || !this.link) return
    const pending = peer.messages.filter((message) => message.from === 'me' && !message.deliveredAt).slice(-50)
    for (const message of pending) {
      this.deliver({ type: 'message', messageId: message.id, text: message.text, at: message.at }, peer.id)
    }
  }

  redeliverDone(peerId) {
    if (!this.link) return
    for (const record of this.transfers.values()) {
      if (record.peerId !== peerId) continue
      if (record.dir !== 'in' || record.state !== 'saved' || !record.donePending) continue
      this.deliver(
        { type: 'done', transferId: record.id, sha256: record.sha256 || '', verified: record.verified === true },
        peerId,
      )
    }
  }

  // ------------------------------------------------------------------- events

  deliver(event, peerId) {
    if (!this.link) return false
    const target = peerId || this.link.peerId
    if (!target) return false
    if (this.link.peerId && target !== this.link.peerId) return false
    const envelope = { ...event, id: randomId(), at: Date.now() }
    // Timestamp-based sequence: a listener restarted with a lost state file
    // still produces sequence numbers ahead of whatever the initiator already
    // consumed, so poll's `since` filter cannot swallow fresh events.
    this.seq = Math.max(this.seq + 1, Date.now())
    this.outbox.push({ seq: this.seq, peerId: target, event: envelope })
    if (this.outbox.length > MAX_OUTBOX) this.outbox.splice(0, this.outbox.length - MAX_OUTBOX)
    this.wakePollWaiters()
    if (this.link.role === 'outbound') this.flushOutbox().catch(() => {})
    return true
  }

  deliverOffer(record) {
    this.deliver(
      {
        type: 'offer',
        transferId: record.id,
        name: record.name,
        size: record.size,
        sha256: record.sha256 || '',
      },
      record.peerId,
    )
  }

  wakePollWaiters() {
    for (const waiter of [...this.pollWaiters]) waiter.cancel()
  }

  async flushOutbox() {
    if (this.flushing) return
    const link = this.link
    if (!link || link.role !== 'outbound') return
    this.flushing = true
    try {
      while (this.link === link && this.outbox.length) {
        const item = this.outbox[0]
        const response = await fetch(`${link.endpoint}/api/event`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-lan-token': link.token },
          body: JSON.stringify({ seq: item.seq, event: item.event }),
          signal: AbortSignal.timeout(20_000),
        })
        if (!response.ok) throw new Error(`发送事件失败（HTTP ${response.status}）`)
        this.outbox.shift()
        this.markDelivered(item.event)
      }
    } catch {
      // leave the queue for the next poll cycle
    } finally {
      this.flushing = false
    }
  }

  markDelivered(event) {
    if (!event) return false
    if (event.type === 'done' && typeof event.transferId === 'string') {
      const record = this.transfers.get(event.transferId)
      if (record && record.dir === 'in' && record.donePending) {
        record.donePending = false
        this.saveSoon()
        return true
      }
      return false
    }
    if (event.type !== 'message' || !event.messageId) return false
    const peer = this.link?.peerId ? this.peers.get(this.link.peerId) : null
    if (!peer) return false
    const message = peer.messages.find((item) => item.id === event.messageId)
    if (message && !message.deliveredAt) {
      message.deliveredAt = Date.now()
      this.saveSoon()
      return true
    }
    return false
  }

  async applyPeerEvent(event, peerId) {
    if (!event || typeof event !== 'object') return
    const id = typeof event.id === 'string' ? event.id : ''
    if (id) {
      if (this.seenEvents.has(id)) return
      this.seenEvents.add(id)
      if (this.seenEvents.size > MAX_SEEN) {
        const first = this.seenEvents.values().next().value
        this.seenEvents.delete(first)
      }
    }
    switch (event.type) {
      case 'message':
        this.receiveMessage(event, peerId)
        break
      case 'offer':
        this.receiveOffer(event, peerId)
        break
      case 'accept':
        this.handlePeerAccept(event, peerId)
        break
      case 'decline':
        this.handlePeerDecline(event, peerId)
        break
      case 'pause':
        this.handlePeerPause(event, peerId)
        break
      case 'resume':
        this.handlePeerResume(event, peerId)
        break
      case 'cancel':
        this.handlePeerCancel(event, peerId)
        break
      case 'done':
        this.handlePeerDone(event, peerId)
        break
      case 'failed':
        this.handlePeerFailed(event, peerId)
        break
      case 'sha256':
        this.handlePeerHash(event, peerId)
        break
      default:
        break
    }
    this.saveSoon()
  }

  // ----------------------------------------------------------------- messages

  sendMessage(text) {
    if (!this.link) throw new Error('尚未连接对方')
    const peer = this.currentPeer()
    if (!peer) throw new Error('尚未连接对方')
    const clean = String(text || '').trim()
    if (!clean) throw new Error('消息为空')
    if (clean.length > MAX_TEXT) throw new Error('消息过长')
    const message = { id: randomId(), from: 'me', text: clean, at: Date.now(), deliveredAt: 0, read: true }
    peer.messages.push(message)
    if (peer.messages.length > MAX_MESSAGES) peer.messages.splice(0, peer.messages.length - MAX_MESSAGES)
    this.deliver({ type: 'message', messageId: message.id, text: clean, at: message.at }, peer.id)
    this.saveSoon()
    return message
  }

  receiveMessage(event, peerId) {
    const peer = this.peers.get(peerId) || this.currentPeer()
    if (!peer) return
    const id = typeof event.messageId === 'string' ? event.messageId : randomId()
    if (peer.messages.some((item) => item.id === id)) return
    peer.messages.push({
      id,
      from: 'peer',
      text: String(event.text || '').slice(0, MAX_TEXT),
      at: Number(event.at) || Date.now(),
      deliveredAt: 0,
      read: false,
    })
    if (peer.messages.length > MAX_MESSAGES) peer.messages.splice(0, peer.messages.length - MAX_MESSAGES)
  }

  markPeerRead(peerId) {
    const peer = this.peers.get(String(peerId || ''))
    if (!peer) return false
    let changed = false
    for (const message of peer.messages) {
      if (message.from === 'peer' && !message.read) {
        message.read = true
        changed = true
      }
    }
    if (changed) this.saveSoon()
    return changed
  }

  // ---------------------------------------------------------------- transfers

  filePath(record) {
    return record.sourcePath || path.join(this.outDir, record.id)
  }

  partPath(record) {
    return path.join(this.inDir, `${record.id}.part`)
  }

  async cleanupOutgoing(record) {
    if (record.staged && record.sourcePath) {
      await removeQuietly(record.sourcePath)
    }
  }

  async cleanupIncoming(record) {
    await removeQuietly(this.partPath(record))
  }

  receiveOffer(event, peerId) {
    const peer = this.peers.get(peerId)
    const id = typeof event?.transferId === 'string' ? event.transferId : ''
    const size = Number(event?.size)
    if (!peer || !id || !(size > 0) || size > this.config.maxFileSize) return
    let record = this.transfers.get(id)
    if (record) {
      if (record.peerId !== peer.id) return
      if (event.sha256) record.sha256 = String(event.sha256)
      if (record.dir === 'in' && ['failed', 'declined', 'cancelled', 'paused'].includes(record.state)) {
        record.state = 'offered'
        record.error = null
        record.pauseReason = ''
        record.transferred = 0
        record.verified = false
        record.updatedAt = Date.now()
      }
      return
    }
    record = {
      id,
      peerId: peer.id,
      dir: 'in',
      name: sanitizeName(event.name),
      size,
      transferred: 0,
      state: 'offered',
      error: null,
      sha256: typeof event.sha256 === 'string' ? event.sha256 : '',
      verified: false,
      sourcePath: '',
      staged: false,
      folder: '',
      savedPath: '',
      pauseReason: '',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      completedAt: 0,
    }
    this.transfers.set(id, record)
    this.pruneTransfers()
    this.saveSoon()
  }

  async hashOutgoing(record) {
    if (record.hashing || record.state === 'cancelled' || record.state === 'declined') return
    record.hashing = true
    try {
      const sha256 = await hashFile(this.filePath(record))
      if (record.state === 'cancelled' || record.state === 'declined') return
      record.sha256 = sha256
      record.updatedAt = Date.now()
      this.deliver({ type: 'sha256', transferId: record.id, sha256 }, record.peerId)
      this.saveSoon()
    } catch (error) {
      if (record.state === 'cancelled' || record.state === 'declined') return
      record.state = 'failed'
      record.error = '无法读取文件：' + formatError(error)
      record.updatedAt = Date.now()
      this.deliver({ type: 'failed', transferId: record.id, error: record.error }, record.peerId)
    } finally {
      record.hashing = false
    }
  }

  async createOutgoing(peerId, fields) {
    const id = randomId(12)
    const record = {
      id,
      peerId,
      dir: 'out',
      name: sanitizeName(fields.name),
      size: fields.size,
      transferred: 0,
      state: 'waiting',
      error: null,
      sha256: fields.sha256 || '',
      verified: false,
      sourcePath: fields.sourcePath,
      staged: fields.staged === true,
      folder: '',
      savedPath: '',
      pauseReason: '',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      completedAt: 0,
      speedBps: 0,
      sampleAt: 0,
      sampleBytes: 0,
    }
    this.transfers.set(id, record)
    this.deliverOffer(record)
    if (!record.sha256) this.hashOutgoing(record).catch(() => {})
    this.saveSoon()
    return record
  }

  async sendPaths(paths) {
    if (!this.link) throw new Error('尚未连接对方')
    const peer = this.currentPeer()
    if (!peer) throw new Error('尚未连接对方')
    const list = Array.isArray(paths) ? paths.slice(0, 20) : []
    if (!list.length) throw new Error('没有选择文件')
    const created = []
    for (const item of list) {
      const target = path.resolve(String(item || ''))
      const stat = await fsp.stat(target).catch(() => null)
      if (!stat || !stat.isFile()) throw new Error(`无法读取文件：${target}`)
      if (stat.size <= 0) throw new Error(`跳过空文件：${path.basename(target)}`)
      if (stat.size > this.config.maxFileSize) throw new Error(`文件超过允许的大小：${path.basename(target)}`)
      const record = await this.createOutgoing(peer.id, {
        name: path.basename(target),
        size: stat.size,
        sourcePath: target,
        staged: false,
      })
      created.push(record)
    }
    return created
  }

  async stageUpload(req, name, size) {
    if (!this.link) throw new Error('尚未连接对方')
    const peer = this.currentPeer()
    if (!peer) throw new Error('尚未连接对方')
    const id = randomId(12)
    const target = path.join(this.outDir, id)
    let received = 0
    const hash = crypto.createHash('sha256')
    const counter = new Transform({
      transform(chunk, _encoding, callback) {
        received += chunk.length
        if (received > 64 * 1024 * 1024 * 1024) {
          callback(new Error('文件过大'))
          return
        }
        hash.update(chunk)
        callback(null, chunk)
      },
    })
    try {
      await pipeline(req, counter, fs.createWriteStream(target))
    } catch (error) {
      await removeQuietly(target)
      throw error
    }
    if (!(received > 0)) {
      await removeQuietly(target)
      throw new Error('没有读取到文件内容')
    }
    if (size >= 0 && received !== size) {
      await removeQuietly(target)
      throw new Error('上传内容与声明的大小不一致')
    }
    if (received > this.config.maxFileSize) {
      await removeQuietly(target)
      throw new Error('文件超过允许的大小')
    }
    const record = {
      id,
      peerId: peer.id,
      dir: 'out',
      name: sanitizeName(name),
      size: received,
      transferred: 0,
      state: 'waiting',
      error: null,
      sha256: hash.digest('hex'),
      verified: false,
      sourcePath: target,
      staged: true,
      folder: '',
      savedPath: '',
      pauseReason: '',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      completedAt: 0,
      speedBps: 0,
      sampleAt: 0,
      sampleBytes: 0,
    }
    this.transfers.set(id, record)
    this.deliverOffer(record)
    this.saveSoon()
    return record
  }

  async acceptTransfer(id, folder) {
    const record = this.transfers.get(String(id || ''))
    if (!record || record.dir !== 'in') throw new Error('没有这个待接收文件')
    if (!['offered', 'paused', 'failed', 'verifying'].includes(record.state)) throw new Error('该文件当前不能接收')
    const target = path.resolve(String(folder || ''))
    const stat = await fsp.stat(target).catch(() => null)
    if (!stat || !stat.isDirectory()) throw new Error('保存文件夹不存在')
    if (!this.link) throw new Error('尚未连接对方')

    if (record.state === 'failed') record.transferred = 0
    const partSize = await fileSize(this.partPath(record))
    if (partSize > record.size) await removeQuietly(this.partPath(record))
    record.folder = target
    record.state = 'receiving'
    record.verified = false
    record.error = null
    record.pauseReason = ''
    record.updatedAt = Date.now()
    record.sampleAt = 0
    record.sampleBytes = record.transferred
    this.saveSoon()

    if (this.link.role === 'outbound') {
      this.startPull(record)
    } else {
      this.deliver({ type: 'accept', transferId: record.id }, record.peerId)
    }
    return record
  }

  async acceptBatch(ids, folder) {
    const list = Array.isArray(ids) ? ids.slice(0, 50) : []
    if (!list.length) throw new Error('没有选择要接收的文件')
    const accepted = []
    for (const id of list) {
      const record = this.transfers.get(String(id))
      if (!record || record.dir !== 'in' || !['offered', 'paused', 'failed', 'verifying'].includes(record.state)) continue
      await this.acceptTransfer(record.id, folder)
      accepted.push(record.id)
    }
    return accepted
  }

  async beginLoop(record, runner) {
    if (record.looping) return
    record.looping = true
    try {
      const acquired = await this.acquireSlot(record)
      if (!acquired) return
      try {
        await runner(record)
      } finally {
        this.releaseSlot(record)
      }
    } finally {
      record.looping = false
    }
  }

  async acquireSlot(record) {
    while (!this.stopped) {
      if (record.state === 'cancelled' || record.state === 'failed' || record.state === 'paused') return false
      if (this.runningLoops.size < Math.max(1, this.settings.concurrency)) {
        this.runningLoops.add(record.id)
        record.queued = false
        return true
      }
      record.queued = true
      this.saveSoon()
      await sleep(250)
    }
    return false
  }

  releaseSlot(record) {
    this.runningLoops.delete(record.id)
    record.queued = false
  }

  noteProgress(record, bytes) {
    const now = Date.now()
    if (!record.sampleAt) {
      record.sampleAt = now
      record.sampleBytes = bytes
    } else {
      const seconds = (now - record.sampleAt) / 1000
      if (seconds >= 0.4) {
        const instant = Math.max(0, (bytes - record.sampleBytes) / seconds)
        record.speedBps = record.speedBps ? record.speedBps * 0.65 + instant * 0.35 : instant
        record.sampleAt = now
        record.sampleBytes = bytes
      }
    }
    record.transferred = bytes
    record.updatedAt = now
  }

  resetSpeed(record) {
    record.speedBps = 0
    record.sampleAt = 0
    record.sampleBytes = record.transferred || 0
  }

  startPull(record) {
    this.beginLoop(record, (item) => this.pullTransfer(item)).catch(() => {})
  }

  startPush(record) {
    this.beginLoop(record, (item) => this.pushTransfer(item)).catch(() => {})
  }

  async pullTransfer(record) {
    const link = this.link
    if (!link || link.role !== 'outbound' || (link.peerId && record.peerId !== link.peerId)) {
      record.state = 'paused'
      record.pauseReason = 'link'
      record.updatedAt = Date.now()
      return
    }
    const partPath = this.partPath(record)
    let offset = await fileSize(partPath)
    if (offset > record.size) {
      await removeQuietly(partPath)
      offset = 0
    }
    record.state = 'receiving'
    record.error = null
    record.pauseReason = ''
    record.transferred = offset
    this.resetSpeed(record)
    this.saveSoon()
    try {
      while (record.state === 'receiving' && offset < record.size && this.link === link) {
        const length = Math.min(CHUNK_SIZE, record.size - offset)
        const response = await fetch(
          `${link.endpoint}/api/file/${encodeURIComponent(record.id)}?offset=${offset}&length=${length}`,
          { headers: { 'x-lan-token': link.token }, signal: AbortSignal.timeout(120_000) },
        )
        if (!response.ok) throw new Error(`下载分块失败（HTTP ${response.status}）`)
        const buffer = Buffer.from(await response.arrayBuffer())
        if (!buffer.length) throw new Error('对方返回了空数据')
        await fsp.appendFile(partPath, buffer)
        offset += buffer.length
        this.noteProgress(record, offset)
        this.saveSoon()
      }
      if (record.state !== 'receiving') return
      if (offset >= record.size) {
        if (record.sha256) await this.finalizeIncoming(record)
        else {
          record.state = 'verifying'
          record.updatedAt = Date.now()
          this.scheduleVerifyTimeout(record)
          this.saveSoon()
        }
      }
    } catch (error) {
      if (record.state === 'cancelled' || record.state === 'paused') return
      record.state = 'failed'
      record.error = formatError(error)
      this.resetSpeed(record)
      record.updatedAt = Date.now()
      this.deliver({ type: 'failed', transferId: record.id, error: record.error }, record.peerId)
      this.saveSoon()
    }
  }

  async pushTransfer(record) {
    const link = this.link
    if (!link || link.role !== 'outbound' || (link.peerId && record.peerId !== link.peerId)) {
      record.state = 'paused'
      record.pauseReason = 'link'
      record.updatedAt = Date.now()
      return
    }
    const filePath = this.filePath(record)
    const size = await fileSize(filePath)
    if (size !== record.size) {
      record.state = 'failed'
      record.error = '源文件大小已变化，请重新发送'
      record.updatedAt = Date.now()
      this.deliver({ type: 'failed', transferId: record.id, error: record.error }, record.peerId)
      return
    }

    // The receiver's saved bytes are authoritative for a resumed push.
    let offset = record.transferred || 0
    let resyncs = 0
    try {
      const status = await fetch(`${link.endpoint}/api/file/${encodeURIComponent(record.id)}/status`, {
        headers: { 'x-lan-token': link.token },
        signal: AbortSignal.timeout(15_000),
      })
      if (status.ok) {
        const data = await status.json().catch(() => null)
        if (data?.state === 'saved') {
          await this.markOutDone(record, data.verified === true)
          return
        }
        if (data?.state === 'failed' || data?.state === 'cancelled' || data?.state === 'declined') {
          await this.markOutTerminal(record, data.state)
          return
        }
        const received = Number(data?.received)
        if (Number.isFinite(received) && received >= 0 && received <= record.size) offset = received
      } else if (status.status === 404) {
        offset = 0
      }
    } catch {
      // Keep the last known offset; the per-chunk response corrects it.
    }

    record.state = 'sending'
    record.error = null
    record.pauseReason = ''
    record.transferred = offset
    this.resetSpeed(record)
    this.saveSoon()
    try {
      while (record.state === 'sending' && offset < size && this.link === link) {
        const length = Math.min(CHUNK_SIZE, size - offset)
        const handle = await fsp.open(filePath, 'r')
        const buffer = Buffer.alloc(length)
        let bytesRead = 0
        try {
          const result = await handle.read(buffer, 0, length, offset)
          bytesRead = result.bytesRead
        } finally {
          await handle.close()
        }
        if (bytesRead <= 0) throw new Error('读取源文件失败')
        const chunk = bytesRead === length ? buffer : buffer.subarray(0, bytesRead)
        const response = await fetch(
          `${link.endpoint}/api/file/${encodeURIComponent(record.id)}?offset=${offset}`,
          {
            method: 'POST',
            headers: { 'content-type': 'application/octet-stream', 'x-lan-token': link.token },
            body: chunk,
            signal: AbortSignal.timeout(120_000),
          },
        )
        if (response.status === 409) {
          const data = await response.json().catch(() => null)
          if (data?.state === 'saved') {
            await this.markOutDone(record, data.verified === true)
            return
          }
          if (data?.state === 'failed' || data?.state === 'cancelled' || data?.state === 'declined') {
            await this.markOutTerminal(record, data.state)
            return
          }
          if (data?.paused) {
            record.state = 'paused'
            record.pauseReason = 'peer'
            this.resetSpeed(record)
            record.updatedAt = Date.now()
            return
          }
          const received = Number(data?.received)
          if (Number.isFinite(received) && received >= 0 && received <= size) {
            if (received === offset) {
              record.state = 'failed'
              record.error = '接收端断点没有推进，请重试'
              this.resetSpeed(record)
              record.updatedAt = Date.now()
              this.deliver({ type: 'failed', transferId: record.id, error: record.error }, record.peerId)
              this.saveSoon()
              return
            }
            resyncs += 1
            if (resyncs > 8) {
              record.state = 'failed'
              record.error = '断点多次不一致，请重试'
              this.resetSpeed(record)
              record.updatedAt = Date.now()
              this.deliver({ type: 'failed', transferId: record.id, error: record.error }, record.peerId)
              this.saveSoon()
              return
            }
            offset = received
            record.transferred = offset
            record.updatedAt = Date.now()
            continue
          }
          record.state = 'paused'
          record.pauseReason = 'peer'
          this.resetSpeed(record)
          record.updatedAt = Date.now()
          return
        }
        if (!response.ok) throw new Error(`发送分块失败（HTTP ${response.status}）`)
        resyncs = 0
        const data = await response.json().catch(() => null)
        const received = Number(data?.received)
        offset = Number.isFinite(received) && received >= 0 && received <= size ? received : offset + chunk.length
        this.noteProgress(record, offset)
        this.saveSoon()
      }
      if (record.state === 'sending' && offset >= size) {
        record.state = 'verifying'
        this.resetSpeed(record)
        record.updatedAt = Date.now()
        this.saveSoon()
      }
    } catch (error) {
      if (record.state === 'cancelled' || record.state === 'paused') return
      record.state = 'failed'
      record.error = formatError(error)
      this.resetSpeed(record)
      record.updatedAt = Date.now()
      this.deliver({ type: 'failed', transferId: record.id, error: record.error }, record.peerId)
      this.saveSoon()
    }
  }

  async markOutDone(record, verified) {
    if (record.state === 'done') return
    record.state = 'done'
    record.verified = verified === true
    record.transferred = record.size
    record.completedAt = Date.now()
    record.updatedAt = Date.now()
    record.speedBps = 0
    record.pauseReason = ''
    record.error = null
    await this.cleanupOutgoing(record)
    this.saveSoon()
  }

  async markOutTerminal(record, state) {
    if (TERMINAL_STATES.has(record.state)) return
    record.state = state === 'cancelled' || state === 'declined' ? state : 'failed'
    record.error = record.state === 'failed' ? '对方已终止接收' : null
    record.updatedAt = Date.now()
    record.queued = false
    this.resetSpeed(record)
    if (record.state !== 'failed') await this.cleanupOutgoing(record)
    this.saveSoon()
  }

  scheduleVerifyTimeout(record) {
    if (record.verifyTimer) return
    record.verifyTimer = setTimeout(() => {
      record.verifyTimer = null
      if (record.state !== 'verifying' || record.sha256) return
      this.finalizeIncoming(record, true).catch(() => {})
    }, HASH_TIMEOUT_MS)
    if (record.verifyTimer.unref) record.verifyTimer.unref()
  }

  async finalizeIncoming(record, allowUnverified = false) {
    if (record.finalizing || record.state === 'saved') return
    record.finalizing = true
    if (record.verifyTimer) {
      clearTimeout(record.verifyTimer)
      record.verifyTimer = null
    }
    try {
      const partPath = this.partPath(record)
      const partSize = await fileSize(partPath)
      if (partSize < record.size) {
        record.state = 'receiving'
        return
      }
      if (record.sha256) {
        const actual = await hashFile(partPath)
        if (actual !== record.sha256) {
          record.state = 'failed'
          record.error = '内容校验失败，请重试'
          record.transferred = 0
          record.verified = false
          record.updatedAt = Date.now()
          await removeQuietly(partPath)
          this.deliver({ type: 'failed', transferId: record.id, error: record.error }, record.peerId)
          return
        }
        record.verified = true
      } else if (!allowUnverified) {
        record.state = 'verifying'
        record.updatedAt = Date.now()
        this.scheduleVerifyTimeout(record)
        return
      } else {
        record.verified = false
      }
      const folder = record.folder || path.join(os.homedir(), 'Downloads')
      await fsp.mkdir(folder, { recursive: true })
      const target = await uniqueTarget(folder, record.name)
      await moveFile(partPath, target)
      record.state = 'saved'
      record.savedPath = target
      record.transferred = record.size
      record.completedAt = Date.now()
      record.updatedAt = Date.now()
      record.error = null
      record.speedBps = 0
      record.donePending = true
      this.deliver({ type: 'done', transferId: record.id, sha256: record.sha256 || '', verified: record.verified === true }, record.peerId)
    } catch (error) {
      record.state = 'failed'
      record.error = formatError(error)
      record.updatedAt = Date.now()
      this.deliver({ type: 'failed', transferId: record.id, error: record.error }, record.peerId)
    } finally {
      record.finalizing = false
      this.saveSoon()
    }
  }

  async pauseTransfer(id) {
    const record = this.transfers.get(String(id || ''))
    if (!record) throw new Error('没有这个传输')
    if (!['sending', 'receiving'].includes(record.state)) throw new Error('当前状态不能暂停')
    record.state = 'paused'
    record.pauseReason = 'user'
    record.queued = false
    record.updatedAt = Date.now()
    this.resetSpeed(record)
    if (this.link) this.deliver({ type: 'pause', transferId: record.id }, record.peerId)
    this.saveSoon()
    return record
  }

  async resumeTransfer(id) {
    const record = this.transfers.get(String(id || ''))
    if (!record) throw new Error('没有这个传输')
    if (record.state !== 'paused') throw new Error('当前状态不能继续')
    if (!this.link) throw new Error('尚未连接对方')
    record.pauseReason = ''
    record.error = null
    record.updatedAt = Date.now()
    if (record.dir === 'in') {
      record.state = 'receiving'
      if (this.link?.role === 'outbound') this.startPull(record)
    } else {
      record.state = 'sending'
      if (this.link?.role === 'outbound') this.startPush(record)
    }
    if (this.link) this.deliver({ type: 'resume', transferId: record.id }, record.peerId)
    this.saveSoon()
    return record
  }

  async retryTransfer(id) {
    const record = this.transfers.get(String(id || ''))
    if (!record) throw new Error('没有这个传输')
    if (record.state !== 'failed') throw new Error('只有失败的任务可以重试')
    if (record.dir === 'in') {
      if (!this.link) throw new Error('尚未连接对方')
      if (!record.folder) throw new Error('请重新选择保存文件夹')
      await this.acceptTransfer(record.id, record.folder)
      return record
    }
    const exists = await pathExists(this.filePath(record))
    if (!exists) throw new Error('源文件已不存在')
    if (!this.link) throw new Error('尚未连接对方')
    record.state = 'waiting'
    record.error = null
    record.pauseReason = ''
    record.transferred = 0
    record.verified = false
    record.updatedAt = Date.now()
    this.resetSpeed(record)
    this.deliverOffer(record)
    this.saveSoon()
    return record
  }

  async cancelTransfer(id) {
    const record = this.transfers.get(String(id || ''))
    if (!record) throw new Error('没有这个传输')
    if (TERMINAL_STATES.has(record.state)) return record
    record.state = 'cancelled'
    record.updatedAt = Date.now()
    record.queued = false
    this.resetSpeed(record)
    if (record.dir === 'out') await this.cleanupOutgoing(record)
    else await this.cleanupIncoming(record)
    if (this.link) this.deliver({ type: 'cancel', transferId: record.id }, record.peerId)
    this.saveSoon()
    return record
  }

  async declineTransfer(id) {
    const record = this.transfers.get(String(id || ''))
    if (!record || record.dir !== 'in') throw new Error('没有这个待接收文件')
    if (!['offered', 'paused', 'failed'].includes(record.state)) throw new Error('当前不能拒绝')
    record.state = 'declined'
    record.updatedAt = Date.now()
    await this.cleanupIncoming(record)
    if (this.link) this.deliver({ type: 'decline', transferId: record.id }, record.peerId)
    this.saveSoon()
    return record
  }

  async declineBatch(ids) {
    const list = Array.isArray(ids) ? ids.slice(0, 50) : []
    for (const id of list) {
      const record = this.transfers.get(String(id))
      if (!record || record.dir !== 'in' || !['offered', 'paused', 'failed'].includes(record.state)) continue
      await this.declineTransfer(record.id)
    }
  }

  async pauseForLink() {
    let changed = false
    for (const record of this.transfers.values()) {
      if (record.state === 'sending' || record.state === 'receiving') {
        record.state = 'paused'
        record.pauseReason = 'link'
        record.queued = false
        this.resetSpeed(record)
        record.updatedAt = Date.now()
        changed = true
      }
    }
    if (changed) this.saveSoon()
  }

  resumeLinkPaused() {
    const peerId = this.link?.peerId || ''
    for (const record of this.transfers.values()) {
      if (record.state !== 'paused' || record.pauseReason !== 'link') continue
      if (peerId && record.peerId !== peerId) continue
      record.pauseReason = ''
      record.error = null
      record.updatedAt = Date.now()
      if (record.dir === 'in') {
        record.state = 'receiving'
        if (this.link?.role === 'outbound') this.startPull(record)
      } else {
        record.state = 'sending'
        if (this.link?.role === 'outbound') this.startPush(record)
      }
    }
    this.saveSoon()
  }

  handlePeerAccept(event, peerId) {
    const record = this.transferForEvent(event, peerId)
    if (!record || record.dir !== 'out') return
    record.state = 'sending'
    record.pauseReason = ''
    record.updatedAt = Date.now()
    if (this.link?.role === 'outbound') this.startPush(record)
  }

  async handlePeerDecline(event, peerId) {
    const record = this.transferForEvent(event, peerId)
    if (!record || record.dir !== 'out') return
    record.state = 'declined'
    record.updatedAt = Date.now()
    await this.cleanupOutgoing(record)
  }

  handlePeerPause(event, peerId) {
    const record = this.transferForEvent(event, peerId)
    if (!record) return
    record.state = 'paused'
    record.pauseReason = 'peer'
    record.queued = false
    this.resetSpeed(record)
    record.updatedAt = Date.now()
  }

  handlePeerResume(event, peerId) {
    const record = this.transferForEvent(event, peerId)
    if (!record) return
    record.pauseReason = ''
    record.updatedAt = Date.now()
    if (record.dir === 'in') {
      record.state = 'receiving'
      if (this.link?.role === 'outbound') this.startPull(record)
    } else {
      record.state = 'sending'
      if (this.link?.role === 'outbound') this.startPush(record)
    }
  }

  async handlePeerCancel(event, peerId) {
    const record = this.transferForEvent(event, peerId)
    if (!record) return
    record.state = 'cancelled'
    record.updatedAt = Date.now()
    record.queued = false
    this.resetSpeed(record)
    if (record.dir === 'out') await this.cleanupOutgoing(record)
    else await this.cleanupIncoming(record)
  }

  async handlePeerDone(event, peerId) {
    const record = this.transferForEvent(event, peerId)
    if (!record || record.dir !== 'out') return
    if (TERMINAL_STATES.has(record.state)) return
    await this.markOutDone(record, event?.verified === true)
  }

  handlePeerFailed(event, peerId) {
    const record = this.transferForEvent(event, peerId)
    if (!record) return
    if (TERMINAL_STATES.has(record.state)) return
    record.state = 'failed'
    record.error = String(event?.error || '传输失败')
    record.updatedAt = Date.now()
    this.resetSpeed(record)
    if (record.dir === 'out') {
      record.pauseReason = ''
    }
  }

  handlePeerHash(event, peerId) {
    const record = this.transferForEvent(event, peerId)
    if (!record || typeof event?.sha256 !== 'string' || !event.sha256) return
    record.sha256 = event.sha256
    record.updatedAt = Date.now()
    if (record.dir === 'in' && record.state === 'verifying') {
      this.finalizeIncoming(record).catch(() => {})
    }
  }

  // ------------------------------------------------------------------ peer API

  async handlePeerRequest(req, res) {
    const url = new URL(req.url || '/', 'http://lan')
    const pathname = url.pathname

    if (pathname === '/api/ping') {
      jsonReply(res, 200, { ok: true, name: this.identity.name, instanceId: this.identity.id, version: VERSION })
      return
    }
    if (pathname === '/api/handshake' && req.method === 'POST') {
      await this.handleHandshake(req, res)
      return
    }

    const token = req.headers['x-lan-token']
    if (token !== this.identity.token) {
      jsonReply(res, 401, { ok: false, error: '密钥不匹配' })
      return
    }

    if (pathname === '/api/event' && req.method === 'POST') {
      const body = await readJson(req).catch(() => null)
      if (!body || !body.event) {
        jsonReply(res, 400, { ok: false, error: '无效事件' })
        return
      }
      this.touchInbound()
      const peerId = this.link?.peerId || ''
      await this.applyPeerEvent(body.event, peerId)
      jsonReply(res, 200, { ok: true })
      return
    }

    if (pathname === '/api/poll' && req.method === 'GET') {
      await this.handlePoll(req, res, url)
      return
    }

    const statusMatch = /^\/api\/file\/([A-Za-z0-9_-]+)\/status$/.exec(pathname)
    if (statusMatch && req.method === 'GET') {
      await this.handleFileStatus(res, statusMatch[1])
      return
    }

    const fileMatch = /^\/api\/file\/([A-Za-z0-9_-]+)$/.exec(pathname)
    if (fileMatch) {
      if (req.method === 'GET') {
        await this.handleFileGet(res, fileMatch[1], url)
        return
      }
      if (req.method === 'POST') {
        await this.handleFilePush(req, res, fileMatch[1], url)
        return
      }
    }

    jsonReply(res, 404, { ok: false, error: '未知接口' })
  }

  async handleHandshake(req, res) {
    const body = await readJson(req).catch(() => null)
    if (!body || body.token !== this.identity.token) {
      jsonReply(res, 401, { ok: false, error: '密钥不匹配' })
      return
    }
    if (body.instanceId === this.identity.id) {
      jsonReply(res, 400, { ok: false, error: '不能连接到自己' })
      return
    }
    const reply = { ok: true, name: this.identity.name, instanceId: this.identity.id, version: VERSION }
    const peerId = String(body.instanceId || '')
    const peerName = String(body.name || '')
    const existing = this.link

    if (existing && existing.role === 'outbound' && existing.peerId === peerId) {
      existing.lastSeenAt = Date.now()
      this.ensurePeer(peerId, peerName)
      jsonReply(res, 200, reply)
      return
    }
    if (existing && existing.role === 'inbound' && existing.peerId === peerId) {
      existing.lastSeenAt = Date.now()
      existing.status = 'connected'
      existing.error = null
      const peer = this.ensurePeer(peerId, peerName)
      if (peer) peer.lastSeenAt = Date.now()
      this.activePeerId = peerId || this.activePeerId
      this.resumeLinkPaused()
      this.redeliverMessages(peerId)
      this.redeliverDone(peerId)
      this.reofferWaiting()
      this.saveSoon()
      jsonReply(res, 200, reply)
      return
    }

    if (this.link) this.pauseForLink()
    this.link = {
      role: 'inbound',
      status: 'connected',
      endpoint: typeof body.endpoint === 'string' ? body.endpoint : '',
      token: this.identity.token,
      peerName,
      peerId,
      since: Date.now(),
      lastSeenAt: Date.now(),
      error: null,
    }
    this.outbox = []
    this.lastCode = ''
    const peer = this.ensurePeer(peerId, peerName)
    if (peer) {
      peer.lastConnectedAt = Date.now()
      peer.lastSeenAt = Date.now()
      if (typeof body.endpoint === 'string') peer.endpoint = this.endpointOf(String(body.endpoint))
    }
    this.activePeerId = peerId || this.activePeerId
    this.resumeLinkPaused()
    this.redeliverMessages(peerId)
      this.redeliverDone(peerId)
    this.reofferWaiting()
    this.saveSoon()
    jsonReply(res, 200, reply)
  }

  async handlePoll(req, res, url) {
    const since = clampNumber(url.searchParams.get('since'), 0, 0, Number.MAX_SAFE_INTEGER)
    const wait = clampNumber(url.searchParams.get('wait'), POLL_WAIT_MS, 0, POLL_WAIT_MS)
    this.ensureInboundLink(req.headers['x-lan-id'], req.headers['x-lan-name'])
    this.outbox = this.outbox.filter((item) => item.seq > since).slice(-MAX_OUTBOX)
    if (!this.outbox.length && wait > 0) await this.waitForOutbox(wait)
    const events = this.outbox.filter((item) => item.seq > since).slice(0, 200)
    const payload = {
      ok: true,
      name: this.identity.name,
      events: events.map((item) => ({ seq: item.seq, event: item.event })),
      seq: events.length ? events[events.length - 1].seq : since,
    }
    if (events.length) {
      res.on('finish', () => {
        for (const item of events) this.markDelivered(item.event)
      })
    }
    jsonReply(res, 200, payload)
  }

  waitForOutbox(wait) {
    return new Promise((resolve) => {
      const waiter = { cancel: null }
      const timer = setTimeout(() => {
        this.pollWaiters.delete(waiter)
        resolve()
      }, wait)
      waiter.cancel = () => {
        clearTimeout(timer)
        this.pollWaiters.delete(waiter)
        resolve()
      }
      this.pollWaiters.add(waiter)
    })
  }

  async handleFileStatus(res, id) {
    const record = this.transfers.get(id)
    if (!record || record.dir !== 'in') {
      jsonReply(res, 404, { ok: false, error: '没有这个接收任务' })
      return
    }
    const received = await fileSize(this.partPath(record))
    jsonReply(res, 200, { ok: true, received, size: record.size, state: record.state, verified: record.verified === true })
  }

  async handleFileGet(res, id, url) {
    const record = this.transfers.get(id)
    if (!record || record.dir !== 'out') {
      jsonReply(res, 404, { ok: false, error: '文件不存在' })
      return
    }
    const filePath = this.filePath(record)
    const size = await fileSize(filePath)
    if (!size) {
      jsonReply(res, 404, { ok: false, error: '暂存文件不存在' })
      return
    }
    const offset = clampNumber(url.searchParams.get('offset'), 0, 0, size)
    const wanted = clampNumber(url.searchParams.get('length'), CHUNK_SIZE, 1, CHUNK_SIZE * 4)
    if (offset >= size) {
      jsonReply(res, 416, { ok: false, error: '已经传输完毕' })
      return
    }
    const length = Math.min(wanted, size - offset)
    const buffer = Buffer.alloc(length)
    const handle = await fsp.open(filePath, 'r')
    try {
      await handle.read(buffer, 0, length, offset)
    } finally {
      await handle.close()
    }
    if (!TERMINAL_STATES.has(record.state)) {
      if (record.state === 'waiting') {
        record.state = 'sending'
        record.pauseReason = ''
      }
      if (record.state !== 'paused') {
        this.noteProgress(record, Math.max(record.transferred || 0, offset + length))
      }
      this.saveSoon()
    }
    res.writeHead(200, {
      'content-type': 'application/octet-stream',
      'cache-control': 'no-store',
      'content-length': String(length),
    })
    res.end(buffer)
  }

  async handleFilePush(req, res, id, url) {
    const record = this.transfers.get(id)
    if (!record || record.dir !== 'in') {
      jsonReply(res, 404, { ok: false, error: '没有这个接收任务' })
      return
    }
    if (record.state !== 'receiving') {
      const received = await fileSize(this.partPath(record))
      jsonReply(res, 409, {
        ok: false,
        error: record.state === 'paused' ? '接收已暂停' : '当前未在接收',
        received,
        paused: record.state === 'paused',
        state: record.state,
        verified: record.verified === true,
      })
      return
    }
    const offset = clampNumber(url.searchParams.get('offset'), 0, 0, record.size)
    const partPath = this.partPath(record)
    const actual = await fileSize(partPath)
    if (offset > actual) {
      jsonReply(res, 409, { ok: false, error: '断点不一致', received: actual, paused: false, state: record.state, verified: record.verified === true })
      return
    }
    const buffer = await readBody(req, CHUNK_SIZE * 2 + 1024 * 1024)
    if (!buffer.length) {
      jsonReply(res, 400, { ok: false, error: '空分块' })
      return
    }
    if (offset + buffer.length > record.size) {
      jsonReply(res, 400, { ok: false, error: '分块超出文件大小' })
      return
    }
    let handle
    try {
      handle = await fsp.open(partPath, 'r+')
    } catch {
      await fsp.writeFile(partPath, Buffer.alloc(0))
      handle = await fsp.open(partPath, 'r+')
    }
    try {
      await handle.write(buffer, 0, buffer.length, offset)
    } finally {
      await handle.close()
    }
    const received = Math.max(actual, offset + buffer.length)
    this.noteProgress(record, Math.min(received, record.size))
    this.saveSoon()
    jsonReply(res, 200, { ok: true, received })
    if (received >= record.size) {
      if (record.sha256) await this.finalizeIncoming(record)
      else {
        record.state = 'verifying'
        this.scheduleVerifyTimeout(record)
        this.saveSoon()
      }
    }
  }

  // ----------------------------------------------------------------- local API

  async rebindServer(port) {
    const previousPort = this.settings.port
    const wasOutbound = this.link?.role === 'outbound'
    const code = this.link?.role === 'outbound' ? this.lastCode : ''
    if (this.link) {
      this.pauseForLink()
      this.stopPoll()
      this.link = null
      this.outbox = []
      this.peerSeq = 0
    }
    if (this.server) {
      const server = this.server
      this.server = null
      for (const socket of [...this.sockets]) {
        try {
          socket.destroy()
        } catch {}
      }
      this.sockets.clear()
      await new Promise((resolve) => server.close(() => resolve()))
    }
    this.settings.port = port
    try {
      await this.startPeerServer(port)
      this.startError = null
    } catch (error) {
      this.settings.port = previousPort
      this.startError = formatError(error)
      try {
        await this.startPeerServer(previousPort)
        this.startError = null
      } catch (fallbackError) {
        this.startError = formatError(fallbackError)
      }
      throw new Error('监听端口不可用：' + formatError(error))
    }
    if (wasOutbound && code && this.settings.autoReconnect) {
      setTimeout(() => {
        if (!this.stopped) this.connect(code).catch(() => {})
      }, 400).unref?.()
    }
  }

  async updateSettings(body) {
    const previous = { ...this.settings }
    const next = { ...previous }
    if (body && Object.prototype.hasOwnProperty.call(body, 'port')) {
      next.port = clampNumber(body.port, previous.port, 0, 65_535)
    }
    if (body && Object.prototype.hasOwnProperty.call(body, 'concurrency')) {
      next.concurrency = clampNumber(body.concurrency, previous.concurrency, 1, 8)
    }
    if (body && Object.prototype.hasOwnProperty.call(body, 'autoReconnect')) {
      next.autoReconnect = body.autoReconnect === true
    }
    if (body && Object.prototype.hasOwnProperty.call(body, 'externalAddress')) {
      next.externalAddress = sanitizeExternal(body.externalAddress)
    }
    if (body && Object.prototype.hasOwnProperty.call(body, 'interfaceIp')) {
      next.interfaceIp = String(body.interfaceIp || '').trim()
    }
    let name = this.identity.name
    if (body && typeof body.name === 'string' && body.name.trim()) {
      name = body.name.trim().slice(0, 64)
    }

    if (next.port !== previous.port || !this.server) {
      await this.rebindServer(next.port)
    }
    this.settings = next
    this.identity.name = name
    this.saveSoon()
    return this.snapshot()
  }

  async resetKey() {
    if (this.link) {
      this.pauseForLink()
      this.stopPoll()
      this.link = null
      this.outbox = []
      this.peerSeq = 0
    }
    this.identity.token = randomId(9)
    this.lastCode = ''
    this.autoConnect = false
    this.startError = null
    this.saveSoon()
    return this.snapshot()
  }

  async selectPeer(peerId) {
    const id = String(peerId || '')
    if (!this.peers.has(id)) throw new Error('没有这个设备')
    if (this.link && this.link.peerId && this.link.peerId !== id) {
      throw new Error('请先断开当前连接，再查看其他设备的记录')
    }
    this.activePeerId = id
    this.saveSoon()
    return this.snapshot()
  }

  async reconnectPeer(peerId) {
    const peer = this.peers.get(String(peerId || ''))
    if (!peer) throw new Error('没有这个设备')
    if (!peer.code) throw new Error('这个设备上次是主动连入，需要对方重新连接')
    return this.connect(peer.code)
  }

  async renamePeer(peerId, name) {
    const peer = this.peers.get(String(peerId || ''))
    if (!peer) throw new Error('没有这个设备')
    const clean = String(name || '').trim().slice(0, 64)
    if (!clean) throw new Error('名称不能为空')
    peer.name = clean
    peer.renamed = true
    if (this.link && this.link.peerId === peer.id) this.link.peerName = clean
    this.saveSoon()
    return this.snapshot()
  }

  async removePeer(peerId) {
    const id = String(peerId || '')
    const peer = this.peers.get(id)
    if (!peer) throw new Error('没有这个设备')
    if (this.link && this.link.peerId === id) throw new Error('请先断开与这个设备的连接')
    for (const [transferId, record] of [...this.transfers]) {
      if (record.peerId === id) {
        if (record.dir === 'out') await this.cleanupOutgoing(record)
        else await this.cleanupIncoming(record)
        this.transfers.delete(transferId)
      }
    }
    this.peers.delete(id)
    if (this.activePeerId === id) {
      const first = this.peers.values().next().value
      this.activePeerId = first ? first.id : ''
    }
    this.saveSoon()
    return this.snapshot()
  }

  async clearHistory(peerId) {
    const peer = this.peers.get(String(peerId || ''))
    if (!peer) throw new Error('没有这个设备')
    peer.messages = []
    for (const [transferId, record] of [...this.transfers]) {
      if (record.peerId !== peer.id) continue
      if (TERMINAL_STATES.has(record.state) || record.state === 'failed') {
        if (record.dir === 'out') await this.cleanupOutgoing(record)
        else await this.cleanupIncoming(record)
        this.transfers.delete(transferId)
      }
    }
    this.saveSoon()
    return this.snapshot()
  }

  async openTarget(target, mode) {
    const clean = String(target || '')
    if (!clean) throw new Error('没有可打开的路径')
    const stat = await fsp.stat(clean).catch(() => null)
    if (!stat) throw new Error('路径不存在')
    const folder = stat.isDirectory() ? clean : path.dirname(clean)
    const platform = process.platform
    try {
      if (platform === 'win32') {
        if (mode === 'file' && stat.isFile()) {
          spawn('rundll32.exe', ['url.dll,FileProtocolHandler', clean], { detached: true, stdio: 'ignore' }).unref()
        } else if (stat.isFile()) {
          spawn('explorer.exe', ['/select,' + clean], { detached: true, stdio: 'ignore' }).unref()
        } else {
          spawn('explorer.exe', [folder], { detached: true, stdio: 'ignore' }).unref()
        }
      } else if (platform === 'darwin') {
        if (mode === 'file' && stat.isFile()) spawn('open', [clean], { detached: true, stdio: 'ignore' }).unref()
        else if (stat.isFile()) spawn('open', ['-R', clean], { detached: true, stdio: 'ignore' }).unref()
        else spawn('open', [folder], { detached: true, stdio: 'ignore' }).unref()
      } else {
        if (mode === 'file' && stat.isFile()) spawn('xdg-open', [clean], { detached: true, stdio: 'ignore' }).unref()
        else spawn('xdg-open', [folder], { detached: true, stdio: 'ignore' }).unref()
      }
    } catch {}
  }

  async handleLocalRequest(req, res) {
    try {
      if (!isTrustedLocalRequest(req, req.method !== 'GET' && req.method !== 'HEAD')) {
        jsonReply(res, 403, { ok: false, error: '只允许本机 DSH 页面访问' })
        return
      }
      const url = new URL(req.url || '/', 'http://local')
      if (url.pathname !== ROUTE_PREFIX && !url.pathname.startsWith(`${ROUTE_PREFIX}/`)) {
        jsonReply(res, 404, { ok: false, error: '未知路径' })
        return
      }
      const route = url.pathname.slice(ROUTE_PREFIX.length).replace(/^\/+/, '').replace(/\/+$/, '')

      if (req.method === 'GET' && (route === 'state' || route === '')) {
        jsonReply(res, 200, this.snapshot())
        return
      }

      if (req.method === 'POST') {
        if (route === 'connect') {
          const body = await readJson(req)
          jsonReply(res, 200, await this.connect(String(body.code || '')))
          return
        }
        if (route === 'reconnect') {
          const body = await readJson(req)
          jsonReply(res, 200, await this.reconnectPeer(body.peerId))
          return
        }
        if (route === 'disconnect') {
          jsonReply(res, 200, await this.disconnect())
          return
        }
        if (route === 'settings') {
          const body = await readJson(req)
          jsonReply(res, 200, await this.updateSettings(body))
          return
        }
        if (route === 'reset-key') {
          jsonReply(res, 200, await this.resetKey())
          return
        }
        if (route === 'select') {
          const body = await readJson(req)
          jsonReply(res, 200, await this.selectPeer(body.peerId))
          return
        }
        if (route === 'read') {
          const body = await readJson(req)
          this.markPeerRead(body.peerId)
          jsonReply(res, 200, { ok: true })
          return
        }
        if (route === 'send') {
          const body = await readJson(req)
          const records = await this.sendPaths(body.paths)
          jsonReply(res, 200, { ok: true, transfers: records.map((item) => this.serializeTransfer(item)) })
          return
        }
        if (route === 'pick-files') {
          const files = await pickFilesWithSystem()
          const list = []
          for (const file of files) {
            const stat = await fsp.stat(file).catch(() => null)
            if (!stat || !stat.isFile() || stat.size <= 0) continue
            list.push({ path: file, name: path.basename(file), size: stat.size })
          }
          jsonReply(res, 200, { ok: true, files: list })
          return
        }
        if (route === 'upload') {
          const uploadName = url.searchParams.get('name') || 'file'
          const declared = Number(url.searchParams.get('size'))
          const size = Number.isFinite(declared) && declared >= 0 ? declared : -1
          if (size > this.config.maxFileSize) throw new Error('文件超过允许的大小')
          const record = await this.stageUpload(req, uploadName, size)
          jsonReply(res, 200, { ok: true, transfer: this.serializeTransfer(record) })
          return
        }
        if (route === 'accept') {
          const body = await readJson(req)
          await this.acceptTransfer(body.id, body.folder)
          jsonReply(res, 200, this.snapshot())
          return
        }
        if (route === 'accept-batch') {
          const body = await readJson(req)
          await this.acceptBatch(body.ids, body.folder)
          jsonReply(res, 200, this.snapshot())
          return
        }
        if (route === 'decline') {
          const body = await readJson(req)
          await this.declineTransfer(body.id)
          jsonReply(res, 200, this.snapshot())
          return
        }
        if (route === 'decline-batch') {
          const body = await readJson(req)
          await this.declineBatch(body.ids)
          jsonReply(res, 200, this.snapshot())
          return
        }
        if (route === 'pause') {
          const body = await readJson(req)
          await this.pauseTransfer(body.id)
          jsonReply(res, 200, this.snapshot())
          return
        }
        if (route === 'resume') {
          const body = await readJson(req)
          await this.resumeTransfer(body.id)
          jsonReply(res, 200, this.snapshot())
          return
        }
        if (route === 'retry') {
          const body = await readJson(req)
          await this.retryTransfer(body.id)
          jsonReply(res, 200, this.snapshot())
          return
        }
        if (route === 'cancel') {
          const body = await readJson(req)
          await this.cancelTransfer(body.id)
          jsonReply(res, 200, this.snapshot())
          return
        }
        if (route === 'message') {
          const body = await readJson(req)
          this.sendMessage(body.text)
          jsonReply(res, 200, this.snapshot())
          return
        }
        if (route === 'peers/rename') {
          const body = await readJson(req)
          jsonReply(res, 200, await this.renamePeer(body.peerId, body.name))
          return
        }
        if (route === 'peers/remove') {
          const body = await readJson(req)
          jsonReply(res, 200, await this.removePeer(body.peerId))
          return
        }
        if (route === 'history/clear') {
          const body = await readJson(req)
          jsonReply(res, 200, await this.clearHistory(body.peerId))
          return
        }
        if (route === 'open') {
          const body = await readJson(req)
          await this.openTarget(body.path, body.mode === 'file' ? 'file' : 'folder')
          jsonReply(res, 200, { ok: true })
          return
        }
      }

      jsonReply(res, 404, { ok: false, error: '未知接口' })
    } catch (error) {
      jsonReply(res, 400, { ok: false, error: formatError(error) })
    }
  }
}

/**
 * Host entry: mount the listener and the local Web routes for the panel.
 */
export function apply(ctx, config) {
  const bridge = new LanBridge(config && typeof config === 'object' ? config : {})

  ctx.effect(() => {
    bridge.start().catch((error) => {
      console.error('[dsh-device-transfer] 启动失败:', formatError(error))
    })
    return () => {
      bridge.stop().catch(() => {})
    }
  }, 'dsh-device-transfer: listener')

  // The panel's routes live on the DSH Web server, so they are mounted only
  // when that service exists (a headless profile simply keeps the listener).
  ctx.inject(['webServer'], (webCtx) => {
    const disposeRoute = webCtx.webServer.register({
      kind: 'prefix',
      path: ROUTE_PREFIX,
      handler: (req, res) => {
        bridge.handleLocalRequest(req, res).catch((error) => {
          jsonReply(res, 500, { ok: false, error: formatError(error) })
        })
      },
    })
    return () => {
      try {
        disposeRoute()
      } catch {}
    }
  })
}