import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { NotificationCount, SysNotification, ChatMessageSummary } from '@/types/prometheus'
import {
  fetchNotificationCounts,
  fetchNotices,
  fetchChatMessageSummaries,
  fetchPending,
  markNotificationRead,
  markAllNotificationsRead,
  handlePending as handlePendingApi
} from '@/api/prometheus/notification'

export const useNotificationStore = defineStore('prometheusNotification', () => {
  const counts = ref<NotificationCount>({ noticeUnread: 0, messageUnread: 0, pendingUnread: 0, total: 0 })
  const notices = ref<SysNotification[]>([])
  const messageSummaries = ref<ChatMessageSummary[]>([])
  const pendingList = ref<SysNotification[]>([])
  const loading = ref(false)

  const loadCounts = async () => {
    try {
      const res: any = await fetchNotificationCounts()
      counts.value = res.data
    } catch (e) {
      // ignore
    }
  }

  const updateCounts = (data: NotificationCount) => {
    counts.value = data
  }

  const loadNotices = async (page = 1, pageSize = 20) => {
    loading.value = true
    try {
      const res: any = await fetchNotices({ page, pageSize })
      notices.value = res.data.list
    } finally {
      loading.value = false
    }
  }

  const loadMessageSummaries = async () => {
    try {
      const res: any = await fetchChatMessageSummaries()
      messageSummaries.value = res.data.list
    } catch (e) {
      // ignore
    }
  }

  const loadPending = async (page = 1, pageSize = 20) => {
    loading.value = true
    try {
      const res: any = await fetchPending({ page, pageSize })
      pendingList.value = res.data.list
    } finally {
      loading.value = false
    }
  }

  const markRead = async (id: string) => {
    await markNotificationRead(id)
    const notice = notices.value.find((n) => n.id === id)
    if (notice) notice.isRead = 1
    const pending = pendingList.value.find((n) => n.id === id)
    if (pending) pending.isRead = 1
    await loadCounts()
  }

  const markAllRead = async (category: string) => {
    await markAllNotificationsRead(category)
    if (category === 'notice') {
      notices.value.forEach((n) => (n.isRead = 1))
    }
    await loadCounts()
  }

  const handlePending = async (id: string) => {
    await handlePendingApi(id)
    const pending = pendingList.value.find((n) => n.id === id)
    if (pending) {
      pending.isHandled = 1
      pending.isRead = 1
    }
    await loadCounts()
  }

  return {
    counts,
    notices,
    messageSummaries,
    pendingList,
    loading,
    loadCounts,
    updateCounts,
    loadNotices,
    loadMessageSummaries,
    loadPending,
    markRead,
    markAllRead,
    handlePending
  }
})
