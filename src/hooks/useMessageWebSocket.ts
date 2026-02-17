import { ref, onUnmounted } from 'vue'
import { useUserStore } from '@/store/modules/user'
import { useNotificationStore } from '@/store/modules/prometheus/notification'

export function useMessageWebSocket() {
  const connected = ref(false)
  const authenticated = ref(false)

  let ws: WebSocket | null = null
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null
  let pingTimer: ReturnType<typeof setInterval> | null = null
  let stopped = false

  // Message handlers registered by consumers
  const messageHandlers: Map<string, Set<(data: any) => void>> = new Map()

  function on(type: string, handler: (data: any) => void) {
    if (!messageHandlers.has(type)) {
      messageHandlers.set(type, new Set())
    }
    messageHandlers.get(type)!.add(handler)
  }

  function off(type: string, handler: (data: any) => void) {
    messageHandlers.get(type)?.delete(handler)
  }

  function emit(type: string, data: any) {
    messageHandlers.get(type)?.forEach((handler) => handler(data))
  }

  function connect() {
    if (stopped) return

    const userStore = useUserStore()
    if (!userStore.accessToken) return

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const host = window.location.host
    const url = `${protocol}//${host}/ws/message`

    authenticated.value = false
    ws = new WebSocket(url)

    ws.onopen = () => {
      const token = userStore.accessToken
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'auth', token }))
      }
    }

    ws.onmessage = (event: MessageEvent) => {
      if (event.data === 'pong') return

      try {
        const message = JSON.parse(event.data)

        if (message.type === 'auth_result') {
          if (message.success) {
            authenticated.value = true
            connected.value = true
            pingTimer = setInterval(() => {
              if (ws?.readyState === WebSocket.OPEN) {
                ws.send('ping')
              }
            }, 30000)
          }
          return
        }

        if (!authenticated.value) return

        // Route messages
        handleIncomingMessage(message)
      } catch (e) {
        console.warn('Failed to parse WebSocket message:', e)
      }
    }

    ws.onclose = () => {
      connected.value = false
      authenticated.value = false
      if (pingTimer) {
        clearInterval(pingTimer)
        pingTimer = null
      }
      if (!stopped) {
        reconnectTimer = setTimeout(connect, 5000)
      }
    }

    ws.onerror = () => {
      connected.value = false
    }
  }

  function handleIncomingMessage(message: any) {
    const notificationStore = useNotificationStore()

    switch (message.type) {
      case 'chat_message':
        emit('chat_message', message.data)
        break
      case 'typing':
        emit('typing', message.data)
        break
      case 'read_receipt':
        emit('read_receipt', message.data)
        break
      case 'notification':
        emit('notification', message.data)
        notificationStore.loadCounts()
        break
      case 'notification_count':
        notificationStore.updateCounts(message.data)
        break
      case 'user_online':
        emit('user_online', message)
        break
      case 'user_offline':
        emit('user_offline', message)
        break
    }
  }

  function send(data: any) {
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(typeof data === 'string' ? data : JSON.stringify(data))
    }
  }

  function sendChatMessage(conversationId: string, content: string) {
    send({ type: 'chat_message', conversationId, content })
  }

  function sendMarkRead(conversationId: string, messageId?: string) {
    send({ type: 'mark_read', conversationId, messageId })
  }

  function sendTyping(conversationId: string) {
    send({ type: 'typing', conversationId })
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
    authenticated.value = false
  }

  onUnmounted(() => {
    disconnect()
  })

  return {
    connected,
    authenticated,
    connect,
    disconnect,
    send,
    sendChatMessage,
    sendMarkRead,
    sendTyping,
    on,
    off
  }
}
