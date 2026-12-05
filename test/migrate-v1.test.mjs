/**
 * Upgrade test: a 0.1.x state.json is migrated into the v2 per-device layout
 * without losing identity, chat messages, transfer records or unfinished tasks,
 * and the legacy peer is adopted by the real peer once it connects.
 */
import assert from 'node:assert/strict'
import fsp from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { pathToFileURL } from 'node:url'

const entry = process.env.LAN_BRIDGE_ENTRY
  ? pathToFileURL(path.resolve(process.env.LAN_BRIDGE_ENTRY)).href
  : new URL('../index.js', import.meta.url).href
const { LanBridge } = await import(entry)

const root = await fsp.mkdtemp(path.join(os.tmpdir(), 'lan-bridge-v1-'))
const dir = path.join(root, 'a')
const outDir = path.join(dir, 'outgoing')
const inDir = path.join(dir, 'incoming')
await fsp.mkdir(outDir, { recursive: true })
await fsp.mkdir(inDir, { recursive: true })
await fsp.writeFile(path.join(outDir, 'oldout'), Buffer.alloc(10, 1))
await fsp.writeFile(path.join(inDir, 'oldin.part'), Buffer.alloc(10, 2))
const identity = { id: 'legacyId123', token: 'legacytoken9', name: '旧机器' }
await fsp.writeFile(
  path.join(dir, 'state.json'),
  JSON.stringify({
    identity,
    lastCode: '192.168.0.5:47822#legacytoken9',
    seq: 5,
    messages: [{ id: 'oldm', from: 'me', text: '旧消息', at: Date.now() - 1000 }],
    transfers: [
      { id: 'oldout', dir: 'out', name: '旧文件.txt', size: 10, transferred: 4, state: 'paused', createdAt: Date.now() - 2000, updatedAt: Date.now() - 1000 },
      { id: 'oldin', dir: 'in', name: '收过的.txt', size: 10, transferred: 10, state: 'saved', savedPath: path.join(root, '收过的.txt'), createdAt: Date.now() - 3000, updatedAt: Date.now() - 2000 },
    ],
  }),
  'utf8',
)

const a = new LanBridge({ dataDir: dir, port: 0, autoReconnect: false })
await a.start()
try {
  assert.equal(a.identity.id, identity.id)
  assert.equal(a.identity.token, identity.token)
  assert.equal(a.identity.name, identity.name)
  const legacy = a.peers.get('legacy')
  assert.ok(legacy, 'legacy peer created')
  assert.equal(legacy.messages.length, 1)
  assert.equal(legacy.messages[0].text, '旧消息')
  assert.equal(a.activePeerId, 'legacy')
  const out = a.transfers.get('oldout')
  assert.equal(out.peerId, 'legacy')
  assert.equal(out.state, 'paused')
  assert.equal(out.sourcePath, path.join(outDir, 'oldout'))
  assert.equal(out.staged, true)
  assert.equal(a.transfers.get('oldin').state, 'saved')
  assert.equal(await fsp.access(path.join(inDir, 'oldin.part')).then(() => true, () => false), false, 'saved part cleaned')
  const snapshot = a.snapshot()
  assert.equal(snapshot.messages[0].text, '旧消息')
  assert.equal(snapshot.peers[0].name, '对方设备')

  const b = new LanBridge({ dataDir: path.join(root, 'b'), port: 0, autoReconnect: false })
  await b.start()
  try {
    await a.connect(b.selfCode())
    await new Promise((resolve) => setTimeout(resolve, 150))
    assert.equal(a.peers.has('legacy'), false, 'legacy peer adopted')
    const peer = a.peers.get(b.identity.id)
    assert.ok(peer)
    assert.equal(peer.messages[0].text, '旧消息')
    assert.equal(a.transfers.get('oldout').peerId, b.identity.id)
    assert.equal(a.activePeerId, b.identity.id)
  } finally {
    await b.stop()
  }

  await a.saveNow()
  const saved = JSON.parse(await fsp.readFile(path.join(dir, 'state.json'), 'utf8'))
  assert.equal(saved.version, 2)
  assert.ok(Array.isArray(saved.peers))
  assert.ok(saved.transfers.every((item) => typeof item.peerId === 'string'))

  // An empty 0.1.x state must not invent a phantom legacy device.
  const emptyDir = path.join(root, 'empty')
  await fsp.mkdir(emptyDir, { recursive: true })
  await fsp.writeFile(
    path.join(emptyDir, 'state.json'),
    JSON.stringify({ identity, lastCode: '', messages: [], transfers: [] }),
    'utf8',
  )
  const empty = new LanBridge({ dataDir: emptyDir, port: 0, autoReconnect: false })
  await empty.start()
  try {
    assert.equal(empty.peers.size, 0)
    assert.equal(empty.activePeerId, '')
    assert.equal(empty.snapshot().activePeer, null)
  } finally {
    await empty.stop()
  }
  console.log('LEGACY MIGRATION TEST PASSED')
} finally {
  await a.stop()
  await fsp.rm(root, { recursive: true, force: true }).catch(() => {})
}