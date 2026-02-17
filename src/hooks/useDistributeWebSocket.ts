import { ref, onUnmounted } from 'vue'
import type { DistributeWebSocketMessage, TaskProgressMessage, TaskLogMessage, TaskStatusMessage } from '@/types/prometheus/distribute'
import { useUserStore } from '@/store/modules/user'

export function useDistributeWebSocket(taskId: string) {
  const connected = ref(false)
  const authenticated = ref(false)
  const progressMap = ref<Record<string, TaskProgressMessage>>({})
  const logs = ref<TaskLogMessage[]>([])
  const statusMap = ref<Record<string, TaskStatusMessage>>({})

  let ws: WebSocket | null = null
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null
  let pingTimer: ReturnType<typeof setInterval> | null = null
  let stopped = false

  function connect() {
    if (stopped) return

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const host = window.location.host
    const url = `${protocol}//${host}/ws/distribute?taskId=${taskId}`

    authenticated.value = false
    ws = new WebSocket(url)

    ws.onopen = () => {
      // Send auth message immediately after connection
      const userStore = useUserStore()
      const token = userStore.accessToken
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'auth', token }))
      }
    }

    ws.onmessage = (event: MessageEvent) => {
      if (event.data === 'pong') return

      try {
        const message = JSON.parse(event.data)

        // Handle auth result
        if (message.type === 'auth_result') {
          if (message.success) {
            authenticated.value = true
            connected.value = true
            // Start ping after successful authentication
            pingTimer = setInterval(() => {
              if (ws?.readyState === WebSocket.OPEN) {
                ws.send('ping')
              }
            }, 30000)
          } else {
            console.warn('WebSocket authentication failed:', message.message)
            // Connection will be closed by server
          }
          return
        }

        // Handle normal messages only if authenticated
        if (authenticated.value) {
          handleMessage(message as DistributeWebSocketMessage)
        }
      } catch (e) {
        console.warn('Failed to parse WebSocket message:', e)
      }
    }

    ws.onclose = () => {
      connected.value = false
      authenticated.value = false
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
    authenticated,
    progressMap,
    logs,
    statusMap,
    connect,
    disconnect,
    clearLogs
  }
}
