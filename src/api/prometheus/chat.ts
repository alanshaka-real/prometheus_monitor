import request from '@/utils/http'

export function fetchContacts(keyword?: string) {
  return request.get({ url: '/api/prometheus/chat/contacts', params: keyword ? { keyword } : undefined })
}

export function fetchConversations() {
  return request.get({ url: '/api/prometheus/chat/conversations' })
}

export function createConversation(data: { type: string; name?: string; memberIds: string[] }) {
  return request.post({ url: '/api/prometheus/chat/conversations', params: data })
}

export function fetchMessages(conversationId: string, params?: { page?: number; pageSize?: number }) {
  return request.get({ url: `/api/prometheus/chat/conversations/${conversationId}/messages`, params })
}

export function sendMessage(conversationId: string, data: { content: string; type?: string }) {
  return request.post({ url: `/api/prometheus/chat/conversations/${conversationId}/messages`, params: data })
}

export function markConversationRead(conversationId: string) {
  return request.put({ url: `/api/prometheus/chat/conversations/${conversationId}/read` })
}

export function findPrivateConversation(targetUserId: string) {
  return request.get({ url: '/api/prometheus/chat/conversations/find-private', params: { targetUserId } })
}
