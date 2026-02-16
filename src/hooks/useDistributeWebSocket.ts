import { ref, onUnmounted } from 'vue'
import type { DistributeWebSocketMessage, TaskProgressMessage, TaskLogMessage, TaskStatusMessage } from '@/types/prometheus/distribute'
import { useUserStore } from '@/store/modules/user'

export function useDistributeWebSocket(taskId: string) {
  const connected = ref(false)
  const progressMap = ref<Record<string, TaskProgressMessage>>({})
  const logs = ref<TaskLogMessage[]>([])
  const statusMap = ref<Record<string, TaskStatusMessage>>({})

  let ws: WebSocket | null = null
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null
  let pingTimer: ReturnType<typeof setInterval> | null = null
  let stopped = false

  function connect() {
    if (stopped) return

    const userStore = useUserStore()
    const token = userStore.accessToken
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const host = window.location.host
    const url = `${protocol}//${host}/ws/distribute?token=${token}&taskId=${taskId}`

    ws = new WebSocket(url)

    ws.onopen = () => {
      connected.value = true
      // Start ping
      pingTimer = setInterval(() => {
        if (ws?.readyState === WebSocket.OPEN) {
          ws.send('ping')
        }
      }, 30000)
    }

    ws.onmessage = (event: MessageEvent) => {
      if (event.data === 'pong') return

      try {
        const message: DistributeWebSocketMessage = JSON.parse(event.data)
        handleMessage(message)
      } catch (e) {
        console.warn('Failed to parse WebSocket message:', e)
      }
    }

    ws.onclose = () => {
      connected.value = false
      clearInterval(pingTimer!)
      pingTimer = null
      if (!stopped) {
        reconnectTimer = setTimeout(connect, 5000)
      }
    }

    ws.onerror = () => {
      connected.value = false
    }
  }

  function handleMessage(message: DistributeWebSocketMessage) {
    switch (message.type) {
      case 'progress':
        progressMap.value[message.detailId] = message
        break
      case 'log':
        logs.value.push(message)
        break
      case 'status':
        statusMap.value[message.detailId] = message
        break
    }
  }

  function disconnect() {
    stopped = true
    if (reconnectTimer) {
      clearTimeout(reconnectTimer)
      reconnectTimer = null
    }
    if (pingTimer) {
      clearInterval(pingTimer)
      pingTimer = null
    }
    if (ws) {
      ws.close(1000, 'Normal close')
      ws = null
    }
    connected.value = false
  }

  function clearLogs() {
    logs.value = []
  }

  onUnmounted(() => {
    disconnect()
  })

  return {
    connected,
    progressMap,
    logs,
    statusMap,
    connect,
    disconnect,
    clearLogs
  }
}
