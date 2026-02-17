export interface ChatConversation {
  id: string
  type: 'private' | 'group'
  name: string
  avatar: string
  targetUserId?: string
  online?: boolean
  lastMessage: string
  lastMessageTime: string | null
  unread: number
  muted: number
  createdAt: string | null
}

export interface ChatMessage {
  id: string
  conversationId: string
  senderId: string
  senderName: string
  senderAvatar: string
  content: string
  type: 'text' | 'image' | 'file' | 'system'
  replyToId: string | null
  createdAt: string
}

export interface ChatContact {
  id: string
  username: string
  nickName: string | null
  realName: string | null
  avatar: string
  online: boolean
}

export interface CreateConversationParams {
  type: 'private' | 'group'
  name?: string
  memberIds: string[]
}

export interface SendMessageParams {
  content: string
  type?: string
}
