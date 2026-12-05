/**
 * Static render test for the Web half.
 *
 * Loads client.js with a tiny React stand-in and a fake Host state, then walks
 * the full element tree (top bar, device column, chat, composer, queue) to catch
 * runtime errors in the populated rendering path. It is not a visual test.
 */
import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const CLIENT_DIR = process.env.CLIENT_PACKAGE_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const CLIENT = pathToFileURL(path.join(CLIENT_DIR, 'client.js')).href
const EXPECTED_ID = process.env.CLIENT_ID || 'dsh-device-transfer'
const PANEL_KEY = process.env.PANEL_KEY || 'device-transfer'

let loaded = null
let hookIndex = 0
const hookOverrides = new Map()

const React = {
  createElement(type, props, ...children) {
    const flat = children.flat(Infinity)
    return {
      type,
      key: props && props.key !== undefined ? props.key : undefined,
      props: props || {},
      children: flat,
    }
  },
  useState(initial) {
    const index = hookIndex
    hookIndex += 1
    const value = hookOverrides.has(index) ? hookOverrides.get(index) : typeof initial === 'function' ? initial() : initial
    return [value, () => {}]
  },
  useEffect() {},
  useRef(initial) {
    return { current: initial }
  },
  useMemo(factory) {
    return factory()
  },
  useSyncExternalStore(subscribe, getSnapshot) {
    try {
      subscribe(() => {})
    } catch {}
    return getSnapshot()
  },
}

const now = Date.now()
const MB = 1024 * 1024

const state = {
  ok: true,
  version: 2,
  identity: {
    name: '我的电脑',
    deviceName: '我的电脑',
    instanceId: 'self1',
    port: 47822,
    platform: 'Windows',
    listening: true,
    startError: null,
    selectedIp: '192.168.0.101',
    primaryCode: '192.168.0.101:47822#secret-token',
    codes: [{ label: '以太网', ip: '192.168.0.101', code: '192.168.0.101:47822#secret-token' }],
  },
  address: {
    fullCode: '192.168.0.101:47822#secret-token',
    selectedIp: '192.168.0.101',
    externalAddress: '',
    codes: [
      { label: '以太网', ip: '192.168.0.101', code: '192.168.0.101:47822#secret-token' },
      { label: 'Tailscale', ip: '100.64.0.8', code: '100.64.0.8:47822#secret-token' },
    ],
  },
  settings: {
    name: '我的电脑',
    port: 47822,
    boundPort: 47822,
    concurrency: 2,
    autoReconnect: true,
    externalAddress: '',
    interfaceIp: '192.168.0.101',
    maxFileSize: 8 * 1024 * MB,
  },
  link: {
    status: 'connected',
    role: 'outbound',
    peerId: 'peer1',
    peerName: '设计工作站',
    endpoint: 'http://192.168.0.108:47822',
    since: now - 60_000,
    lastSeenAt: now,
    error: null,
  },
  activePeer: {
    id: 'peer1',
    name: '设计工作站',
    endpoint: '192.168.0.108:47822',
    connected: true,
    status: 'connected',
    role: 'outbound',
    error: '',
    since: now - 60_000,
    lastSeenAt: now,
    unread: 1,
    pending: 2,
  },
  peers: [
    { id: 'peer1', name: '设计工作站', endpoint: '192.168.0.108:47822', lastConnectedAt: now, lastSeenAt: now, connected: true, unread: 1, pending: 2 },
    { id: 'peer2', name: '家里的笔记本', endpoint: '192.168.0.120:47822', lastConnectedAt: now - 86_400_000, lastSeenAt: now - 86_400_000, connected: false, unread: 0, pending: 0 },
  ],
  messages: [
    { id: 'm1', from: 'peer', text: '设计稿已更新，发你一份新的。', at: now - 300_000, delivered: false, read: true },
    { id: 'm2', from: 'me', text: '收到了，大文件也可以直接传。', at: now - 290_000, delivered: true, read: true },
    { id: 'm3', from: 'peer', text: '这条还没读。', at: now - 10_000, delivered: false, read: false },
  ],
  transfers: [
    { id: 't1', dir: 'out', name: '演示视频.mp4', size: 1258291200, transferred: 792723456, state: 'sending', speedBps: 13000000, queued: false, verified: false, error: '', pauseReason: '', createdAt: now - 120_000, updatedAt: now, completedAt: 0, savedPath: '', folder: '', sha256: 'abc' },
    { id: 't2', dir: 'out', name: '项目备份.zip', size: 1288490188, transferred: 470000000, state: 'paused', speedBps: 0, queued: false, verified: false, error: '', pauseReason: 'user', createdAt: now - 200_000, updatedAt: now, completedAt: 0, savedPath: '', folder: '', sha256: 'def' },
    { id: 't3', dir: 'in', name: '截图合集.zip', size: 650000000, transferred: 120000000, state: 'failed', speedBps: 0, queued: false, verified: false, error: '传输失败 · 连接中断', pauseReason: '', createdAt: now - 300_000, updatedAt: now, completedAt: 0, savedPath: '', folder: 'C:\\Users\\Admin\\Downloads', sha256: 'ghi' },
    { id: 't4', dir: 'in', name: '界面设计说明.pdf', size: 3984588, transferred: 0, state: 'offered', speedBps: 0, queued: false, verified: false, error: '', pauseReason: '', createdAt: now - 20_000, updatedAt: now, completedAt: 0, savedPath: '', folder: '', sha256: 'jkl' },
    { id: 't5', dir: 'in', name: '项目素材.zip', size: 134217728, transferred: 0, state: 'offered', speedBps: 0, queued: false, verified: false, error: '', pauseReason: '', createdAt: now - 15_000, updatedAt: now, completedAt: 0, savedPath: '', folder: '', sha256: 'mno' },
    { id: 't6', dir: 'in', name: '需求清单.txt', size: 212, transferred: 212, state: 'saved', speedBps: 0, queued: false, verified: true, error: '', pauseReason: '', createdAt: now - 900_000, updatedAt: now - 800_000, completedAt: now - 800_000, savedPath: 'C:\\Users\\Admin\\Downloads\\需求清单.txt', folder: 'C:\\Users\\Admin\\Downloads', sha256: 'pqr' },
    { id: 't7', dir: 'out', name: '接口说明.pdf', size: 2_000_000, transferred: 2_000_000, state: 'done', speedBps: 0, queued: false, verified: true, error: '', pauseReason: '', createdAt: now - 1_000_000, updatedAt: now - 900_000, completedAt: now - 900_000, savedPath: '', folder: '', sha256: 'stu' },
  ],
  stats: { active: 3, offered: 2, unread: 1, peers: 2, alert: 3 },
  dataDir: 'C:\\Users\\Admin\\.dsh-lan-bridge',
}

globalThis.window = {
  __ModuleLoader__: {
    load(definition) {
      loaded = definition
    },
  },
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
  localStorage: {
    store: new Map(),
    getItem(key) {
      return this.store.has(key) ? this.store.get(key) : null
    },
    setItem(key, value) {
      this.store.set(key, String(value))
    },
    removeItem(key) {
      this.store.delete(key)
    },
  },
}
globalThis.document = { visibilityState: 'visible', createElement: () => ({ style: {}, select() {} }), body: { appendChild() {}, removeChild() {} } }
Object.defineProperty(globalThis, 'navigator', {
  configurable: true,
  value: { clipboard: { writeText: async () => {} } },
})
globalThis.fetch = async (url) => {
  if (String(url).includes('/state')) return { ok: true, json: async () => state }
  return { ok: true, json: async () => ({ ok: true }) }
}
globalThis.XMLHttpRequest = class {
  open() {}
  send() {}
  set onload(value) {}
}

await import(CLIENT)
assert.ok(loaded && typeof loaded.factory === 'function', 'module factory registered')
assert.equal(loaded.id, EXPECTED_ID)

const moduleExports = loaded.factory((name) => {
  if (name === 'react') return React
  throw new Error('unexpected require: ' + name)
})
assert.deepEqual(moduleExports.inject, ['slots', 'locale', 'layout', 'uiWorkspace'])

const registrations = new Map()
const effects = []
const ctx = {
  effect(fn) {
    effects.push(fn())
    return () => {}
  },
  on() {
    return () => {}
  },
  emit() {},
  locale: {
    register() {
      return () => {}
    },
    bind() {
      return (key) => key
    },
    getLocale() {
      return { active: 'zh' }
    },
  },
  slots: {
    inject(key, callback) {
      callback()
    },
    register(options, component) {
      registrations.set(options.name + ':' + (options.key || options.id), { options, component })
      return () => {}
    },
  },
  layout: { selectPanel() {} },
  uiWorkspace: { pickDirectory: async () => null },
}

moduleExports.apply(ctx)

// Wait for the fake Host state to arrive in the module store.
await new Promise((resolve) => setTimeout(resolve, 100))
await new Promise((resolve) => setTimeout(resolve, 100))

function renderNode(node, depth = 0) {
  if (depth > 200) throw new Error('render recursion too deep')
  if (node === null || node === undefined || node === false || node === true) return null
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map((item) => renderNode(item, depth + 1))
  if (typeof node.type === 'function') {
    const props = { ...node.props, children: node.children.length === 1 ? node.children[0] : node.children }
    return renderNode(node.type(props), depth + 1)
  }
  return {
    type: node.type,
    props: node.props,
    children: node.children.map((item) => renderNode(item, depth + 1)),
  }
}

function collectHostNodes(node, out = []) {
  if (!node) return out
  if (Array.isArray(node)) {
    for (const item of node) collectHostNodes(item, out)
    return out
  }
  if (typeof node !== 'object') return out
  out.push(node)
  for (const child of node.children || []) collectHostNodes(child, out)
  return out
}

const main = registrations.get('main:' + PANEL_KEY)
assert.ok(main, 'main panel registered')
hookIndex = 0
const pageTree = renderNode(React.createElement(main.component))
const hostNodes = collectHostNodes(pageTree)
assert.ok(hostNodes.length > 200, 'rendered a populated page tree')
const classes = new Set()
for (const node of hostNodes) for (const cls of String(node.props.className || '').split(/\s+/)) if (cls) classes.add(cls)
for (const expected of ['lb-topbar', 'lb-left', 'lb-center', 'lb-right', 'lb-filecard', 'lb-task', 'lb-composer', 'lb-tabs']) {
  assert.ok(classes.has(expected), 'missing layout class: ' + expected)
}
const rootOf = (nodes) => nodes.find((node) => String(node.props.className || '').split(/\s+/).includes('lb-app'))
const firstRoot = rootOf(hostNodes)
assert.ok(firstRoot, 'root app node rendered')
assert.ok(firstRoot.props.className.includes('is-narrow'), 'initial narrow estimate should close the drawer')
assert.ok(!firstRoot.props.className.includes('is-stacked'), 'initial estimate should not stack at 980px')
const text = hostNodes
  .flatMap((node) => (node.children || []))
  .filter((child) => typeof child === 'string')
assert.ok(text.length > 20, 'expected visible labels')

const sidebar = registrations.get('sidebar.panellist:' + PANEL_KEY)
assert.ok(sidebar, 'sidebar icon registered')
hookIndex = 0
const iconTree = renderNode(React.createElement(sidebar.component, { size: 18, active: false }))
assert.equal(iconTree.type, 'svg')
const iconChildren = iconTree.children || []
assert.ok(iconChildren.some((child) => child && child.type === 'g'), 'unread badge rendered')

// Narrow/stacked layout via the measured panel width (first page useState).
hookOverrides.set(0, 600)
hookIndex = 0
const narrowTree = renderNode(React.createElement(main.component))
const narrowNodes = collectHostNodes(narrowTree)
const narrowRoot = rootOf(narrowNodes)
assert.ok(narrowRoot, 'narrow root rendered')
assert.ok(narrowRoot.props.className.includes('is-narrow'), 'measured narrow width uses drawer')
assert.ok(narrowRoot.props.className.includes('is-small'), 'measured 600px hides top-bar labels')
assert.ok(narrowRoot.props.className.includes('is-stacked'), 'measured 600px stacks columns')
hookOverrides.delete(0)

// Wide layout via the measured panel width.
hookOverrides.set(0, 1400)
hookIndex = 0
const wideTree = renderNode(React.createElement(main.component))
const wideNodes = collectHostNodes(wideTree)
const wideRoot = rootOf(wideNodes)
assert.ok(wideRoot, 'wide root rendered')
assert.ok(wideRoot.props.className.includes('is-wide'), 'measured wide width keeps the queue column')
assert.ok(!wideRoot.props.className.includes('is-stacked'), 'wide layout must not stack')
hookOverrides.delete(0)

// Settings form, pending attachments, peer menu/rename/remove, history tab.
hookOverrides.set(0, 950)
hookOverrides.set(7, 'history')
hookOverrides.set(8, true)
hookOverrides.set(9, { name: '我的电脑', port: '47822', concurrency: '2', autoReconnect: true, externalAddress: '' })
hookOverrides.set(11, [
  { key: 'a1', name: '演示视频.mp4', size: 1_258_291_200, path: 'C:\\media\\演示视频.mp4', progress: 0 },
  { key: 'a2', name: '项目素材.zip', size: 134_217_728, path: 'C:\\media\\项目素材.zip', progress: 0.42 },
])
hookOverrides.set(12, { t4: false })
hookOverrides.set(15, 'peer2')
hookOverrides.set(16, 'peer2')
hookOverrides.set(17, 'peer2')
hookOverrides.set(18, 'remove')
hookOverrides.set(21, '家里的笔记本')
hookIndex = 0
const richTree = renderNode(React.createElement(main.component))
const richNodes = collectHostNodes(richTree)
const richClasses = new Set()
for (const node of richNodes) for (const cls of String(node.props.className || '').split(/\s+/)) if (cls) richClasses.add(cls)
for (const expected of ['lb-form', 'lb-attach-chip', 'lb-peer-menu', 'lb-peer-confirm', 'lb-switch', 'lb-filecard']) {
  assert.ok(richClasses.has(expected), 'missing rich class: ' + expected)
}
for (const key of [...hookOverrides.keys()]) hookOverrides.delete(key)

// Pending tab and the clear-records confirmation bar.
hookOverrides.set(7, 'pending')
hookOverrides.set(18, 'clear')
hookIndex = 0
const pendingTree = renderNode(React.createElement(main.component))
const pendingClasses = new Set()
for (const node of collectHostNodes(pendingTree)) for (const cls of String(node.props.className || '').split(/\s+/)) if (cls) pendingClasses.add(cls)
assert.ok(pendingClasses.has('lb-inline-confirm'), 'missing clear confirmation')
assert.ok(pendingClasses.has('lb-filecard'), 'missing offered file card')
for (const key of [...hookOverrides.keys()]) hookOverrides.delete(key)

for (const cleanup of effects) {
  try {
    if (typeof cleanup === 'function') cleanup()
  } catch {}
}

console.log('CLIENT RENDER TEST PASSED')
console.log(`host nodes: ${hostNodes.length}, classes: ${classes.size}, text nodes: ${text.length}`)