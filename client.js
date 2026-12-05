/**
 * dsh-device-transfer — Web half.
 *
 * Registers one global sidebar panel icon and the full-page panel that drives
 * the Host half through the local routes under /_dsh/dsh-device-transfer/.
 *
 * Layout: a top bar (title, link state, queue toggle, settings, back), a left
 * column for the device address / new connection / recent devices / in-page
 * settings, the centre column for chat and file messages with the composer
 * fixed at the bottom, and a right transfer queue that becomes a toggled
 * drawer on narrow windows.
 */
window.__ModuleLoader__.load({
  id: 'dsh-device-transfer',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const PANEL_ID = 'device-transfer'
    const NS = 'dsh-device-transfer'
    const ROUTE = '/_dsh/dsh-device-transfer'

    const zh = {
      nav: '设备互传',
      title: '设备互传',
      subtitle: '文件与消息，直接送达',
      back: '返回对话',
      queue: '传输队列',
      queueTitle: '传输队列',
      settings: '设置',
      statusConnected: '已连接',
      statusConnecting: '重连中…',
      statusDisconnected: '已断开',
      statusError: '连接失败',
      statusIdle: '未连接',
      disconnect: '断开连接',
      loading: '正在读取…',
      linkLost: '线路中断，正在自动重连',
      singleLink: '单条线路 · 双向收发',
      offlineHistory: '离线 · 查看历史记录',
      chatIdleHint: '粘贴地址码或选择最近设备',
      deviceTitle: '本机设备',
      listeningOk: '监听正常',
      listeningError: '监听异常',
      nic: '网卡',
      copy: '复制地址码',
      copied: '已复制',
      copyFailed: '复制失败，请手动选中地址码',
      showKey: '显示密钥',
      hideKey: '隐藏密钥',
      addressHint: '地址码包含连接密钥，请只发给信任的人。',
      externalNote: '对外地址',
      connectTitle: '连接新设备',
      connPlaceholder: '粘贴对方的地址码',
      connect: '连接',
      connecting: '连接中…',
      connectHint: '两台机器能互相访问到对方地址即可：同一局域网、不同子网、VPN 都行。',
      recentTitle: '最近设备',
      recentEmpty: '连接过的设备会出现在这里',
      reconnect: '重连',
      rename: '重命名',
      remove: '移除',
      more: '更多操作',
      save: '保存',
      cancel: '取消',
      close: '关闭',
      lastConnected: '上次连接 {time}',
      neverConnected: '尚未连接',
      unknownAddress: '地址未知',
      activeNow: '当前连接',
      settingsTitle: '连接设置',
      deviceName: '设备名称',
      portLabel: '监听端口',
      concurrencyLabel: '并发传输',
      autoReconnectLabel: '自动重连',
      autoReconnectHint: '线路意外中断后自动重连，并按断点继续未完成任务。',
      externalAddressLabel: '对外地址',
      externalPlaceholder: '可选：公网 IP / 域名',
      saveSettings: '保存设置',
      saved: '已保存',
      resetKey: '重置密钥',
      resetKeyHint: '重置后，对方需要重新获取你的地址码。',
      resetConfirm: '确认重置密钥？',
      resetConfirmHint: '当前连接会断开，已保存的传输任务保留。',
      confirm: '确认',
      dismiss: '取消',
      footerNet: '直连 / VPN / 端口映射',
      footerSecurity: 'HTTP · 密钥鉴权 · 未加密',
      chatEmptyNoPeerTitle: '连接一台设备',
      chatEmptyNoPeer: '在左侧粘贴对方的地址码，或从最近设备里点「重连」。',
      chatEmptyTitle: '还没有消息',
      chatEmpty: '发一条消息，或拖入文件开始互传。',
      chatPlaceholder: '输入消息，Enter 发送，Shift+Enter 换行',
      send: '发送',
      connectFirst: '请先连接对方',
      connectToAccept: '连接已断开，重连后再接收这个文件。',
      draftOffline: '连接后可发送；草稿会保留',
      messageInput: '消息内容',
      transferring: '正在传输',
      sentVerified: '已发送 · 校验通过',
      sentUnverified: '已发送 · 未校验',
      stateUnknown: '处理中',
      disableToView: '请先断开当前连接，再查看其他设备的记录',
      cancelConfirmHint: '取消后会删除这个任务的断点数据。',
      confirmCancel: '确认取消',
      keepTransfer: '保留',
      portChangeHint: '修改端口会断开当前线路，对方需要重新获取地址码。',
      composerHint: 'Enter 发送 · Shift+Enter 换行',
      recordsSaved: '聊天与传输记录自动保存，重启后仍可查看',
      messagePending: '待发送',
      delivered: '已送达',
      offerTitle: '对方发来 {count} 个文件',
      offerHint: '接收前，由你选择保存文件夹',
      acceptChoose: '接收并选择目录',
      decline: '拒绝',
      selectAll: '全选',
      receivedVerified: '已接收 · 校验通过',
      receivedUnverified: '已接收 · 未校验',
      openFile: '打开文件',
      openFolder: '所在文件夹',
      sentDir: '发送',
      pendingTitle: '待发送 {count} 个文件',
      sendFiles: '发送文件',
      chooseFiles: '选择文件',
      dropHint: '也可以拖入文件',
      removeFile: '移除',
      preparing: '准备中',
      queueActive: '进行中',
      queuePending: '待接收',
      queueHistory: '历史',
      currentSpeed: '当前速度',
      concurrencyInfo: '并发 {n}',
      queueEmptyActive: '没有进行中的传输',
      queueEmptyPending: '没有待接收的文件',
      queueEmptyHistory: '还没有历史记录',
      recentDone: '最近完成',
      verified: '已校验',
      receivedLabel: '已接收',
      pausedByLink: '连接中断，断点已保存',
      pausedSaved: '断点已保存',
      pausedPeer: '对方已暂停',
      waitingPeer: '等待对方接收',
      waitingChoose: '等待你选择保存位置',
      verifying: '正在校验内容',
      eta: '剩余 {time}',
      retry: '重试',
      pause: '暂停',
      resume: '继续',
      cancelAction: '取消',
      queueFoot1: '断线自动重连，按已保存的断点继续。',
      queueFoot2: '主动暂停的任务不会自动恢复。',
      stateWaiting: '等待对方接收',
      stateOffered: '待接收',
      stateSending: '发送中',
      stateReceiving: '接收中',
      statePaused: '已暂停',
      stateVerifying: '校验中',
      stateSaved: '已接收',
      stateDone: '已完成',
      stateDeclined: '已拒绝',
      stateCancelled: '已取消',
      stateFailed: '失败',
      loadError: '无法读取插件状态',
      startError: '监听端口启动失败：{error}',
      pickerUnavailable: '当前环境无法打开系统目录选择器',
      selectAtLeastOne: '至少选择一个文件',
      noPeer: '未选择设备',
      clearRecords: '清空记录',
      confirmClearTitle: '清空这个设备的聊天与传输记录？',
      confirmClearHint: '只删除聊天与传输记录（含失败任务的断点），不删除已接收的文件。',
      removePeerTitle: '移除这个设备？',
      removePeerHint: '移除最近设备与本机记录；未完成的断点会一并清理，已接收的文件保留。',
      today: '今天',
      yesterday: '昨天',
      queuedHint: '排队中，等待空闲的传输通道',
      noCodeHint: '该设备上次是主动连入，需要对方重新连接',
      portRange: '端口需在 1 到 65535 之间',
      fileTooLarge: '文件超过允许的大小',
      durationSeconds: '{n} 秒',
      durationMinutes: '{m} 分 {s} 秒',
      durationMinutesOnly: '{m} 分',
      durationHours: '{h} 小时 {m} 分',
    }

    const en = {
      nav: 'Device transfer',
      title: 'Device transfer',
      subtitle: 'Files and messages, delivered directly',
      back: 'Back to chat',
      queue: 'Transfer queue',
      queueTitle: 'Transfer queue',
      settings: 'Settings',
      statusConnected: 'Connected',
      statusConnecting: 'Reconnecting…',
      statusDisconnected: 'Disconnected',
      statusError: 'Connection failed',
      statusIdle: 'Not connected',
      disconnect: 'Disconnect',
      loading: 'Loading…',
      linkLost: 'Link lost, reconnecting automatically',
      singleLink: 'Single link · both directions',
      offlineHistory: 'Offline · browsing records',
      chatIdleHint: 'Paste a code or pick a recent device',
      deviceTitle: 'This device',
      listeningOk: 'Listening',
      listeningError: 'Listener error',
      nic: 'Interface',
      copy: 'Copy code',
      copied: 'Copied',
      copyFailed: 'Copy failed, select the code manually',
      showKey: 'Show secret',
      hideKey: 'Hide secret',
      addressHint: 'The code contains the connection secret. Share it only with people you trust.',
      externalNote: 'Public address',
      connectTitle: 'Connect a new device',
      connPlaceholder: 'Paste the peer code',
      connect: 'Connect',
      connecting: 'Connecting…',
      connectHint: 'Any address the two machines can reach works: same LAN, other subnets, or a VPN.',
      recentTitle: 'Recent devices',
      recentEmpty: 'Devices you connect to appear here',
      reconnect: 'Reconnect',
      rename: 'Rename',
      remove: 'Remove',
      more: 'More',
      save: 'Save',
      cancel: 'Cancel',
      close: 'Close',
      lastConnected: 'Last connected {time}',
      neverConnected: 'Never connected',
      unknownAddress: 'Unknown address',
      activeNow: 'Connected now',
      settingsTitle: 'Connection settings',
      deviceName: 'Device name',
      portLabel: 'Listening port',
      concurrencyLabel: 'Concurrent transfers',
      autoReconnectLabel: 'Auto reconnect',
      autoReconnectHint: 'Reconnect after an unexpected drop and resume unfinished transfers.',
      externalAddressLabel: 'Public address',
      externalPlaceholder: 'Optional: public IP / domain',
      saveSettings: 'Save settings',
      saved: 'Saved',
      resetKey: 'Reset secret',
      resetKeyHint: 'The peer has to fetch your address code again after a reset.',
      resetConfirm: 'Reset the secret?',
      resetConfirmHint: 'The current link disconnects; saved transfers are kept.',
      confirm: 'Confirm',
      dismiss: 'Cancel',
      footerNet: 'Direct / VPN / port mapping',
      footerSecurity: 'HTTP · key authentication · not encrypted',
      chatEmptyNoPeerTitle: 'Connect a device',
      chatEmptyNoPeer: 'Paste the peer code on the left, or reconnect from a recent device.',
      chatEmptyTitle: 'No messages yet',
      chatEmpty: 'Send a message or drop files here to start.',
      chatPlaceholder: 'Type a message, Enter to send, Shift+Enter for a new line',
      send: 'Send',
      connectFirst: 'Connect to a peer first',
      connectToAccept: 'The link is down; reconnect before receiving this file.',
      draftOffline: 'Draft kept until connected',
      messageInput: 'Message',
      transferring: 'Transferring',
      sentVerified: 'Sent · checksum verified',
      sentUnverified: 'Sent · not verified',
      stateUnknown: 'In progress',
      disableToView: 'Disconnect first to view another device',
      cancelConfirmHint: 'Cancelling deletes this task\u2019s checkpoint.',
      confirmCancel: 'Cancel transfer',
      keepTransfer: 'Keep',
      portChangeHint: 'Changing the port drops the current link; the peer must fetch your code again.',
      composerHint: 'Enter to send · Shift+Enter for a new line',
      recordsSaved: 'Chat and transfer records are saved automatically and survive restarts',
      messagePending: 'Pending',
      delivered: 'Delivered',
      offerTitle: 'The peer sent {count} files',
      offerHint: 'Choose the save folder before receiving',
      acceptChoose: 'Receive and choose folder',
      decline: 'Decline',
      selectAll: 'All',
      receivedVerified: 'Received · checksum verified',
      receivedUnverified: 'Received · not verified',
      openFile: 'Open file',
      openFolder: 'Folder',
      sentDir: 'Outgoing',
      pendingTitle: 'Pending files ({count})',
      sendFiles: 'Send files',
      chooseFiles: 'Choose files',
      dropHint: 'or drop files here',
      removeFile: 'Remove',
      preparing: 'Preparing',
      queueActive: 'Active',
      queuePending: 'Incoming',
      queueHistory: 'History',
      currentSpeed: 'Speed',
      concurrencyInfo: 'Parallel {n}',
      queueEmptyActive: 'No active transfers',
      queueEmptyPending: 'No incoming files',
      queueEmptyHistory: 'No history yet',
      recentDone: 'Recently finished',
      verified: 'Verified',
      receivedLabel: 'Received',
      pausedByLink: 'Link lost, checkpoint saved',
      pausedSaved: 'Checkpoint saved',
      pausedPeer: 'Paused by the peer',
      waitingPeer: 'Waiting for the peer',
      waitingChoose: 'Waiting for you to choose a folder',
      verifying: 'Verifying content',
      eta: '{time} left',
      retry: 'Retry',
      pause: 'Pause',
      resume: 'Resume',
      cancelAction: 'Cancel',
      queueFoot1: 'Reconnects automatically and resumes from the saved checkpoint.',
      queueFoot2: 'A transfer you paused stays paused.',
      stateWaiting: 'Waiting for the peer',
      stateOffered: 'Ready to receive',
      stateSending: 'Sending',
      stateReceiving: 'Receiving',
      statePaused: 'Paused',
      stateVerifying: 'Verifying',
      stateSaved: 'Received',
      stateDone: 'Done',
      stateDeclined: 'Declined',
      stateCancelled: 'Cancelled',
      stateFailed: 'Failed',
      loadError: 'Cannot read the plugin state',
      startError: 'The listening port failed to start: {error}',
      pickerUnavailable: 'This environment cannot open the system folder picker',
      selectAtLeastOne: 'Select at least one file',
      noPeer: 'No device selected',
      clearRecords: 'Clear records',
      confirmClearTitle: 'Clear this device\u2019s chat and transfer records?',
      confirmClearHint: 'Only chat and transfer records (including failed checkpoints) are deleted; received files stay on disk.',
      removePeerTitle: 'Remove this device?',
      removePeerHint: 'Removes the recent entry and local records, including unfinished checkpoints; received files stay on disk.',
      today: 'Today',
      yesterday: 'Yesterday',
      queuedHint: 'Queued, waiting for a free transfer slot',
      noCodeHint: 'This device connected to you last time, so it must reconnect',
      portRange: 'The port must be between 1 and 65535',
      fileTooLarge: 'The file exceeds the allowed size',
      durationSeconds: '{n}s',
      durationMinutes: '{m} min {s} s',
      durationMinutesOnly: '{m} min',
      durationHours: '{h} h {m} min',
    }

    // ------------------------------------------------------------------ utils

    function formatSize(bytes) {
      const value = Number(bytes) || 0
      if (value < 1024) return value + ' B'
      const units = ['KB', 'MB', 'GB', 'TB']
      let size = value / 1024
      let index = 0
      while (size >= 1024 && index < units.length - 1) {
        size /= 1024
        index += 1
      }
      return (size >= 10 ? size.toFixed(0) : size.toFixed(1)) + ' ' + units[index]
    }

    function formatClock(timestamp, locale) {
      try {
        return new Date(timestamp).toLocaleTimeString(locale === 'zh' || locale === 'zh-TW' ? 'zh-CN' : 'en-US', {
          hour: '2-digit',
          minute: '2-digit',
        })
      } catch {
        return ''
      }
    }

    function isSameDay(a, b) {
      const first = new Date(a)
      const second = new Date(b)
      return (
        first.getFullYear() === second.getFullYear() &&
        first.getMonth() === second.getMonth() &&
        first.getDate() === second.getDate()
      )
    }

    function formatDay(timestamp, t, locale) {
      const now = Date.now()
      if (isSameDay(timestamp, now)) return t('today')
      if (isSameDay(timestamp, now - 24 * 60 * 60 * 1000)) return t('yesterday')
      try {
        return new Date(timestamp).toLocaleDateString(locale === 'zh' || locale === 'zh-TW' ? 'zh-CN' : 'en-US', {
          month: 'short',
          day: 'numeric',
        })
      } catch {
        return ''
      }
    }

    function formatDuration(totalSeconds, t) {
      const seconds = Math.max(1, Math.round(Number(totalSeconds) || 1))
      if (seconds < 60) return t('durationSeconds').replace('{n}', String(seconds))
      const minutes = Math.floor(seconds / 60)
      const rest = seconds % 60
      if (minutes < 60) {
        return rest
          ? t('durationMinutes').replace('{m}', String(minutes)).replace('{s}', String(rest))
          : t('durationMinutesOnly').replace('{m}', String(minutes))
      }
      const hours = Math.floor(minutes / 60)
      return t('durationHours').replace('{h}', String(hours)).replace('{m}', String(minutes % 60))
    }

    function fileExtension(name) {
      const match = /\.([A-Za-z0-9]{1,5})$/.exec(String(name || ''))
      return match ? match[1].toUpperCase() : 'FILE'
    }

    function extensionTone(ext) {
      const value = String(ext || '').toLowerCase()
      if (['mp4', 'mov', 'mkv', 'avi', 'webm'].includes(value)) return 'blue'
      if (['zip', 'rar', '7z', 'tar', 'gz'].includes(value)) return 'amber'
      if (['pdf', 'doc', 'docx'].includes(value)) return 'rose'
      if (['txt', 'md', 'json', 'csv'].includes(value)) return 'gray'
      if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(value)) return 'green'
      if (['mp3', 'wav', 'flac'].includes(value)) return 'blue'
      return 'blue'
    }

    function percentOf(record) {
      if (!record || !record.size) return 0
      return Math.max(0, Math.min(100, Math.round(((record.transferred || 0) / record.size) * 100)))
    }

    function maskCode(code) {
      const text = String(code || '')
      const at = text.indexOf('#')
      if (at < 0) return text
      return text.slice(0, at + 1) + '••••••'
    }

    function statusKey(record) {
      if (record.state === 'waiting') return 'stateWaiting'
      if (record.state === 'offered') return 'stateOffered'
      if (record.state === 'sending') return 'stateSending'
      if (record.state === 'receiving') return 'stateReceiving'
      if (record.state === 'paused') return 'statePaused'
      if (record.state === 'verifying') return 'stateVerifying'
      if (record.state === 'saved') return 'stateSaved'
      if (record.state === 'done') return 'stateDone'
      if (record.state === 'declined') return 'stateDeclined'
      if (record.state === 'cancelled') return 'stateCancelled'
      if (record.state === 'failed') return 'stateFailed'
      return 'stateUnknown'
    }

    function statusTone(record) {
      if (record.state === 'sending' || record.state === 'receiving' || record.state === 'verifying') return 'is-active'
      if (record.state === 'saved' || record.state === 'done') return 'is-done'
      if (record.state === 'paused') return 'is-warn'
      if (record.state === 'failed') return 'is-error'
      if (record.state === 'offered') return 'is-warn'
      return 'is-idle'
    }

    function isActiveRecord(record) {
      return ['waiting', 'sending', 'receiving', 'paused', 'verifying'].includes(record.state)
    }

    function detailText(record, t) {
      if (record.state === 'sending' || record.state === 'receiving') {
        if (record.queued) return t('queuedHint')
        if (record.speedBps > 0) {
          const remaining = Math.max(1, (record.size - record.transferred) / record.speedBps)
          return formatSize(record.speedBps) + '/s · ' + t('eta').replace('{time}', formatDuration(remaining, t))
        }
        if (record.pauseReason === 'peer') return t('pausedPeer')
        return t('transferring')
      }
      if (record.state === 'paused') {
        if (record.pauseReason === 'link') return t('pausedByLink')
        if (record.pauseReason === 'peer') return t('pausedPeer')
        return t('pausedSaved')
      }
      if (record.state === 'waiting') return t('waitingPeer')
      if (record.state === 'offered') return t('waitingChoose')
      if (record.state === 'verifying') return t('verifying')
      if (record.state === 'failed') return record.error || t('stateFailed')
      if (record.state === 'done') return t(record.verified ? 'sentVerified' : 'sentUnverified')
      if (record.state === 'saved') return t(record.verified ? 'receivedVerified' : 'receivedUnverified')
      return ''
    }

    // ------------------------------------------------------------------ icons

    function Svg({ size = 16, children, className }) {
      return h(
        'svg',
        {
          className,
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.7,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        children,
      )
    }

    const Icons = {
      device: (props) =>
        h(
          Svg,
          props,
          h('rect', { x: 3, y: 4.5, width: 18, height: 12, rx: 2 }),
          h('path', { d: 'M9 20h6M12 16.5V20' }),
        ),
      monitor: (props) =>
        h(Svg, props, h('rect', { x: 2.5, y: 4, width: 19, height: 13, rx: 2 }), h('path', { d: 'M8.5 21h7M12 17v4' })),
      link: (props) =>
        h(
          Svg,
          props,
          h('path', { d: 'M10 13a4.5 4.5 0 0 0 6.4 0l2.1-2.1a4.5 4.5 0 0 0-6.4-6.4L10.8 5.8' }),
          h('path', { d: 'M14 11a4.5 4.5 0 0 0-6.4 0l-2.1 2.1a4.5 4.5 0 0 0 6.4 6.4l1.3-1.3' }),
        ),
      copy: (props) => h(Svg, props, h('rect', { x: 9, y: 9, width: 11, height: 11, rx: 2 }), h('path', { d: 'M5 15V5.5A1.5 1.5 0 0 1 6.5 4H15' })),
      eye: (props) => h(Svg, props, h('path', { d: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z' }), h('circle', { cx: 12, cy: 12, r: 2.6 })),
      eyeOff: (props) =>
        h(
          Svg,
          props,
          h('path', { d: 'M4 4l16 16' }),
          h('path', { d: 'M9.6 5.9A9.8 9.8 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.4 3.3' }),
          h('path', { d: 'M6.2 8.2A16.6 16.6 0 0 0 2.5 12S6 18.5 12 18.5a9.7 9.7 0 0 0 4-1' }),
        ),
      gear: (props) =>
        h(
          Svg,
          props,
          h('circle', { cx: 12, cy: 12, r: 3.2 }),
          h('path', { d: 'M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15 4.6a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9v.09a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1Z' }),
        ),
      back: (props) => h(Svg, props, h('path', { d: 'M10.5 5 3.5 12l7 7' }), h('path', { d: 'M3.5 12H21' })),
      queue: (props) =>
        h(
          Svg,
          props,
          h('path', { d: 'M4 6h16M4 12h16M4 18h10' }),
          h('circle', { cx: 19, cy: 18, r: 2.2 }),
          h('path', { d: 'M19 16.2v1.8l1.2.8' }),
        ),
      close: (props) => h(Svg, props, h('path', { d: 'M5 5l14 14M19 5 5 19' })),
      chevron: (props) => h(Svg, props, h('path', { d: 'M6 9.5 12 15l6-5.5' })),
      plus: (props) => h(Svg, props, h('path', { d: 'M12 5v14M5 12h14' })),
      paperclip: (props) =>
        h(Svg, props, h('path', { d: 'M20 11.5 11.7 19.8a5 5 0 0 1-7-7l8.7-8.7a3.3 3.3 0 0 1 4.7 4.7l-8.4 8.4a1.7 1.7 0 0 1-2.4-2.4l7.6-7.6' })),
      send: (props) => h(Svg, props, h('path', { d: 'M21 3 10.5 13.5' }), h('path', { d: 'M21 3 14 21l-3.5-7.5L3 10Z' })),
      clock: (props) => h(Svg, props, h('circle', { cx: 12, cy: 12, r: 8.5 }), h('path', { d: 'M12 7.5V12l3 2' })),
      trash: (props) =>
        h(
          Svg,
          props,
          h('path', { d: 'M4 7h16M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7' }),
          h('path', { d: 'M6.5 7l.8 12a1.5 1.5 0 0 0 1.5 1.4h6.4a1.5 1.5 0 0 0 1.5-1.4L17.5 7' }),
          h('path', { d: 'M10 11v5M14 11v5' }),
        ),
      pause: (props) => h(Svg, props, h('rect', { x: 7, y: 5, width: 3.4, height: 14, rx: 1 }), h('rect', { x: 13.6, y: 5, width: 3.4, height: 14, rx: 1 })),
      play: (props) => h(Svg, props, h('path', { d: 'M8 5.5 19 12 8 18.5Z' })),
      retry: (props) => h(Svg, props, h('path', { d: 'M20 7v5h-5' }), h('path', { d: 'M19.2 12a7.5 7.5 0 1 1-2.3-5.4L20 9.8' })),
      check: (props) => h(Svg, props, h('path', { d: 'M4.5 12.5 9.5 17.5 20 6.5' })),
      shield: (props) =>
        h(
          Svg,
          props,
          h('path', { d: 'M12 3 4.5 6v5.5c0 4.6 3 7.7 7.5 9.5 4.5-1.8 7.5-4.9 7.5-9.5V6Z' }),
          h('path', { d: 'M8.7 12.2 11 14.5l4.4-4.4' }),
        ),
      folder: (props) => h(Svg, props, h('path', { d: 'M3.5 7.5A1.5 1.5 0 0 1 5 6h4l2 2h8a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5Z' })),
      file: (props) =>
        h(
          Svg,
          props,
          h('path', { d: 'M6 3.5h8l4 4V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20Z' }),
          h('path', { d: 'M14 3.5v4h4' }),
        ),
      download: (props) => h(Svg, props, h('path', { d: 'M12 4v10.5' }), h('path', { d: 'm7.5 10 4.5 4.5 4.5-4.5' }), h('path', { d: 'M5 19.5h14' })),
      upload: (props) => h(Svg, props, h('path', { d: 'M12 20V9.5' }), h('path', { d: 'm7.5 14 4.5-4.5 4.5 4.5' }), h('path', { d: 'M5 4.5h14' })),
      bolt: (props) => h(Svg, props, h('path', { d: 'M13 2.5 5 13h6l-1 8.5L18 11h-6Z' })),
      swap: (props) => h(Svg, props, h('path', { d: 'M4 8h13' }), h('path', { d: 'm14 4.5 3.5 3.5L14 11.5' }), h('path', { d: 'M20 16H7' }), h('path', { d: 'm10 12.5-3.5 3.5L10 19.5' })),
      more: (props) => h(Svg, props, h('circle', { cx: 5.5, cy: 12, r: 1.1, fill: 'currentColor', stroke: 'none' }), h('circle', { cx: 12, cy: 12, r: 1.1, fill: 'currentColor', stroke: 'none' }), h('circle', { cx: 18.5, cy: 12, r: 1.1, fill: 'currentColor', stroke: 'none' })),
      wifi: (props) => h(Svg, props, h('path', { d: 'M3.5 9a12.5 12.5 0 0 1 17 0' }), h('path', { d: 'M6.8 12.4a7.6 7.6 0 0 1 10.4 0' }), h('path', { d: 'M10 15.7a2.7 2.7 0 0 1 4 0' }), h('circle', { cx: 12, cy: 19, r: 0.8, fill: 'currentColor', stroke: 'none' })),
      inbox: (props) =>
        h(
          Svg,
          props,
          h('path', { d: 'M3.5 13.5 6 5.5h12l2.5 8' }),
          h('path', { d: 'M3.5 13.5H8l1.3 2.4h5.4l1.3-2.4h4.5v5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5Z' }),
        ),
    }

    function FileTile({ name, size }) {
      const ext = fileExtension(name)
      return h(
        'span',
        { className: 'lb-filetile lb-tone-' + extensionTone(ext), style: size ? { width: size, height: size } : undefined },
        h('span', { className: 'lb-filetile-ext' }, ext.slice(0, 4)),
      )
    }

    // ------------------------------------------------------------------ store

    const store = {
      snapshot: { state: null, failure: false },
      listeners: new Set(),
      current: null,
      failure: false,
      started: false,
      timer: null,
      fastCount: 0,
      inflight: null,
      subscribe: (listener) => {
        store.listeners.add(listener)
        return () => store.listeners.delete(listener)
      },
      getSnapshot: () => store.snapshot,
      emit() {
        store.snapshot = { state: store.current, failure: store.failure }
        for (const listener of [...store.listeners]) {
          try {
            listener()
          } catch {}
        }
      },
      fetchNow() {
        if (store.inflight) return store.inflight
        store.inflight = (async () => {
          try {
            const response = await fetch(ROUTE + '/state', { cache: 'no-store' })
            const data = await response.json().catch(() => null)
            if (data && data.ok) {
              store.current = data
              store.failure = false
            } else {
              store.failure = true
            }
          } catch {
            store.failure = true
          } finally {
            store.inflight = null
            store.emit()
          }
        })()
        return store.inflight
      },
      schedule(delay) {
        if (store.timer) clearTimeout(store.timer)
        store.timer = null
        if (!store.started) return
        store.timer = setTimeout(async () => {
          store.timer = null
          await store.fetchNow()
          store.schedule(store.fastCount ? 600 : 2500)
        }, delay)
      },
      start() {
        if (store.started) return
        store.started = true
        store.schedule(0)
      },
      stop() {
        store.started = false
        if (store.timer) clearTimeout(store.timer)
        store.timer = null
      },
      addFast() {
        store.fastCount += 1
        store.schedule(0)
      },
      removeFast() {
        store.fastCount = Math.max(0, store.fastCount - 1)
        store.schedule(store.fastCount ? 600 : 2500)
      },
      refresh() {
        return store.fetchNow()
      },
    }

    function useBridge() {
      return React.useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
    }

    function usePanelWidth(ref) {
      const [width, setWidth] = React.useState(() => {
        if (typeof window === 'undefined') return 1280
        // The panel lives inside the DSH centre column, not the whole window:
        // subtract a typical expanded sidebar so the first paint already uses
        // the panel-scale breakpoints. The ResizeObserver corrects this.
        return Math.max(320, (window.innerWidth || 1280) - 300)
      })
      React.useEffect(() => {
        const element = ref.current
        if (!element) return undefined
        if (typeof ResizeObserver === 'undefined') {
          const onResize = () => {
            const next = element.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1280)
            if (next > 0) setWidth(next)
          }
          onResize()
          window.addEventListener('resize', onResize)
          return () => window.removeEventListener('resize', onResize)
        }
        const observer = new ResizeObserver((entries) => {
          const entry = entries[0]
          const next = entry && entry.contentRect ? entry.contentRect.width : element.clientWidth
          if (next > 0) setWidth(next)
        })
        observer.observe(element)
        return () => observer.disconnect()
      }, [ref])
      return width
    }

    function postJson(path, body) {
      return fetch(ROUTE + path, {
        method: 'POST',
        headers: body === undefined ? {} : { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      }).then(async (response) => {
        const data = await response.json().catch(() => ({}))
        if (!response.ok || data.ok === false) throw new Error(data.error || 'HTTP ' + response.status)
        return data
      })
    }

    function uploadFile(file, onProgress) {
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        xhr.open('POST', ROUTE + '/upload?name=' + encodeURIComponent(file.name) + '&size=' + file.size)
        xhr.responseType = 'text'
        if (xhr.upload) {
          xhr.upload.onprogress = (event) => {
            if (event.lengthComputable && event.total > 0) onProgress(event.loaded / event.total)
          }
        }
        xhr.onload = () => {
          let data = null
          try {
            data = JSON.parse(xhr.responseText)
          } catch {}
          if (xhr.status >= 200 && xhr.status < 300 && data && data.ok) resolve(data)
          else reject(new Error((data && data.error) || 'HTTP ' + xhr.status))
        }
        xhr.onerror = () => reject(new Error('上传失败'))
        xhr.onabort = () => reject(new Error('上传已取消'))
        xhr.send(file)
      })
    }

    function draftStorageKey(peerId) {
      return 'dsh-lan-bridge:draft:' + String(peerId || '')
    }

    function loadDraft(peerId) {
      try {
        return peerId ? window.localStorage.getItem(draftStorageKey(peerId)) || '' : ''
      } catch {
        return ''
      }
    }

    function saveDraft(peerId, text) {
      try {
        if (!peerId) return
        if (text) window.localStorage.setItem(draftStorageKey(peerId), text)
        else window.localStorage.removeItem(draftStorageKey(peerId))
      } catch {}
    }

    // -------------------------------------------------------------------- app

    function LanBridgePage({ ctx }) {
      const locale = useLocale(ctx)
      const t = ctx.locale.bind(NS)
      const appRef = React.useRef(null)
      const panelWidth = usePanelWidth(appRef)
      const narrow = panelWidth < 1100
      const compact = panelWidth < 1240
      const small = panelWidth < 900
      const stacked = panelWidth < 660
      const bridge = useBridge()
      const state = bridge.state
      const loadFailure = bridge.failure
      const [error, setError] = React.useState('')
      const [busy, setBusy] = React.useState(false)
      const [codeInput, setCodeInput] = React.useState('')
      const [showKey, setShowKey] = React.useState(false)
      const [copied, setCopied] = React.useState(false)
      const [queueOpen, setQueueOpen] = React.useState(!narrow)
      const [tab, setTab] = React.useState('active')
      const [settingsOpen, setSettingsOpen] = React.useState(false)
      const [form, setForm] = React.useState(null)
      const [savedFlash, setSavedFlash] = React.useState(false)
      const [attachments, setAttachments] = React.useState([])
      const [selected, setSelected] = React.useState({})
      const [dragging, setDragging] = React.useState(false)
      const [draft, setDraft] = React.useState('')
      const [menuPeer, setMenuPeer] = React.useState('')
      const [renaming, setRenaming] = React.useState(null)
      const [confirmPeer, setConfirmPeer] = React.useState('')
      const [confirmMode, setConfirmMode] = React.useState('')
      const [uploading, setUploading] = React.useState(false)
      const [confirmCancel, setConfirmCancel] = React.useState('')
      const [renameValue, setRenameValue] = React.useState('')
      const timelineRef = React.useRef(null)
      const stickRef = React.useRef(true)
      const settingsRef = React.useRef(null)
      const attachKeyRef = React.useRef(0)

      React.useEffect(() => {
        store.addFast()
        return () => store.removeFast()
      }, [])

      React.useEffect(() => {
        setQueueOpen(!narrow)
      }, [narrow])

      React.useEffect(() => {
        if (!copied) return undefined
        const timer = setTimeout(() => setCopied(false), 1600)
        return () => clearTimeout(timer)
      }, [copied])

      React.useEffect(() => {
        if (!savedFlash) return undefined
        const timer = setTimeout(() => setSavedFlash(false), 1800)
        return () => clearTimeout(timer)
      }, [savedFlash])

      const identity = (state && state.identity) || null
      const settings = (state && state.settings) || null
      const address = (state && state.address) || null
      const link = (state && state.link) || null
      const activePeer = state && state.activePeer ? state.activePeer : null
      const connected = !!activePeer && activePeer.connected && !!link && link.status === 'connected'
      const messages = (state && state.messages) || []
      const transfers = (state && state.transfers) || []
      const peerList = (state && state.peers) || []
      const activeRecords = transfers.filter(isActiveRecord)
      const offeredIncoming = transfers.filter((record) => record.dir === 'in' && record.state === 'offered')
      const historyRecords = transfers.filter((record) => ['saved', 'done', 'declined', 'cancelled', 'failed'].includes(record.state))
      const doneRecords = historyRecords
        .filter((record) => record.state === 'saved' || record.state === 'done')
        .sort((a, b) => (b.completedAt || b.updatedAt) - (a.completedAt || a.updatedAt))
        .slice(0, 3)
      const totalSpeed = activeRecords.reduce((sum, record) => sum + (record.speedBps || 0), 0)
      const queueBadge = activeRecords.length + offeredIncoming.length

      React.useEffect(() => {
        if (settingsOpen && state && settings) {
          setForm({
            name: settings.name || identity?.name || '',
            port: String(settings.port || ''),
            concurrency: String(settings.concurrency || 2),
            autoReconnect: settings.autoReconnect !== false,
            externalAddress: settings.externalAddress || '',
          })
        }
        // Deliberately re-initialise only when the section is opened or an
        // externally applied setting value changes; poll noise must not reset a
        // field the user is editing.
      }, [settingsOpen, settings && settings.name, settings && settings.port, settings && settings.concurrency, settings && settings.autoReconnect, settings && settings.externalAddress])

      const peerId = activePeer ? activePeer.id : ''
      React.useEffect(() => {
        setDraft(loadDraft(peerId))
      }, [peerId])

      React.useEffect(() => {
        setSelected({})
        setMenuPeer('')
        setRenaming(null)
        setConfirmPeer('')
        setConfirmMode('')
        setConfirmCancel('')
        stickRef.current = true
      }, [peerId])

      React.useEffect(() => {
        if (!menuPeer) return undefined
        const onPointerDown = (event) => {
          const target = event.target
          if (target && target.closest && (target.closest('.lb-peer-menu') || target.closest('[data-peer-menu]'))) return
          setMenuPeer('')
        }
        const onKeyDown = (event) => {
          if (event.key === 'Escape') setMenuPeer('')
        }
        document.addEventListener('mousedown', onPointerDown)
        document.addEventListener('keydown', onKeyDown)
        return () => {
          document.removeEventListener('mousedown', onPointerDown)
          document.removeEventListener('keydown', onKeyDown)
        }
      }, [menuPeer])

      React.useEffect(() => {
        if (!confirmCancel && !confirmMode) return undefined
        const onKeyDown = (event) => {
          if (event.key !== 'Escape') return
          setConfirmCancel('')
          setConfirmMode('')
        }
        document.addEventListener('keydown', onKeyDown)
        return () => document.removeEventListener('keydown', onKeyDown)
      }, [confirmCancel, confirmMode])

      React.useEffect(() => {
        setConfirmCancel('')
      }, [tab])

      React.useEffect(() => {
        const unread = activePeer ? activePeer.unread || 0 : 0
        if (!peerId || unread <= 0) return
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
        postJson('/read', { peerId })
          .then(() => store.refresh())
          .catch(() => {})
      }, [peerId, messages.length, activePeer && activePeer.unread])

      React.useEffect(() => {
        if (typeof document === 'undefined') return undefined
        const onVisible = () => {
          if (document.visibilityState !== 'visible') return
          const unread = activePeer ? activePeer.unread || 0 : 0
          if (!peerId || unread <= 0) return
          postJson('/read', { peerId })
            .then(() => store.refresh())
            .catch(() => {})
        }
        document.addEventListener('visibilitychange', onVisible)
        return () => document.removeEventListener('visibilitychange', onVisible)
      }, [peerId, activePeer && activePeer.unread])

      const timeline = React.useMemo(() => buildTimeline(messages, transfers), [messages, transfers])

      React.useEffect(() => {
        const element = timelineRef.current
        if (!element || !stickRef.current) return
        element.scrollTop = element.scrollHeight
      }, [timeline.length, peerId])

      const run = async (operation) => {
        setBusy(true)
        setError('')
        try {
          await operation()
          await store.refresh()
        } catch (failure) {
          setError(failure && failure.message ? failure.message : String(failure))
        } finally {
          setBusy(false)
        }
      }

      const chooseFolder = async () => {
        if (!ctx.uiWorkspace || typeof ctx.uiWorkspace.pickDirectory !== 'function') {
          throw new Error(t('pickerUnavailable'))
        }
        const folder = await ctx.uiWorkspace.pickDirectory()
        return folder || null
      }

      const copyCode = async () => {
        const code = address ? address.fullCode : ''
        if (!code) return
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(code)
          } else {
            const area = document.createElement('textarea')
            area.value = code
            area.setAttribute('readonly', '')
            area.style.position = 'fixed'
            area.style.opacity = '0'
            document.body.appendChild(area)
            area.select()
            document.execCommand('copy')
            document.body.removeChild(area)
          }
          setCopied(true)
        } catch {
          setError(t('copyFailed'))
        }
      }

      const doConnect = () =>
        run(async () => {
          const code = codeInput.trim()
          if (!code) throw new Error(t('connPlaceholder'))
          await postJson('/connect', { code })
          setCodeInput('')
        })

      const doDisconnect = () => run(() => postJson('/disconnect'))

      const reconnectPeer = (peer) =>
        run(async () => {
          await postJson('/reconnect', { peerId: peer.id })
        })

      const selectPeer = (peer) =>
        run(async () => {
          await postJson('/select', { peerId: peer.id })
        })

      const applyRename = () =>
        run(async () => {
          if (!renaming) return
          const value = renameValue.trim()
          if (!value) throw new Error(t('deviceName'))
          await postJson('/peers/rename', { peerId: renaming, name: value })
          setRenaming(null)
          setRenameValue('')
          setMenuPeer('')
        })

      const removePeer = () =>
        run(async () => {
          if (!confirmPeer) return
          await postJson('/peers/remove', { peerId: confirmPeer })
          setConfirmPeer('')
          setConfirmMode('')
        })

      const saveSettings = () =>
        run(async () => {
          if (!form) return
          const port = Number(form.port)
          if (!Number.isFinite(port) || port < 1 || port > 65535) throw new Error(t('portRange'))
          await postJson('/settings', {
            name: form.name,
            port,
            concurrency: Number(form.concurrency),
            autoReconnect: form.autoReconnect === true,
            externalAddress: form.externalAddress,
          })
          setSavedFlash(true)
        })

      const onNicChange = (event) =>
        run(() => postJson('/settings', { interfaceIp: event.target.value }))

      const resetKey = () =>
        run(async () => {
          await postJson('/reset-key', {})
          setShowKey(false)
          setConfirmMode('')
        })

      const acceptOne = (record) =>
        run(async () => {
          if (!connected) throw new Error(t('connectFirst'))
          const folder = await chooseFolder()
          if (!folder) return
          await postJson('/accept', { id: record.id, folder })
        })

      const acceptSelected = () =>
        run(async () => {
          if (!connected) throw new Error(t('connectFirst'))
          const ids = offeredIncoming.filter((record) => selected[record.id] !== false).map((record) => record.id)
          if (!ids.length) throw new Error(t('selectAtLeastOne'))
          const folder = await chooseFolder()
          if (!folder) return
          await postJson('/accept-batch', { ids, folder })
          setSelected({})
        })

      const declineSelected = () =>
        run(async () => {
          const ids = offeredIncoming.filter((record) => selected[record.id] !== false).map((record) => record.id)
          if (!ids.length) throw new Error(t('selectAtLeastOne'))
          await postJson('/decline-batch', { ids })
          setSelected({})
        })

      const declineOne = (record) => run(() => postJson('/decline', { id: record.id }))
      const pauseOne = (record) => run(() => postJson('/pause', { id: record.id }))
      const resumeOne = (record) => run(() => postJson('/resume', { id: record.id }))
      const cancelOne = (record) => run(() => postJson('/cancel', { id: record.id }))
      const retryOne = (record) => {
        if (record.dir === 'in') return acceptOne(record)
        return run(() => postJson('/retry', { id: record.id }))
      }
      const openPath = (target, mode) => run(() => postJson('/open', { path: target, mode }))

      const clearHistory = () =>
        run(async () => {
          if (!activePeer) return
          await postJson('/history/clear', { peerId: activePeer.id })
          setConfirmMode('')
        })

      const sendText = () =>
        run(async () => {
          const text = draft.trim()
          if (!text) return
          if (!connected) throw new Error(t('connectFirst'))
          await postJson('/message', { text })
          setDraft('')
          saveDraft(peerId, '')
        })

      const onDraftChange = (value) => {
        setDraft(value)
        saveDraft(peerId, value)
      }

      const onDraftKeyDown = (event) => {
        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
          event.preventDefault()
          if (connected && draft.trim() && !busy) sendText()
        }
      }

      const addFiles = (files) => {
        if (!connected) {
          setError(t('connectFirst'))
          return
        }
        const limit = (settings && settings.maxFileSize) || 8 * 1024 * 1024 * 1024
        const next = []
        let rejected = ''
        for (const file of files) {
          if (!file || !(file.size > 0)) continue
          if (file.size > limit) {
            rejected = t('fileTooLarge') + ': ' + file.name
            continue
          }
          next.push({ key: 'f' + ++attachKeyRef.current, name: file.name, size: file.size, file, progress: 0 })
        }
        if (next.length) setAttachments((list) => list.concat(next))
        if (rejected) setError(rejected)
      }

      const pickFiles = () =>
        run(async () => {
          const data = await postJson('/pick-files', {})
          const files = (data && data.files) || []
          if (!files.length) return
          const next = files.map((file) => ({
            key: 'p' + ++attachKeyRef.current,
            name: file.name,
            size: file.size,
            path: file.path,
            progress: 0,
          }))
          setAttachments((list) => list.concat(next))
        })

      const removeAttachment = (key) => setAttachments((list) => list.filter((item) => item.key !== key))

      const setAttachmentProgress = (key, progress) =>
        setAttachments((list) => list.map((item) => (item.key === key ? { ...item, progress } : item)))

      const sendPending = async () => {
        if (!connected) {
          setError(t('connectFirst'))
          return
        }
        if (uploading) return
        setError('')
        setUploading(true)
        try {
          const list = attachments.slice()
          for (const item of list) {
            if (item.path) {
              await postJson('/send', { paths: [item.path] })
              removeAttachment(item.key)
            } else if (item.file) {
              setAttachmentProgress(item.key, 0)
              await uploadFile(item.file, (progress) => setAttachmentProgress(item.key, progress))
              removeAttachment(item.key)
            }
          }
        } catch (failure) {
          setError(failure && failure.message ? failure.message : String(failure))
        } finally {
          setUploading(false)
          await store.refresh()
        }
      }

      const onDrop = (event) => {
        event.preventDefault()
        setDragging(false)
        addFiles(Array.from((event.dataTransfer && event.dataTransfer.files) || []))
      }

      const openQueue = (nextTab) => {
        setTab(nextTab || 'active')
        setQueueOpen(true)
      }

      const toggleQueue = () => setQueueOpen((value) => !value)

      const statusLabel = !link
        ? t('statusIdle')
        : link.status === 'connected'
          ? t('statusConnected')
          : link.status === 'connecting'
            ? t('statusConnecting')
            : link.status === 'error'
              ? t('statusError')
              : t('statusDisconnected')
      const statusClass = link ? (link.status === 'connected' ? 'is-on' : link.status === 'error' ? 'is-error' : 'is-pending') : ''
      const statusDetail = link && link.peerName ? ' · ' + link.peerName : activePeer ? ' · ' + activePeer.name : ''
      const fullCode = address ? address.fullCode : ''
      const addressCodes = (address && address.codes) || []
      const configuredIp = settings ? settings.interfaceIp : ''
      const selectedIp = addressCodes.some((entry) => entry.ip === configuredIp)
        ? configuredIp
        : addressCodes.some((entry) => entry.ip === (address && address.selectedIp))
          ? address.selectedIp
          : addressCodes[0]
            ? addressCodes[0].ip
            : ''
      const settingsInitialised = !!form
      const appClass =
        'lb-app' +
        (narrow ? ' is-narrow' : ' is-wide') +
        (compact ? ' is-compact' : '') +
        (small ? ' is-small' : '') +
        (stacked ? ' is-stacked' : '')

      return h(
        'div',
        { className: appClass, ref: appRef },
        h('style', null, CSS),
        h(
          'header',
          { className: 'lb-topbar' },
          h(
            'div',
            { className: 'lb-brand' },
            h('span', { className: 'lb-brand-badge' }, h(Icons.monitor, { size: 17 })),
            h(
              'div',
              { className: 'lb-brand-text' },
              h('div', { className: 'lb-brand-title' }, t('title')),
              h('div', { className: 'lb-brand-sub' }, t('subtitle')),
            ),
          ),
          h(
            'div',
            { className: 'lb-top-center' },
            h(
              'span',
              { className: 'lb-status ' + statusClass, title: statusLabel + statusDetail },
              h('span', { className: 'lb-status-dot' }),
              h('span', { className: 'lb-status-text' }, statusLabel + statusDetail),
            ),
          ),
          h(
            'div',
            { className: 'lb-top-actions' },
            h(
              'button',
              {
                className: 'lb-tbtn' + (queueOpen ? ' is-on' : ''),
                onClick: toggleQueue,
                title: t('queueTitle'),
                'aria-label': t('queueTitle'),
                'aria-expanded': queueOpen,
                'aria-controls': 'lb-queue-panel',
              },
              h(Icons.queue, { size: 15 }),
              h('span', { className: 'lb-tbtn-label' }, t('queue')),
              queueBadge > 0 ? h('span', { className: 'lb-tbtn-count' }, String(queueBadge)) : null,
            ),
            h(
              'button',
              {
                className: 'lb-tbtn' + (settingsOpen ? ' is-on' : ''),
                onClick: () => {
                  setSettingsOpen((value) => !value)
                  setTimeout(() => {
                    if (settingsRef.current && settingsRef.current.scrollIntoView) settingsRef.current.scrollIntoView({ block: 'nearest' })
                  }, 50)
                },
                title: t('settings'),
                'aria-label': t('settings'),
                'aria-expanded': settingsOpen,
              },
              h(Icons.gear, { size: 15 }),
              h('span', { className: 'lb-tbtn-label' }, t('settings')),
            ),
            h(
              'button',
              {
                className: 'lb-tbtn',
                onClick: () => {
                  try {
                    ctx.layout.selectPanel(null)
                  } catch {}
                },
                title: t('back'),
                'aria-label': t('back'),
              },
              h(Icons.back, { size: 15 }),
              h('span', { className: 'lb-tbtn-label' }, t('back')),
            ),
          ),
        ),

        loadFailure
          ? h(
              'div',
              { className: 'lb-banner is-error', role: 'alert' },
              h('span', null, t('loadError')),
              h('button', { className: 'lb-btn lb-btn-xs', onClick: () => store.refresh() }, t('retry')),
            )
          : null,
        identity && identity.startError
          ? h('div', { className: 'lb-banner is-error', role: 'alert' }, h('span', null, t('startError').replace('{error}', identity.startError)))
          : null,
        error
          ? h(
              'div',
              { className: 'lb-banner is-error', role: 'alert' },
              h('span', null, error),
              h('button', { className: 'lb-banner-close', onClick: () => setError(''), 'aria-label': t('close') }, h(Icons.close, { size: 13 })),
            )
          : null,

        h(
          'div',
          { className: 'lb-body' },
          // ------------------------------------------------------------ left
          h(
            'aside',
            { className: 'lb-left' },
            h(
              'section',
              { className: 'lb-sec' },
              h('div', { className: 'lb-sec-title' }, t('deviceTitle')),
              h(
                'div',
                { className: 'lb-device' },
                h('span', { className: 'lb-device-avatar' }, h(Icons.monitor, { size: 20 })),
                h(
                  'div',
                  { className: 'lb-device-text' },
                  h('div', { className: 'lb-device-name' }, identity ? identity.name : '—'),
                  h(
                    'div',
                    { className: 'lb-device-meta' },
                    h('span', { className: 'lb-dot ' + (identity ? (identity.listening ? 'is-on' : 'is-error') : 'is-idle') }),
                    identity
                      ? identity.platform +
                          ' · ' +
                          t(identity.listening ? 'listeningOk' : 'listeningError') +
                          (identity.port ? ' · ' + identity.port : '')
                      : t('loading'),
                  ),
                ),
              ),
              h(
                'label',
                { className: 'lb-field' },
                h('span', { className: 'lb-label' }, t('nic')),
                h(
                  'select',
                  { className: 'lb-select', value: selectedIp, onChange: onNicChange, disabled: busy || !identity },
                  ((address && address.codes) || []).map((entry) =>
                    h('option', { key: entry.ip + entry.label, value: entry.ip }, entry.label + ' · ' + entry.ip),
                  ),
                ),
              ),
              h(
                'div',
                { className: 'lb-code-wrap' },
                h('code', {
                  className: 'lb-code',
                  title: showKey ? fullCode : maskCode(fullCode),
                }, showKey ? fullCode || '—' : maskCode(fullCode) || '—'),
                h(
                  'div',
                  { className: 'lb-code-actions' },
                  h(
                    'button',
                    {
                      className: 'lb-btn lb-btn-sm',
                      onClick: () => setShowKey((value) => !value),
                      title: t(showKey ? 'hideKey' : 'showKey'),
                      'aria-label': t(showKey ? 'hideKey' : 'showKey'),
                    },
                    h(showKey ? Icons.eyeOff : Icons.eye, { size: 14 }),
                    t(showKey ? 'hideKey' : 'showKey'),
                  ),
                  h(
                    'button',
                    {
                      className: 'lb-btn lb-btn-primary lb-btn-sm lb-copy-btn',
                      onClick: copyCode,
                      disabled: !fullCode,
                    },
                    copied ? t('copied') : t('copy'),
                  ),
                ),
              ),
              h('div', { className: 'lb-hint' }, t('addressHint')),
              address && address.externalAddress
                ? h('div', { className: 'lb-hint' }, t('externalNote') + ': ' + address.externalAddress)
                : null,
            ),

            h(
              'section',
              { className: 'lb-sec' },
              h('div', { className: 'lb-sec-title' }, t('connectTitle')),
              h(
                'div',
                { className: 'lb-connect' },
                h('input', {
                  className: 'lb-input',
                  value: codeInput,
                  placeholder: t('connPlaceholder'),
                  'aria-label': t('connectTitle'),
                  spellCheck: false,
                  disabled: busy,
                  onChange: (event) => setCodeInput(event.target.value),
                  onKeyDown: (event) => {
                    if (event.key === 'Enter' && !busy) doConnect()
                  },
                }),
                h(
                  'button',
                  { className: 'lb-btn lb-btn-primary', disabled: busy || !codeInput.trim(), onClick: doConnect },
                  busy ? t('connecting') : t('connect'),
                ),
              ),
              h('div', { className: 'lb-hint' }, t('connectHint')),
              link && link.error
                ? h('div', { className: 'lb-hint is-error' }, link.status === 'connecting' ? t('linkLost') : link.error)
                : null,
            ),

            h(
              'section',
              { className: 'lb-sec lb-sec-recents' },
              h(
                'div',
                { className: 'lb-sec-title' },
                t('recentTitle'),
                peerList.length ? h('span', { className: 'lb-count' }, String(peerList.length)) : null,
              ),
              !peerList.length
                ? h('div', { className: 'lb-empty-sm' }, t('recentEmpty'))
                : peerList.map((peer) =>
                    h(
                      'div',
                      { key: peer.id, className: 'lb-peer' + (activePeer && activePeer.id === peer.id ? ' is-active' : '') },
                      h('span', { className: 'lb-dot ' + (peer.connected ? 'is-on' : 'is-idle') }),
                      h(
                        'button',
                        { className: 'lb-peer-main', onClick: () => selectPeer(peer), disabled: busy || (!!connected && !!activePeer && peer.id !== activePeer.id), title: connected && activePeer && peer.id !== activePeer.id ? t('disableToView') : peer.endpoint || peer.name },
                        h(
                          'span',
                          { className: 'lb-peer-name' },
                          peer.name,
                          peer.unread > 0 ? h('span', { className: 'lb-unread' }, String(peer.unread)) : null,
                          peer.pending > 0 ? h('span', { className: 'lb-unread is-warn', title: t('queuePending') }, String(peer.pending)) : null,
                        ),
                        h(
                          'span',
                          { className: 'lb-peer-sub' },
                          peer.endpoint || t('unknownAddress'),
                          ' · ',
                          peer.connected
                            ? t('activeNow')
                            : peer.lastConnectedAt
                              ? t('lastConnected').replace(
                                  '{time}',
                                  formatDay(peer.lastConnectedAt, t, locale) + ' ' + formatClock(peer.lastConnectedAt, locale),
                                )
                              : t('neverConnected'),
                        ),
                      ),
                      h(
                        'div',
                        { className: 'lb-peer-actions' },
                        peer.connected
                          ? null
                          : h(
                              'button',
                              {
                                className: 'lb-mini-text',
                                onClick: () => reconnectPeer(peer),
                                disabled: busy || !peer.reconnectable,
                                title: peer.reconnectable ? t('reconnect') : t('noCodeHint'),
                              },
                              t('reconnect'),
                            ),
                        h(
                          'button',
                          {
                            className: 'lb-mini-btn',
                            onClick: () => setMenuPeer((value) => (value === peer.id ? '' : peer.id)),
                            title: t('more'),
                            'aria-label': t('more'),
                            'data-peer-menu': '1',
                          },
                          h(Icons.more, { size: 14 }),
                        ),
                      ),
                      menuPeer === peer.id
                        ? h(
                            'div',
                            { className: 'lb-peer-menu' },
                            h(
                              'button',
                              {
                                className: 'lb-mini-link',
                                onClick: () => {
                                  setRenaming(peer.id)
                                  setRenameValue(peer.name)
                                  setMenuPeer('')
                                  setConfirmPeer('')
                                },
                              },
                              t('rename'),
                            ),
                            h(
                              'button',
                              {
                                className: 'lb-mini-link is-danger',
                                onClick: () => {
                                  setConfirmPeer(peer.id)
                                  setConfirmMode('remove')
                                  setMenuPeer('')
                                  setRenaming(null)
                                },
                              },
                              t('remove'),
                            ),
                          )
                        : null,
                      renaming === peer.id
                        ? h(
                            'div',
                            { className: 'lb-peer-edit' },
                            h('input', {
                              className: 'lb-input lb-input-sm',
                              value: renameValue,
                              autoFocus: true,
                              onChange: (event) => setRenameValue(event.target.value),
                              onKeyDown: (event) => {
                                if (event.key === 'Enter' && !busy) applyRename()
                                if (event.key === 'Escape') setRenaming(null)
                              },
                            }),
                            h('button', { className: 'lb-btn lb-btn-primary lb-btn-xs', onClick: applyRename, disabled: busy }, t('save')),
                            h('button', { className: 'lb-btn lb-btn-xs', onClick: () => setRenaming(null) }, t('cancel')),
                          )
                        : null,
                      confirmPeer === peer.id && confirmMode === 'remove'
                        ? h(
                            'div',
                            { className: 'lb-peer-confirm' },
                            h('div', { className: 'lb-confirm-title' }, t('removePeerTitle')),
                            h('div', { className: 'lb-confirm-hint' }, t('removePeerHint')),
                            h(
                              'div',
                              { className: 'lb-confirm-actions' },
                              h('button', { className: 'lb-btn lb-btn-primary lb-btn-xs', onClick: removePeer, disabled: busy }, t('confirm')),
                              h(
                                'button',
                                {
                                  className: 'lb-btn lb-btn-xs',
                                  onClick: () => {
                                    setConfirmPeer('')
                                    setConfirmMode('')
                                  },
                                },
                                t('dismiss'),
                              ),
                            ),
                          )
                        : null,
                    ),
                  ),
            ),

            h(
              'section',
              { className: 'lb-sec lb-sec-settings', ref: settingsRef },
              h(
                'button',
                { className: 'lb-sec-head', onClick: () => setSettingsOpen((value) => !value) },
                h('span', null, t('settingsTitle')),
                h('span', { className: 'lb-sec-chevron' + (settingsOpen ? ' is-open' : '') }, h(Icons.chevron, { size: 14 })),
              ),
              settingsOpen && settingsInitialised
                ? h(
                    'div',
                    { className: 'lb-form' },
                    h(
                      'label',
                      { className: 'lb-field' },
                      h('span', { className: 'lb-label' }, t('deviceName')),
                      h('input', {
                        className: 'lb-input lb-input-sm',
                        value: form.name,
                        onChange: (event) => setForm({ ...form, name: event.target.value }),
                      }),
                    ),
                    h(
                      'div',
                      { className: 'lb-field-row' },
                      h(
                        'label',
                        { className: 'lb-field' },
                        h('span', { className: 'lb-label' }, t('portLabel')),
                        h('input', {
                          className: 'lb-input lb-input-sm',
                          type: 'number',
                          min: 1,
                          max: 65535,
                          value: form.port,
                          onChange: (event) => setForm({ ...form, port: event.target.value }),
                        }),
                      ),
                      h(
                        'label',
                        { className: 'lb-field' },
                        h('span', { className: 'lb-label' }, t('concurrencyLabel')),
                        h(
                          'select',
                          {
                            className: 'lb-select lb-select-sm',
                            value: form.concurrency,
                            onChange: (event) => setForm({ ...form, concurrency: event.target.value }),
                          },
                          [1, 2, 3, 4].map((value) => h('option', { key: value, value: String(value) }, String(value))),
                        ),
                      ),
                    ),
                    form && settings && String(form.port) !== String(settings.port)
                      ? h('div', { className: 'lb-hint is-error' }, t('portChangeHint'))
                      : null,
                    h(
                      'div',
                      { className: 'lb-switch-row' },
                      h(
                        'div',
                        null,
                        h('div', { className: 'lb-label' }, t('autoReconnectLabel')),
                        h('div', { className: 'lb-hint' }, t('autoReconnectHint')),
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          role: 'switch',
                          'aria-checked': form.autoReconnect,
                          'aria-label': t('autoReconnectLabel'),
                          className: 'lb-switch' + (form.autoReconnect ? ' is-on' : ''),
                          onClick: () => setForm({ ...form, autoReconnect: !form.autoReconnect }),
                        },
                        h('span', { className: 'lb-switch-knob' }),
                      ),
                    ),
                    h(
                      'label',
                      { className: 'lb-field' },
                      h('span', { className: 'lb-label' }, t('externalAddressLabel')),
                      h('input', {
                        className: 'lb-input lb-input-sm',
                        value: form.externalAddress,
                        placeholder: t('externalPlaceholder'),
                        onChange: (event) => setForm({ ...form, externalAddress: event.target.value }),
                      }),
                    ),
                    h(
                      'div',
                      { className: 'lb-form-actions' },
                      h('button', { className: 'lb-btn lb-btn-primary lb-btn-sm', onClick: saveSettings, disabled: busy }, savedFlash ? t('saved') : t('saveSettings')),
                      h('button', { className: 'lb-btn lb-btn-danger lb-btn-sm', onClick: () => setConfirmMode(confirmMode === 'reset' ? '' : 'reset') }, t('resetKey')),
                    ),
                    confirmMode === 'reset'
                      ? h(
                          'div',
                          { className: 'lb-confirm' },
                          h('div', { className: 'lb-confirm-title' }, t('resetConfirm')),
                          h('div', { className: 'lb-confirm-hint' }, t('resetConfirmHint')),
                          h(
                            'div',
                            { className: 'lb-confirm-actions' },
                            h('button', { className: 'lb-btn lb-btn-danger lb-btn-xs', onClick: resetKey, disabled: busy, autoFocus: true }, t('confirm')),
                            h('button', { className: 'lb-btn lb-btn-xs', onClick: () => setConfirmMode('') }, t('dismiss')),
                          ),
                        )
                      : null,
                    h('div', { className: 'lb-hint' }, t('resetKeyHint')),
                  )
                : null,
            ),

            h(
              'div',
              { className: 'lb-side-foot' },
              h('div', null, t('footerNet')),
              h('div', null, t('footerSecurity')),
            ),
          ),

          // ---------------------------------------------------------- centre
          h(
            'section',
            { className: 'lb-center' },
            h(
              'header',
              { className: 'lb-chat-head' },
              h(
                'div',
                { className: 'lb-chat-peer' },
                h('span', { className: 'lb-dot ' + (connected ? 'is-on' : 'is-idle') }),
                h(
                  'div',
                  { className: 'lb-chat-peer-text' },
                  h('div', { className: 'lb-chat-name' }, activePeer ? activePeer.name : t('noPeer')),
                  h('div', { className: 'lb-chat-sub' }, connected ? t('singleLink') : activePeer ? t('offlineHistory') : t('chatIdleHint')),
                ),
              ),
              h(
                'div',
                { className: 'lb-chat-actions' },
                link
                  ? h('button', { className: 'lb-btn lb-btn-sm', onClick: doDisconnect, disabled: busy }, t('disconnect'))
                  : null,
                activePeer
                  ? h(
                      'button',
                      { className: 'lb-icon-btn', title: t('queueHistory'), 'aria-label': t('queueHistory'), onClick: () => openQueue('history') },
                      h(Icons.clock, { size: 15 }),
                    )
                  : null,
                activePeer
                  ? h(
                      'button',
                      { className: 'lb-icon-btn', title: t('clearRecords'), 'aria-label': t('clearRecords'), onClick: () => setConfirmMode(confirmMode === 'clear' ? '' : 'clear') },
                      h(Icons.trash, { size: 15 }),
                    )
                  : null,
              ),
            ),
            confirmMode === 'clear'
              ? h(
                  'div',
                  { className: 'lb-inline-confirm' },
                  h(
                    'div',
                    null,
                    h('div', { className: 'lb-confirm-title' }, t('confirmClearTitle')),
                    h('div', { className: 'lb-confirm-hint' }, t('confirmClearHint')),
                  ),
                  h('button', { className: 'lb-btn lb-btn-primary lb-btn-xs', onClick: clearHistory, disabled: busy, autoFocus: true }, t('confirm')),
                  h('button', { className: 'lb-btn lb-btn-xs', onClick: () => setConfirmMode('') }, t('dismiss')),
                )
              : null,
            h(
              'div',
              {
                className: 'lb-timeline' + (dragging ? ' is-over' : ''),
                ref: timelineRef,
                onScroll: (event) => {
                  const element = event.currentTarget
                  stickRef.current = element.scrollHeight - element.scrollTop - element.clientHeight < 80
                },
                onDragOver: (event) => {
                  event.preventDefault()
                  setDragging(true)
                },
                onDragLeave: (event) => {
                  if (event.currentTarget.contains(event.relatedTarget)) return
                  setDragging(false)
                },
                onDrop,
              },
              timeline.length
                ? timeline.map((item, index) => {
                    const previous = index > 0 ? timeline[index - 1] : null
                    const showDay = !previous || !isSameDay(previous.at, item.at)
                    const nodes = []
                    if (showDay) nodes.push(h('div', { key: 'day-' + item.key, className: 'lb-day' }, formatDay(item.at, t, locale)))
                    if (item.kind === 'message') {
                      const message = item.item
                      nodes.push(
                        h(
                          'div',
                          { key: item.key, className: 'lb-msg-row ' + (message.from === 'me' ? 'is-me' : 'is-peer') },
                          h(
                            'div',
                            { className: 'lb-bubble' },
                            h('div', { className: 'lb-bubble-text' }, message.text),
                            h(
                              'div',
                              { className: 'lb-bubble-meta' },
                              formatClock(message.at, locale),
                              message.from === 'me'
                                ? ' · ' + (message.delivered ? '✓✓ ' + t('delivered') : '· ' + t('messagePending'))
                                : '',
                            ),
                          ),
                        ),
                      )
                    } else if (item.kind === 'offers') {
                      const list = item.list
                      const allChecked = list.every((record) => selected[record.id] !== false)
                      nodes.push(
                        h(
                          'div',
                          { key: item.key, className: 'lb-filecard' },
                          h(
                            'div',
                            { className: 'lb-filecard-head' },
                            h('span', { className: 'lb-filecard-title' }, h(Icons.inbox, { size: 15 }), t('offerTitle').replace('{count}', String(list.length))),
                            h('span', { className: 'lb-filecard-time' }, formatClock(item.at, locale)),
                          ),
                          h(
                            'div',
                            { className: 'lb-file-rows' },
                            list.map((record) =>
                              h(
                                'label',
                                { key: record.id, className: 'lb-file-row is-selectable' },
                                h('input', {
                                  type: 'checkbox',
                                  className: 'lb-check',
                                  checked: selected[record.id] !== false,
                                  onChange: (event) =>
                                    setSelected((map) => ({ ...map, [record.id]: event.target.checked })),
                                }),
                                h(FileTile, { name: record.name }),
                                h(
                                  'span',
                                  { className: 'lb-file-name', title: record.name },
                                  record.name,
                                  h('span', { className: 'lb-file-size' }, formatSize(record.size)),
                                ),
                              ),
                            ),
                          ),
                          h('div', { className: 'lb-filecard-hint' },
                            h('span', null, connected ? t('offerHint') : t('connectToAccept')),
                            list.length > 1
                              ? h(
                                  'label',
                                  { className: 'lb-select-all' },
                                  h('input', {
                                    type: 'checkbox',
                                    className: 'lb-check',
                                    checked: allChecked,
                                    onChange: (event) => {
                                      const checked = event.target.checked
                                      setSelected((map) => {
                                        const next = { ...map }
                                        for (const record of list) next[record.id] = checked
                                        return next
                                      })
                                    },
                                  }),
                                  t('selectAll'),
                                )
                              : null,
                          ),
                          h(
                            'div',
                            { className: 'lb-filecard-actions' },
                            h(
                              'button',
                              {
                                className: 'lb-btn lb-btn-primary lb-btn-sm',
                                onClick: acceptSelected,
                                disabled: busy || !connected,
                                title: connected ? '' : t('connectFirst'),
                              },
                              h(Icons.download, { size: 14 }),
                              t('acceptChoose'),
                            ),
                            h('button', { className: 'lb-btn lb-btn-sm', onClick: declineSelected, disabled: busy }, t('decline')),
                          ),
                        ),
                      )
                    } else if (item.kind === 'received') {
                      const record = item.item
                      nodes.push(
                        h(
                          'div',
                          { key: item.key, className: 'lb-filecard is-done' },
                          h(
                            'div',
                            { className: 'lb-file-row' },
                            h(FileTile, { name: record.name }),
                            h(
                              'span',
                              { className: 'lb-file-name', title: record.name },
                              record.name,
                              h(
                                'span',
                                { className: 'lb-file-size' },
                                formatSize(record.size),
                                h(
                                  'span',
                                  { className: 'lb-verified' + (record.verified ? '' : ' is-muted') },
                                  h(Icons.shield, { size: 12 }),
                                  t(record.verified ? 'receivedVerified' : 'receivedUnverified'),
                                ),
                                h('span', { className: 'lb-file-time' }, formatClock(item.at, locale)),
                              ),
                            ),
                            h(
                              'span',
                              { className: 'lb-file-links' },
                              h(
                                'button',
                                {
                                  className: 'lb-mini-link',
                                  onClick: () => openPath(record.savedPath, 'file'),
                                  disabled: !record.savedPath || busy,
                                },
                                t('openFile'),
                              ),
                              h('span', { className: 'lb-link-sep' }, '|'),
                              h(
                                'button',
                                {
                                  className: 'lb-mini-link',
                                  onClick: () => openPath(record.savedPath, 'folder'),
                                  disabled: !record.savedPath || busy,
                                },
                                t('openFolder'),
                              ),
                            ),
                          ),
                        ),
                      )
                    } else if (item.kind === 'sent') {
                      const record = item.item
                      nodes.push(
                        h(
                          'div',
                          { key: item.key, className: 'lb-filecard is-sent' },
                          h(
                            'div',
                            { className: 'lb-file-row' },
                            h(FileTile, { name: record.name }),
                            h(
                              'span',
                              { className: 'lb-file-name' },
                              record.name,
                              h(
                                'span',
                                { className: 'lb-file-size' },
                                formatSize(record.size),
                                h(
                                  'span',
                                  { className: 'lb-verified' + (record.verified ? '' : ' is-muted') },
                                  h(Icons.check, { size: 12 }),
                                  t(record.verified ? 'sentVerified' : 'sentUnverified'),
                                ),
                              ),
                            ),
                            h('span', { className: 'lb-filecard-time' }, formatClock(item.at, locale)),
                          ),
                        ),
                      )
                    }
                    return nodes
                  })
                : h(
                    'div',
                    { className: 'lb-empty-chat' },
                    h('span', { className: 'lb-empty-icon' }, h(activePeer ? Icons.file : Icons.link, { size: 22 })),
                    h('div', { className: 'lb-empty-title' }, t(activePeer ? 'chatEmptyTitle' : 'chatEmptyNoPeerTitle')),
                    h('div', { className: 'lb-empty-hint' }, t(activePeer ? 'chatEmpty' : 'chatEmptyNoPeer')),
                  ),
            ),
            timeline.length ? h('div', { className: 'lb-records-hint' }, t('recordsSaved')) : null,

            h(
              'div',
              {
                className: 'lb-composer' + (dragging ? ' is-over' : ''),
                onDragOver: (event) => {
                  event.preventDefault()
                  setDragging(true)
                },
                onDragLeave: (event) => {
                  if (event.currentTarget.contains(event.relatedTarget)) return
                  setDragging(false)
                },
                onDrop,
              },
              attachments.length
                ? h(
                    'div',
                    { className: 'lb-pending' },
                    h(
                      'div',
                      { className: 'lb-pending-head' },
                      h('span', null, t('pendingTitle').replace('{count}', String(attachments.length))),
                      h(
                        'button',
                        {
                          className: 'lb-btn lb-btn-primary lb-btn-sm',
                          onClick: sendPending,
                          disabled: busy || uploading || !connected,
                        },
                        h(Icons.upload, { size: 14 }),
                        uploading ? t('preparing') : t('sendFiles'),
                      ),
                    ),
                    h(
                      'div',
                      { className: 'lb-attach-list' },
                      attachments.map((item) =>
                        h(
                          'span',
                          { key: item.key, className: 'lb-attach-chip' },
                          h(FileTile, { name: item.name, size: 24 }),
                          h(
                            'span',
                            { className: 'lb-attach-text' },
                            h('span', { className: 'lb-attach-name', title: item.name }, item.name),
                            h(
                              'span',
                              { className: 'lb-attach-meta' },
                              item.progress > 0 && item.progress < 1 ? Math.round(item.progress * 100) + '%' : formatSize(item.size),
                            ),
                          ),
                          h(
                            'button',
                            { className: 'lb-chip-close', onClick: () => removeAttachment(item.key), title: t('removeFile'), 'aria-label': t('removeFile') },
                            h(Icons.close, { size: 12 }),
                          ),
                        ),
                      ),
                    ),
                  )
                : null,
              h(
                'div',
                { className: 'lb-attach-row' },
                h(
                  'button',
                  { className: 'lb-btn lb-btn-sm lb-btn-quiet', onClick: pickFiles, disabled: busy || !connected },
                  h(Icons.paperclip, { size: 14 }),
                  t('chooseFiles'),
                ),
                h('span', { className: 'lb-drop-hint' }, t('dropHint')),
              ),
              h(
                'div',
                { className: 'lb-input-row' },
                h('textarea', {
                  className: 'lb-textarea',
                  rows: 2,
                  value: draft,
                  placeholder: connected ? t('chatPlaceholder') : t('draftOffline'),
                  'aria-label': t('messageInput'),
                  disabled: busy,
                  onChange: (event) => onDraftChange(event.target.value),
                  onKeyDown: onDraftKeyDown,
                }),
                h(
                  'button',
                  { className: 'lb-btn lb-btn-primary lb-send-btn', disabled: !connected || busy || !draft.trim(), onClick: sendText },
                  h(Icons.send, { size: 15 }),
                  h('span', null, t('send')),
                ),
              ),
              h(
                'div',
                { className: 'lb-composer-foot' },
                h('span', null, t('composerHint')),
                h('span', null, draft.length ? String(draft.length) : ''),
              ),
            ),
          ),

          // ----------------------------------------------------------- right
          h(
            'aside',
            { className: 'lb-right' + (queueOpen ? ' is-open' : ' lb-hidden'), id: 'lb-queue-panel', 'aria-label': t('queueTitle') },
            h(
              'div',
              { className: 'lb-queue-head' },
              h('span', { className: 'lb-queue-title' }, h(Icons.queue, { size: 15 }), t('queueTitle'), queueBadge > 0 ? h('span', { className: 'lb-count' }, String(queueBadge)) : null),
              h(
                'button',
                { className: 'lb-icon-btn lb-queue-close', onClick: () => setQueueOpen(false), title: t('close'), 'aria-label': t('close') },
                h(Icons.close, { size: 14 }),
              ),
            ),
            h(
              'div',
              { className: 'lb-tabs', 'aria-label': t('queueTitle') },
              queueTab(t, 'active', t('queueActive'), activeRecords.length, tab, setTab),
              queueTab(t, 'pending', t('queuePending'), offeredIncoming.length, tab, setTab),
              queueTab(t, 'history', t('queueHistory'), historyRecords.length, tab, setTab),
            ),
            h(
              'div',
              { className: 'lb-queue-summary' },
              h('span', null, h(Icons.bolt, { size: 13 }), t('currentSpeed') + ' ', totalSpeed > 0 ? formatSize(totalSpeed) + '/s' : '—'),
              h('span', null, h(Icons.swap, { size: 13 }), t('concurrencyInfo').replace('{n}', String((settings && settings.concurrency) || 2))),
            ),
            h(
              'div',
              { className: 'lb-queue-list' },
              tab === 'active'
                ? activeRecords.length
                  ? activeRecords.map((record) => transferCard(record, t, { busy, connected, confirmCancel, setConfirmCancel }, { pauseOne, resumeOne, cancelOne, retryOne, acceptOne, declineOne, openPath }))
                  : h('div', { className: 'lb-empty-sm' }, t('queueEmptyActive'))
                : null,
              tab === 'pending'
                ? offeredIncoming.length
                  ? offeredIncoming.map((record) => transferCard(record, t, { busy, connected, confirmCancel, setConfirmCancel }, { pauseOne, resumeOne, cancelOne, retryOne, acceptOne, declineOne, openPath }))
                  : h('div', { className: 'lb-empty-sm' }, t('queueEmptyPending'))
                : null,
              tab === 'history'
                ? historyRecords.length
                  ? historyRecords
                      .slice()
                      .sort((a, b) => (b.completedAt || b.updatedAt) - (a.completedAt || a.updatedAt))
                      .map((record) => transferCard(record, t, { busy, connected, confirmCancel, setConfirmCancel }, { pauseOne, resumeOne, cancelOne, retryOne, acceptOne, declineOne, openPath }))
                  : h('div', { className: 'lb-empty-sm' }, t('queueEmptyHistory'))
                : null,
              tab === 'active' && doneRecords.length
                ? h(
                    'div',
                    { className: 'lb-done-block' },
                    h('div', { className: 'lb-done-title' }, t('recentDone')),
                    doneRecords.map((record) =>
                      h(
                        'div',
                        { key: 'done-' + record.id, className: 'lb-done-row' },
                        h('span', { className: 'lb-done-check' }, h(Icons.check, { size: 12 })),
                        h(
                          'span',
                          { className: 'lb-done-name', title: record.name },
                          record.name,
                          h('span', { className: 'lb-done-meta' }, t('verified') + ' · ' + formatClock(record.completedAt || record.updatedAt, locale)),
                        ),
                        record.savedPath
                          ? h(
                              'button',
                              { className: 'lb-mini-link', onClick: () => openPath(record.savedPath, 'folder'), disabled: busy },
                              t('openFolder'),
                            )
                          : null,
                      ),
                    ),
                  )
                : null,
            ),
            h(
              'div',
              { className: 'lb-queue-foot' },
              h('div', null, t('queueFoot1')),
              h('div', null, t('queueFoot2')),
            ),
          ),

          narrow && queueOpen
            ? h('div', { className: 'lb-backdrop', onClick: () => setQueueOpen(false) })
            : null,
        ),
      )
    }

    function queueTab(t, key, label, count, active, setTab) {
      return h(
        'button',
        {
          className: 'lb-tab' + (active === key ? ' is-active' : ''),
          'aria-pressed': active === key,
          onClick: () => setTab(key),
        },
        label,
        count > 0 ? h('span', { className: 'lb-tab-count' }, String(count)) : null,
      )
    }

    function transferCard(record, t, ui, handlers) {
      const percent = percentOf(record)
      const detail = detailText(record, t)
      const busy = ui.busy === true
      const connected = ui.connected === true
      const requestCancel = () => ui.setConfirmCancel(record.id)
      const actions = []
      if (record.dir === 'in' && record.state === 'offered') {
        actions.push(
          h(
            'button',
            {
              key: 'a',
              className: 'lb-btn lb-btn-primary lb-btn-xs',
              disabled: busy || !connected,
              title: connected ? '' : t('connectFirst'),
              onClick: () => handlers.acceptOne(record),
            },
            t('acceptChoose'),
          ),
          h('button', { key: 'd', className: 'lb-btn lb-btn-xs', disabled: busy, onClick: () => handlers.declineOne(record) }, t('decline')),
        )
      } else if (record.state === 'sending' || record.state === 'receiving') {
        actions.push(
          h('button', { key: 'p', className: 'lb-btn lb-btn-xs', disabled: busy, onClick: () => handlers.pauseOne(record) }, t('pause')),
          h('button', { key: 'c', className: 'lb-btn lb-btn-xs', disabled: busy, onClick: requestCancel }, t('cancelAction')),
        )
      } else if (record.state === 'paused') {
        actions.push(
          h(
            'button',
            {
              key: 'r',
              className: 'lb-btn lb-btn-primary lb-btn-xs',
              disabled: busy || !connected,
              title: connected ? '' : t('connectFirst'),
              onClick: () => handlers.resumeOne(record),
            },
            t('resume'),
          ),
          h('button', { key: 'c', className: 'lb-btn lb-btn-xs', disabled: busy, onClick: requestCancel }, t('cancelAction')),
        )
      } else if (record.state === 'failed') {
        actions.push(
          h(
            'button',
            {
              key: 'r',
              className: 'lb-btn lb-btn-primary lb-btn-xs',
              disabled: busy || !connected,
              title: connected ? '' : t('connectFirst'),
              onClick: () => handlers.retryOne(record),
            },
            t('retry'),
          ),
          h('button', { key: 'c', className: 'lb-btn lb-btn-xs', disabled: busy, onClick: requestCancel }, t('cancelAction')),
        )
      } else if (record.state === 'waiting') {
        actions.push(h('button', { key: 'c', className: 'lb-btn lb-btn-xs', disabled: busy, onClick: requestCancel }, t('cancelAction')))
      } else if (record.state === 'saved' && record.savedPath) {
        actions.push(
          h('button', { key: 'f', className: 'lb-btn lb-btn-xs', disabled: busy, onClick: () => handlers.openPath(record.savedPath, 'folder') }, t('openFolder')),
        )
      }

      return h(
        'div',
        { key: record.id, className: 'lb-task' + (record.state === 'failed' ? ' is-failed' : '') },
        h(
          'div',
          { className: 'lb-task-name-row' },
          h(FileTile, { name: record.name, size: 30 }),
          h(
            'span',
            { className: 'lb-task-name', title: record.name },
            record.name,
            h('span', { className: 'lb-task-dir' }, record.dir === 'in' ? t('receivedLabel') : t('sentDir')),
          ),
          h('span', { className: 'lb-tag ' + statusTone(record) }, t(statusKey(record))),
        ),
        h('div', { className: 'lb-bar' }, h('div', { className: 'lb-bar-fill ' + (record.state === 'failed' ? 'is-error' : ''), style: { width: percent + '%' } })),
        h(
          'div',
          { className: 'lb-task-meta' },
          h('span', null, formatSize(record.transferred || 0) + ' / ' + formatSize(record.size)),
          h('span', null, percent + '%'),
        ),
        detail ? h('div', { className: 'lb-task-sub' + (record.state === 'failed' ? ' is-error' : '') }, detail) : null,
        ui.confirmCancel === record.id
          ? h(
              'div',
              { className: 'lb-task-confirm' },
              h('div', { className: 'lb-confirm-hint' }, t('cancelConfirmHint')),
              h(
                'div',
                { className: 'lb-confirm-actions' },
                h(
                  'button',
                  {
                    className: 'lb-btn lb-btn-danger lb-btn-xs',
                    disabled: busy,
                    autoFocus: true,
                    onClick: () => {
                      ui.setConfirmCancel('')
                      handlers.cancelOne(record)
                    },
                  },
                  t('confirmCancel'),
                ),
                h('button', { className: 'lb-btn lb-btn-xs', disabled: busy, onClick: () => ui.setConfirmCancel('') }, t('keepTransfer')),
              ),
            )
          : actions.length
            ? h('div', { className: 'lb-task-actions' }, actions)
            : null,
      )
    }

    function buildTimeline(messages, transfers) {
      const items = []
      for (const message of messages) items.push({ key: 'm:' + message.id, at: message.at, kind: 'message', item: message })
      const offered = transfers.filter((record) => record.dir === 'in' && record.state === 'offered')
      if (offered.length) {
        const latest = offered.reduce((max, record) => Math.max(max, record.createdAt || 0), 0)
        items.push({ key: 'offers', at: latest, kind: 'offers', list: offered.slice().sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)) })
      }
      for (const record of transfers) {
        if (record.dir === 'in' && record.state === 'saved') {
          items.push({ key: 'r:' + record.id, at: record.completedAt || record.updatedAt, kind: 'received', item: record })
        } else if (record.dir === 'out' && record.state === 'done') {
          items.push({ key: 's:' + record.id, at: record.completedAt || record.updatedAt, kind: 'sent', item: record })
        }
      }
      items.sort((a, b) => (a.at || 0) - (b.at || 0))
      return items
    }

    function useLocale(ctx) {
      return React.useSyncExternalStore(
        (notify) => ctx.on('locale/change', notify),
        () => ctx.locale.getLocale().active,
        () => ctx.locale.getLocale().active,
      )
    }

    // -------------------------------------------------------------------- css

    const CSS = `
.lb-app { --lb-accent: var(--dsw-alias-state-business-primary, #4176e6); --lb-accent-text: var(--dsw-alias-label-primary-foreground, #fff); --lb-hover: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2)); --lb-active: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-bg-layer-2)); --lb-side: var(--dsw-alias-bg-module-platform, var(--dsw-alias-bg-layer-1)); --lb-bubble: var(--dsw-alias-bg-module-platform, var(--dsw-alias-bg-layer-2)); position: relative; height: 100%; min-height: 480px; display: flex; flex-direction: column; overflow: hidden; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.45; box-sizing: border-box; }
.lb-app *, .lb-app *::before, .lb-app *::after { box-sizing: border-box; }
.lb-topbar { flex: none; display: flex; align-items: center; gap: 14px; padding: 10px 16px; border-bottom: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); }
.lb-brand { display: flex; align-items: center; gap: 10px; min-width: 0; flex: none; }
.lb-brand-badge { width: 32px; height: 32px; flex: none; display: inline-flex; align-items: center; justify-content: center; border-radius: 9px; background: var(--lb-side); border: 1px solid var(--dsw-alias-border-l2); color: var(--lb-accent); }
.lb-brand-text { min-width: 0; }
.lb-brand-title { font-size: 14px; font-weight: 600; line-height: 1.25; white-space: nowrap; }
.lb-brand-sub { margin-top: 2px; font-size: 11px; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lb-top-center { flex: 1; display: flex; justify-content: center; min-width: 0; }
.lb-status { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; height: 26px; padding: 0 12px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l2); background: var(--lb-side); font-size: 12px; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; }
.lb-status-text { overflow: hidden; text-overflow: ellipsis; }
.lb-status-dot { width: 7px; height: 7px; flex: none; border-radius: 50%; background: var(--dsw-alias-state-idle-primary); }
.lb-status.is-on { color: var(--dsw-alias-state-success-primary); }
.lb-status.is-on .lb-status-dot { background: var(--dsw-alias-state-success-primary); }
.lb-status.is-pending { color: var(--dsw-alias-state-warn-primary); }
.lb-status.is-pending .lb-status-dot { background: var(--dsw-alias-state-warn-primary); }
.lb-status.is-error { color: var(--dsw-alias-state-error-primary); }
.lb-status.is-error .lb-status-dot { background: var(--dsw-alias-state-error-primary); }
.lb-top-actions { display: flex; align-items: center; gap: 8px; flex: none; }
.lb-tbtn { position: relative; display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 10px; border-radius: 8px; border: 1px solid transparent; background: transparent; color: var(--dsw-alias-label-secondary); font-family: inherit; font-size: 12px; cursor: pointer; white-space: nowrap; }
.lb-tbtn:hover { background: var(--lb-hover); color: var(--dsw-alias-label-primary); }
.lb-tbtn.is-on { background: var(--lb-active); color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l2); }
.lb-tbtn-count { display: inline-flex; align-items: center; justify-content: center; min-width: 17px; height: 17px; padding: 0 4px; border-radius: 999px; background: var(--lb-accent); color: var(--lb-accent-text); font-size: 10px; font-weight: 600; }
.lb-banner { flex: none; display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; padding: 8px 16px; font-size: 12px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.lb-banner.is-error { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); color: var(--dsw-alias-state-error-primary); }
.lb-banner-close { border: 0; background: none; color: inherit; cursor: pointer; padding: 0 2px; display: inline-flex; }
.lb-body { flex: 1; min-height: 0; display: flex; position: relative; }
.lb-left { width: 296px; flex: none; display: flex; flex-direction: column; overflow-y: auto; border-right: 1px solid var(--dsw-alias-border-l2); background: var(--lb-side); }
.lb-sec { padding: 14px 14px 13px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.lb-sec:last-of-type { border-bottom: 0; }
.lb-sec-title { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; font-size: 11px; font-weight: 600; letter-spacing: .06em; color: var(--dsw-alias-label-secondary); }
.lb-count { display: inline-flex; align-items: center; justify-content: center; min-width: 16px; height: 16px; padding: 0 5px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); font-size: 10px; color: var(--dsw-alias-label-secondary); }
.lb-device { display: flex; align-items: center; gap: 10px; }
.lb-device-avatar { width: 38px; height: 38px; flex: none; display: inline-flex; align-items: center; justify-content: center; border-radius: 10px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l2); color: var(--lb-accent); }
.lb-device-text { min-width: 0; }
.lb-device-name { font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lb-device-meta { display: flex; align-items: center; gap: 5px; margin-top: 2px; font-size: 11px; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; }
.lb-dot { width: 7px; height: 7px; flex: none; border-radius: 50%; background: var(--dsw-alias-state-idle-primary); }
.lb-dot.is-on { background: var(--dsw-alias-state-success-primary); }
.lb-dot.is-idle { background: var(--dsw-alias-state-idle-primary); }
.lb-dot.is-error { background: var(--dsw-alias-state-error-primary); }
.lb-field { display: flex; flex-direction: column; gap: 5px; margin-top: 10px; min-width: 0; }
.lb-field-row { display: flex; gap: 8px; }
.lb-field-row .lb-field { flex: 1; min-width: 0; }
.lb-label { font-size: 11px; color: var(--dsw-alias-label-secondary); }
.lb-select, .lb-input { width: 100%; height: 32px; padding: 0 10px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font-family: inherit; font-size: 12px; outline: none; }
.lb-input { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.lb-select:focus, .lb-input:focus { border-color: var(--lb-accent); }
.lb-select:disabled, .lb-input:disabled { opacity: .55; cursor: not-allowed; }
.lb-input-sm, .lb-select-sm { height: 30px; font-size: 12px; }
.lb-code { width: 100%; height: 32px; padding: 0 10px; display: block; line-height: 30px; border-radius: 8px; border: 1px dashed var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; user-select: all; }
.lb-code-wrap { margin-top: 10px; }
.lb-code-actions { display: flex; gap: 6px; margin-top: 6px; }
.lb-code-actions .lb-btn { flex: 1; }
.lb-copy-btn { font-weight: 500; }
.lb-icon-btn { width: 28px; height: 28px; flex: none; display: inline-flex; align-items: center; justify-content: center; border-radius: 7px; border: 1px solid transparent; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; padding: 0; }
.lb-icon-btn:hover:not(:disabled) { background: var(--lb-hover); color: var(--dsw-alias-label-primary); }
.lb-icon-btn:disabled { opacity: .45; cursor: not-allowed; }
.lb-hint { margin-top: 7px; font-size: 11px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
.lb-hint.is-error { color: var(--dsw-alias-state-error-primary); }
.lb-btn { display: inline-flex; align-items: center; justify-content: center; gap: 5px; height: 30px; padding: 0 11px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l2); background: transparent; color: var(--dsw-alias-label-primary); font-family: inherit; font-size: 12px; cursor: pointer; white-space: nowrap; }
.lb-btn:hover:not(:disabled) { background: var(--lb-hover); }
.lb-btn:disabled { opacity: .45; cursor: not-allowed; }
.lb-btn-primary { background: var(--lb-accent); border-color: transparent; color: var(--lb-accent-text); }
.lb-btn-primary:hover:not(:disabled) { background: var(--lb-accent); filter: brightness(1.06); }
.lb-btn-danger { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l2)); }
.lb-btn-danger:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); }
.lb-btn-sm { height: 28px; padding: 0 10px; font-size: 12px; }
.lb-btn-xs { height: 24px; padding: 0 8px; font-size: 11px; border-radius: 6px; }
.lb-btn-quiet { border-color: transparent; color: var(--dsw-alias-label-secondary); padding: 0 6px; }
.lb-btn-quiet:hover:not(:disabled) { color: var(--dsw-alias-label-primary); }
.lb-connect { display: flex; gap: 8px; }
.lb-connect .lb-input { flex: 1; }
.lb-sec-recents { padding-bottom: 8px; }
.lb-peer { position: relative; display: flex; align-items: flex-start; gap: 8px; padding: 7px 6px; margin: 0 -4px; border-radius: 8px; }
.lb-peer + .lb-peer { margin-top: 2px; }
.lb-peer:hover { background: var(--lb-hover); }
.lb-peer.is-active { background: var(--lb-active); }
.lb-peer .lb-dot { margin-top: 6px; }
.lb-peer-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; border: 0; background: none; padding: 0; color: inherit; text-align: left; cursor: pointer; font-family: inherit; }
.lb-peer-main:disabled { cursor: default; }
.lb-peer-name { display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lb-peer-sub { font-size: 10.5px; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lb-unread { display: inline-flex; align-items: center; justify-content: center; min-width: 15px; height: 15px; padding: 0 4px; border-radius: 999px; background: var(--lb-accent); color: var(--lb-accent-text); font-size: 9px; font-weight: 600; }
.lb-unread.is-warn { background: var(--lb-active); color: var(--dsw-alias-state-warn-primary); }
.lb-mini-text { height: 24px; padding: 0 7px; flex: none; border-radius: 6px; border: 1px solid var(--dsw-alias-border-l2); background: transparent; color: var(--dsw-alias-label-secondary); font-family: inherit; font-size: 10.5px; cursor: pointer; white-space: nowrap; }
.lb-mini-text:hover:not(:disabled) { background: var(--lb-hover); color: var(--dsw-alias-label-primary); }
.lb-mini-text:disabled { opacity: .45; cursor: not-allowed; }
.lb-peer-actions { display: flex; gap: 2px; flex: none; }
.lb-mini-btn { width: 24px; height: 24px; display: inline-flex; align-items: center; justify-content: center; border: 0; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; padding: 0; }
.lb-mini-btn:hover:not(:disabled) { background: var(--lb-hover); color: var(--dsw-alias-label-primary); }
.lb-mini-btn:disabled { opacity: .45; cursor: not-allowed; }
.lb-peer-menu { display: flex; gap: 10px; padding: 2px 6px 6px 22px; width: 100%; }
.lb-peer-edit { display: flex; align-items: center; gap: 6px; padding: 2px 6px 8px 20px; width: 100%; }
.lb-peer-edit .lb-input { flex: 1; }
.lb-peer-confirm { margin: 0 0 6px 20px; padding: 7px 9px; border-radius: 8px; border: 1px solid var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, transparent); }
.lb-mini-link { border: 0; background: none; padding: 0; color: var(--lb-accent); font-family: inherit; font-size: 11.5px; cursor: pointer; }
.lb-mini-link.is-danger { color: var(--dsw-alias-state-error-primary); }
.lb-mini-link:disabled { opacity: .45; cursor: not-allowed; }
.lb-empty-sm { padding: 8px 2px; font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
.lb-sec-head { width: 100%; display: flex; align-items: center; justify-content: space-between; border: 0; background: none; padding: 0; color: var(--dsw-alias-label-secondary); font-family: inherit; font-size: 11px; font-weight: 600; letter-spacing: .06em; cursor: pointer; }
.lb-sec-chevron { display: inline-flex; transition: transform .15s ease; }
.lb-sec-chevron.is-open { transform: rotate(180deg); }
.lb-form { padding-top: 2px; }
.lb-switch-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; margin-top: 12px; }
.lb-switch-row .lb-hint { margin-top: 3px; }
.lb-switch { position: relative; flex: none; width: 34px; height: 20px; margin-top: 2px; padding: 0; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); cursor: pointer; transition: background .15s; }
.lb-switch.is-on { background: var(--lb-accent); border-color: transparent; }
.lb-switch-knob { position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: var(--dsw-alias-label-secondary); transition: transform .15s, background .15s; }
.lb-switch.is-on .lb-switch-knob { transform: translateX(14px); background: var(--lb-accent-text); }
.lb-form-actions { display: flex; gap: 8px; margin-top: 12px; }
.lb-confirm, .lb-inline-confirm { margin-top: 10px; padding: 9px 10px; border-radius: 8px; border: 1px solid var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, transparent); }
.lb-inline-confirm { display: flex; align-items: center; gap: 8px; margin: 0; border-radius: 0; border-left: 0; border-right: 0; border-top: 0; padding: 8px 16px; }
.lb-inline-confirm > div { flex: 1; min-width: 0; }
.lb-confirm-title { font-size: 12px; font-weight: 500; }
.lb-confirm-hint { margin-top: 2px; font-size: 11px; color: var(--dsw-alias-label-secondary); }
.lb-confirm-actions { display: flex; gap: 6px; margin-top: 8px; }
.lb-side-foot { margin-top: auto; padding: 12px 14px 14px; border-top: 1px solid var(--dsw-alias-border-l1); font-size: 10.5px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }
.lb-center { flex: 1; min-width: 0; display: flex; flex-direction: column; background: var(--dsw-alias-bg-base); }
.lb-chat-head { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 16px; border-bottom: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); }
.lb-chat-peer { display: flex; align-items: center; gap: 9px; min-width: 0; }
.lb-chat-peer .lb-dot { width: 8px; height: 8px; }
.lb-chat-peer-text { min-width: 0; }
.lb-chat-name { font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lb-chat-sub { margin-top: 1px; font-size: 10.5px; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lb-chat-actions { display: flex; align-items: center; gap: 4px; flex: none; }
.lb-timeline { flex: 1; min-height: 0; overflow-y: auto; padding: 16px 20px 10px; display: flex; flex-direction: column; gap: 10px; position: relative; }
.lb-timeline.is-over { background: color-mix(in srgb, var(--lb-accent) 6%, transparent); }
.lb-day { display: flex; align-items: center; justify-content: center; margin: 2px 0 4px; font-size: 10.5px; color: var(--dsw-alias-label-secondary); }
.lb-msg-row { display: flex; width: 100%; }
.lb-msg-row.is-me { justify-content: flex-end; }
.lb-msg-row.is-peer { justify-content: flex-start; }
.lb-bubble { max-width: min(78%, 560px); padding: 7px 11px; border-radius: 10px; font-size: 12.5px; line-height: 1.5; }
.lb-msg-row.is-me .lb-bubble { background: var(--lb-accent); color: var(--lb-accent-text); border-bottom-right-radius: 3px; }
.lb-msg-row.is-peer .lb-bubble { background: var(--lb-bubble); border: 1px solid var(--dsw-alias-border-l2); border-bottom-left-radius: 3px; }
.lb-bubble-text { white-space: pre-wrap; word-break: break-word; }
.lb-bubble-meta { margin-top: 3px; font-size: 9.5px; opacity: .68; text-align: right; }
.lb-filecard { align-self: flex-start; width: min(470px, 92%); border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--lb-side); padding: 10px 12px; }
.lb-filecard.is-done, .lb-filecard.is-sent { background: var(--lb-side); }
.lb-filecard-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
.lb-filecard-title { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lb-filecard-title svg { flex: none; color: var(--dsw-alias-label-secondary); }
.lb-filecard-time { flex: none; font-size: 10px; color: var(--dsw-alias-label-secondary); }
.lb-file-rows { display: flex; flex-direction: column; gap: 6px; }
.lb-file-row { display: flex; align-items: center; gap: 9px; min-width: 0; }
.lb-file-row.is-selectable { cursor: pointer; padding: 3px 4px; margin: -3px -4px; border-radius: 7px; }
.lb-file-row.is-selectable:hover { background: var(--lb-hover); }
.lb-check { width: 13px; height: 13px; flex: none; accent-color: var(--lb-accent); cursor: pointer; }
.lb-filetile { width: 34px; height: 34px; flex: none; display: inline-flex; align-items: center; justify-content: center; border-radius: 8px; font-size: 9px; font-weight: 700; letter-spacing: .02em; color: var(--dsw-alias-label-secondary); background: color-mix(in srgb, currentColor 10%, transparent); border: 1px solid color-mix(in srgb, currentColor 26%, transparent); }
.lb-tone-violet, .lb-tone-blue { color: var(--dsw-alias-state-business-primary); } .lb-tone-amber { color: var(--dsw-alias-state-warn-primary); } .lb-tone-rose { color: var(--dsw-alias-state-error-primary); } .lb-tone-green { color: var(--dsw-alias-state-success-primary); } .lb-tone-cyan { color: var(--dsw-alias-state-business-primary); } .lb-tone-gray { color: var(--dsw-alias-label-secondary); }
.lb-file-name { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lb-file-size { font-size: 10.5px; color: var(--dsw-alias-label-secondary); display: flex; align-items: center; gap: 8px; white-space: nowrap; }
.lb-verified { display: inline-flex; align-items: center; gap: 3px; color: var(--dsw-alias-state-success-primary); }
.lb-verified.is-muted { color: var(--dsw-alias-label-secondary); }
.lb-file-links { display: flex; align-items: center; gap: 6px; flex: none; }
.lb-link-sep { color: var(--dsw-alias-border-l2); font-size: 10px; }
.lb-filecard-hint { margin-top: 8px; display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 10.5px; color: var(--dsw-alias-label-secondary); }
.lb-select-all { display: inline-flex; align-items: center; gap: 5px; cursor: pointer; }
.lb-filecard-actions { display: flex; gap: 8px; margin-top: 9px; }
.lb-file-time { font-size: 10px; color: var(--dsw-alias-label-secondary); margin-left: auto; padding-left: 8px; }
.lb-records-hint { flex: none; padding: 6px 16px 0; text-align: center; font-size: 10px; color: var(--dsw-alias-label-secondary); }
.lb-empty-chat { margin: auto; display: flex; flex-direction: column; align-items: center; gap: 5px; text-align: center; padding: 30px 10px; color: var(--dsw-alias-label-secondary); }
.lb-empty-icon { width: 44px; height: 44px; display: inline-flex; align-items: center; justify-content: center; border-radius: 12px; background: var(--lb-active); color: var(--lb-accent); margin-bottom: 4px; }
.lb-empty-title { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.lb-empty-hint { font-size: 12px; max-width: 320px; line-height: 1.5; }
.lb-composer { flex: none; border-top: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); padding: 10px 16px 12px; }
.lb-composer.is-over { background: color-mix(in srgb, var(--lb-accent) 5%, var(--dsw-alias-bg-layer-1)); }
.lb-pending { border: 1px solid var(--dsw-alias-border-l2); border-radius: 9px; background: var(--lb-side); padding: 7px 9px 8px; margin-bottom: 8px; }
.lb-pending-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
.lb-attach-list { display: flex; flex-wrap: wrap; gap: 6px; }
.lb-attach-chip { display: inline-flex; align-items: center; gap: 7px; max-width: 260px; padding: 4px 6px 4px 5px; border-radius: 8px; background: var(--lb-side); border: 1px solid var(--dsw-alias-border-l2); }
.lb-attach-text { display: flex; flex-direction: column; min-width: 0; }
.lb-attach-name { font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lb-attach-meta { font-size: 10px; color: var(--dsw-alias-label-secondary); }
.lb-chip-close { width: 18px; height: 18px; flex: none; display: inline-flex; align-items: center; justify-content: center; border: 0; border-radius: 5px; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; padding: 0; }
.lb-chip-close:hover { background: var(--lb-hover); color: var(--dsw-alias-state-error-primary); }
.lb-attach-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 7px; }
.lb-drop-hint { font-size: 10.5px; color: var(--dsw-alias-label-secondary); }
.lb-input-row { display: flex; align-items: flex-end; gap: 8px; }
.lb-textarea { flex: 1; min-height: 58px; max-height: 140px; padding: 8px 10px; border-radius: 9px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font-family: inherit; font-size: 12.5px; line-height: 1.5; resize: none; outline: none; }
.lb-textarea:focus { border-color: var(--lb-accent); }
.lb-textarea:disabled { opacity: .6; }
.lb-send-btn { height: 34px; padding: 0 14px; }
.lb-composer-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 5px; font-size: 10px; color: var(--dsw-alias-label-secondary); }
.lb-right { width: 320px; flex: none; display: flex; flex-direction: column; min-height: 0; border-left: 1px solid var(--dsw-alias-border-l2); background: var(--lb-side); }
.lb-queue-head { flex: none; height: 44px; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 12px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.lb-queue-title { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 600; }
.lb-queue-close { display: none; }
.lb-tabs { flex: none; display: flex; gap: 4px; padding: 7px 9px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.lb-tab { flex: 1; height: 27px; display: inline-flex; align-items: center; justify-content: center; gap: 5px; padding: 0 6px; border-radius: 7px; border: 1px solid transparent; background: transparent; color: var(--dsw-alias-label-secondary); font-family: inherit; font-size: 11.5px; cursor: pointer; white-space: nowrap; }
.lb-tab:hover { background: var(--lb-hover); color: var(--dsw-alias-label-primary); }
.lb-tab.is-active { background: var(--lb-active); border-color: var(--dsw-alias-border-l2); color: var(--dsw-alias-label-primary); font-weight: 500; }
.lb-tab-count { display: inline-flex; align-items: center; justify-content: center; min-width: 15px; height: 15px; padding: 0 4px; border-radius: 999px; background: var(--dsw-alias-bg-base); font-size: 9px; color: var(--dsw-alias-label-secondary); }
.lb-queue-summary { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 12px; font-size: 10.5px; color: var(--dsw-alias-label-secondary); border-bottom: 1px solid var(--dsw-alias-border-l1); }
.lb-queue-summary > span { display: inline-flex; align-items: center; gap: 4px; }
.lb-queue-list { flex: 1; min-height: 0; overflow-y: auto; padding: 9px 10px 12px; display: flex; flex-direction: column; gap: 8px; }
.lb-task { border: 1px solid var(--dsw-alias-border-l2); border-radius: 9px; background: var(--dsw-alias-bg-layer-2); padding: 9px 10px; }
.lb-task.is-failed { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l1)); }
.lb-task-name-row { display: flex; align-items: center; gap: 8px; min-width: 0; }
.lb-task-name { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; font-size: 11.5px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lb-task-dir { font-size: 9.5px; font-weight: 400; color: var(--dsw-alias-label-secondary); }
.lb-tag { flex: none; display: inline-flex; align-items: center; height: 18px; padding: 0 6px; border-radius: 999px; font-size: 9.5px; border: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-1); }
.lb-tag.is-active { color: var(--lb-accent); border-color: color-mix(in srgb, var(--lb-accent) 40%, transparent); }
.lb-tag.is-done { color: var(--dsw-alias-state-success-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 40%, transparent); }
.lb-tag.is-warn { color: var(--dsw-alias-state-warn-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 40%, transparent); }
.lb-tag.is-error { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, transparent); }
.lb-bar { height: 4px; margin: 8px 0 6px; border-radius: 999px; background: var(--dsw-alias-border-l1); overflow: hidden; }
.lb-bar-fill { height: 100%; border-radius: 999px; background: var(--lb-accent); transition: width .25s linear; }
.lb-bar-fill.is-error { background: var(--dsw-alias-state-error-primary); }
.lb-task-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 10px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.lb-task-sub { margin-top: 2px; font-size: 10px; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lb-task-sub.is-error { color: var(--dsw-alias-state-error-primary); white-space: normal; }
.lb-task-actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.lb-task-confirm { margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--dsw-alias-border-l1); }
.lb-done-block { margin-top: 4px; padding-top: 10px; border-top: 1px solid var(--dsw-alias-border-l1); }
.lb-done-title { margin-bottom: 6px; font-size: 10.5px; font-weight: 600; color: var(--dsw-alias-label-secondary); }
.lb-done-row { display: flex; align-items: center; gap: 7px; padding: 4px 0; min-width: 0; }
.lb-done-check { width: 16px; height: 16px; flex: none; display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 16%, transparent); color: var(--dsw-alias-state-success-primary); }
.lb-done-name { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lb-done-meta { font-size: 9.5px; color: var(--dsw-alias-label-secondary); }
.lb-queue-foot { flex: none; padding: 8px 12px 10px; border-top: 1px solid var(--dsw-alias-border-l1); font-size: 10px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
.lb-backdrop { position: absolute; inset: 0; z-index: 30; background: rgba(0,0,0,.38); }
.lb-app.is-compact .lb-left { width: 270px; }
.lb-app.is-compact .lb-right { width: 306px; }
.lb-app.is-narrow .lb-right { position: absolute; top: 0; right: 0; bottom: 0; width: min(340px, 88vw); z-index: 31; transform: translateX(105%); transition: transform .18s ease; box-shadow: -10px 0 30px rgba(0,0,0,.28); }
.lb-app.is-narrow .lb-right.is-open { transform: none; }
.lb-app.is-narrow .lb-right:not(.is-open) { pointer-events: none; }
.lb-app.is-narrow .lb-queue-close { display: inline-flex; }
.lb-app.is-narrow .lb-brand-sub { display: none; }
.lb-app.is-wide .lb-right.lb-hidden { display: none; }
.lb-app.is-small .lb-left { width: 250px; }
.lb-app.is-small .lb-tbtn-label { display: none; }
.lb-app.is-small .lb-topbar { gap: 8px; padding: 9px 12px; }
.lb-app.is-small .lb-tbtn { padding: 0 7px; }
.lb-app.is-stacked .lb-body { flex-direction: column; overflow-y: auto; }
.lb-app.is-stacked .lb-left { width: 100%; flex: none; overflow: visible; border-right: 0; border-bottom: 1px solid var(--dsw-alias-border-l2); }
.lb-app.is-stacked .lb-center { min-height: 70vh; }
.lb-app.is-stacked .lb-side-foot { display: none; }
.lb-app.is-stacked .lb-status { display: none; }
`

    function LanIcon({ size, active }) {
      const bridge = useBridge()
      const alert = bridge.state && bridge.state.stats ? bridge.state.stats.alert || 0 : 0
      const color = active ? 'var(--dsw-alias-brand-primary)' : 'currentColor'
      const badgeSize = Math.max(4.2, Math.min(5, (size || 18) * 0.28))
      return h(
        'svg',
        {
          width: size || 18,
          height: size || 18,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: color,
          strokeWidth: 1.7,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('rect', { x: 2.5, y: 5.5, width: 7.5, height: 10, rx: 1.6 }),
        h('rect', { x: 14, y: 8.5, width: 7.5, height: 10, rx: 1.6 }),
        h('path', { d: 'M10 12h3.5' }),
        h('path', { d: 'M11.9 10.4 13.5 12l-1.6 1.6' }),
        alert > 0
          ? h(
              'g',
              null,
              h('circle', { cx: 19, cy: 5, r: badgeSize, fill: 'var(--dsw-alias-state-error-primary)', stroke: 'none' }),
              h(
                'text',
                {
                  x: 19,
                  y: 6.9,
                  fill: '#fff',
                  stroke: 'none',
                  fontSize: '5.6',
                  fontWeight: 700,
                  textAnchor: 'middle',
                  fontFamily: 'sans-serif',
                },
                alert > 9 ? '9+' : String(alert),
              ),
            )
          : null,
      )
    }

    function apply(ctx) {
      ctx.effect(() => {
        const offs = [ctx.locale.register(NS, 'zh', zh), ctx.locale.register(NS, 'en', en)]
        return () => {
          for (const off of offs) {
            try {
              off()
            } catch {}
          }
        }
      }, 'dsh-device-transfer: dictionaries')

      ctx.effect(() => {
        store.start()
        return () => store.stop()
      }, 'dsh-device-transfer: state poller')

      const t = ctx.locale.bind(NS)
      ctx.slots.inject('main', () =>
        ctx.slots.register({ name: 'main', key: PANEL_ID }, () => h(LanBridgePage, { ctx })),
      )
      ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register(
          { name: 'sidebar.panellist', id: PANEL_ID, order: 40, label: () => t('nav') },
          LanIcon,
        ),
      )
    }

    return { inject: ['slots', 'locale', 'layout', 'uiWorkspace'], apply }
  },
})