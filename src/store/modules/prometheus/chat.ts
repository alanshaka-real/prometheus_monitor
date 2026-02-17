import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { ChatConversation, ChatMessage, ChatContact } from '@/types/prometheus'
import {
  fetchContacts,
  fetchConversations,
  fetchMessages,
  sendMessage as sendMessageApi,
  markConversationRead as markReadApi,
  findPrivateConversation
} from '@/api/prometheus/chat'

export const useChatStore = defineStore('prometheusChat', () => {
  const conversations = ref<ChatConversation[]>([])
  const contacts = ref<ChatContact[]>([])
  const currentConversationId = ref<string | null>(null)
  const messages = ref<ChatMessage[]>([])
  const messagesTotal = ref(0)
  const loading = ref(false)

  const currentConversation = computed(
    () => conversations.value.find((c) => c.id === currentConversationId.value) || null
  )

  const totalUnread = computed(() => conversations.value.reduce((sum, c) => sum + c.unread, 0))

  const loadContacts = async (keyword?: string) => {
    try {
      const res: any = await fetchContacts(keyword)
      contacts.value = res.data
    } catch (e) {
      // ignore
    }
  }

  const loadConversations = async () => {
    try {
      const res: any = await fetchConversations()
      conversations.value = res.data
    } catch (e) {
      // ignore
    }
  }

  const loadMessages = async (conversationId: string, page = 1, pageSize = 30) => {
    loading.value = true
    try {
      const res: any = await fetchMessages(conversationId, { page, pageSize })
      if (page === 1) {
        messages.value = res.data.list
      } else {
        // Prepend older messages
        messages.value = [...res.data.list, ...messages.value]
      }
      messagesTotal.value = res.data.total
    } finally {
      loading.value = false
    }
  }

  const selectConversation = async (conversationId: string) => {
    currentConversationId.value = conversationId
    await loadMessages(conversationId)
    // Mark as read
    try {
      await markReadApi(conversationId)
      const conv = conversations.value.find((c) => c.id === conversationId)
      if (conv) conv.unread = 0
    } catch (e) {
      // ignore
    }
  }

  const sendMessage = async (conversationId: string, content: string) => {
    const res: any = await sendMessageApi(conversationId, { content })
    return res.data as ChatMessage
  }

  const openPrivateChat = async (targetUserId: string) => {
    const res: any = await findPrivateConversation(targetUserId)
    const conv = res.data as ChatConversation
    // Add to conversations if not already there
    if (!conversations.value.find((c) => c.id === conv.id)) {
      conversations.value.unshift(conv)
    }
    await selectConversation(conv.id)
    return conv
  }

  const addIncomingMessage = (msg: ChatMessage) => {
    if (msg.conversationId === currentConversationId.value) {
      // Add to current chat
      if (!messages.value.find((m) => m.id === msg.id)) {
        messages.value.push(msg)
      }
    }
    // Update conversation list
    const conv = conversations.value.find((c) => c.id === msg.conversationId)
    if (conv) {
      conv.lastMessage = msg.content
      conv.lastMessageTime = msg.createdAt
      if (msg.conversationId !== currentConversationId.value) {
        conv.unread++
      }
      // Move to top
      const idx = conversations.value.indexOf(conv)
      if (idx > 0) {
        conversations.value.splice(idx, 1)
        conversations.value.unshift(conv)
      }
    } else {
      // Reload conversations to get the new one
      loadConversations()
    }
  }

  return {
    conversations,
    contacts,
    currentConversationId,
    messages,
    messagesTotal,
    loading,
    currentConversation,
    totalUnread,
    loadContacts,
    loadConversations,
    loadMessages,
    selectConversation,
    sendMessage,
    openPrivateChat,
    addIncomingMessage
  }
})
