/**
 * Regression test: a receiver that saved a file while no link existed must not
 * leave the sender spinning on a 409 that reports the same offset. The sender
 * learns the peer already saved the file from the status endpoint, and the
 * receiver re-delivers the pending done event after reconnecting.
 */
import assert from 'node:assert/strict'
import fsp from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import crypto from 'node:crypto'
import { pathToFileURL } from 'node:url'

const entry = process.env.LAN_BRIDGE_ENTRY
  ? pathToFileURL(path.resolve(process.env.LAN_BRIDGE_ENTRY)).href
  : new URL('../index.js', import.meta.url).href
const { LanBridge } = await import(entry)

const root = await fsp.mkdtemp(path.join(os.tmpdir(), 'lan-bridge-done-'))
const dirA = path.join(root, 'a')
const dirB = path.join(root, 'b')
const saveB = path.join(root, 'save-b')
await fsp.mkdir(saveB, { recursive: true })

async function waitFor(label, check, timeout = 25_000) {
  const started = Date.now()
  while (Date.now() - started < timeout) {
    const value = await check()
    if (value) return value
    await new Promise((resolve) => setTimeout(resolve, 40))
  }
  throw new Error('超时：' + label)
}

const source = path.join(root, '源文件.bin')
const body = crypto.randomBytes(3 * 1024 * 1024 + 17)
await fsp.writeFile(source, body)

let a = new LanBridge({ dataDir: dirA, port: 0, autoReconnect: false })
let b = new LanBridge({ dataDir: dirB, port: 0, autoReconnect: false })
await a.start()
await b.start()
let out
let incoming
try {
  await a.connect(b.selfCode())
  await waitFor('连接建立', () => a.link?.status === 'connected' && b.link?.status === 'connected')
  await a.sendPaths([source])
  out = await waitFor('发送记录', () => [...a.transfers.values()].find((item) => item.name === '源文件.bin'))
  incoming = await waitFor('接收记录', () => [...b.transfers.values()].find((item) => item.name === '源文件.bin'))
  await b.acceptTransfer(incoming.id, saveB)
  await waitFor('接收保存', () => incoming.state === 'saved', 30_000)
  await waitFor('发送完成', () => out.state === 'done', 30_000)

  // Simulate the receiver having finalised while its link was gone: the done
  // event was never delivered, and the sender still believes it is verifying.
  out.state = 'verifying'
  out.verified = false
  out.completedAt = 0
  incoming.donePending = true
  await a.saveNow()
  await b.saveNow()
  await a.stop()
  await b.stop()

  a = new LanBridge({ dataDir: dirA, port: 0, autoReconnect: false })
  b = new LanBridge({ dataDir: dirB, port: 0, autoReconnect: false })
  await a.start()
  await b.start()
  const reloadedOut = a.transfers.get(out.id)
  const reloadedIn = b.transfers.get(incoming.id)
  assert.equal(reloadedIn.state, 'saved')
  assert.equal(reloadedIn.donePending, true)

  await a.connect(b.selfCode())
  await waitFor('发送端通过状态接口完成', () => reloadedOut.state === 'done', 20_000)
  await waitFor('接收端 done 标记送达', () => reloadedIn.donePending === false, 20_000)
  assert.equal(reloadedOut.verified, true)
  assert.notEqual(reloadedOut.state, 'failed')
  console.log('DONE REPLAY / STATUS RECOVERY TEST PASSED')
} finally {
  await Promise.allSettled([a.stop(), b.stop()])
  await fsp.rm(root, { recursive: true, force: true }).catch(() => {})
}