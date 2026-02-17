export interface NotificationCount {
  noticeUnread: number
  messageUnread: number
  pendingUnread: number
  total: number
}

export interface SysNotification {
  id: string
  userId: string
  category: 'notice' | 'pending'
  type: string
  title: string
  content: string | null
  referenceId: string | null
  referenceType: string | null
  isRead: number
  isHandled: number
  createdAt: string
  readAt: string | null
}

export interface ChatMessageSummary {
  conversationId: string
  name: string
  avatar: string
  lastMessage: string
  lastMessageTime: string
  unread: number
}
