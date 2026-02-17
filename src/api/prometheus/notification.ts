import request from '@/utils/http'

export function fetchNotificationCounts() {
  return request.get({ url: '/api/prometheus/notification/counts' })
}

export function fetchNotices(params?: { page?: number; pageSize?: number }) {
  return request.get({ url: '/api/prometheus/notification/notices', params })
}

export function fetchChatMessageSummaries() {
  return request.get({ url: '/api/prometheus/notification/messages' })
}

export function fetchPending(params?: { page?: number; pageSize?: number }) {
  return request.get({ url: '/api/prometheus/notification/pending', params })
}

export function markNotificationRead(id: string) {
  return request.put({ url: `/api/prometheus/notification/${id}/read` })
}

export function markAllNotificationsRead(category: string) {
  return request.put({ url: '/api/prometheus/notification/read-all', params: { category } })
}

export function handlePending(id: string) {
  return request.put({ url: `/api/prometheus/notification/${id}/handle` })
}
