<!-- 系统聊天窗口 -->
<template>
  <div>
    <ElDrawer v-model="isDrawerVisible" :size="isMobile ? '100%' : '720px'" :with-header="false">
      <div class="flex h-full">
        <!-- 左侧：会话列表 -->
        <div class="w-60 shrink-0 border-r border-g-200 dark:border-g-700 flex flex-col" :class="{ 'hidden': isMobile && currentConversation }">
          <div class="px-3 py-3 border-b border-g-200 dark:border-g-700">
            <div class="flex-cb mb-2">
              <span class="text-base font-medium">消息</span>
              <ElIcon class="c-p text-g-500 hover:text-theme" :size="18" @click="showContactsPanel = !showContactsPanel">
                <Plus />
              </ElIcon>
            </div>
            <ElInput
              v-model="searchKeyword"
              placeholder="搜索会话"
              size="small"
              :prefix-icon="Search"
              clearable
            />
          </div>

          <!-- 会话列表 -->
          <div class="flex-1 overflow-y-auto [&::-webkit-scrollbar]:!w-1">
            <div
              v-for="conv in filteredConversations"
              :key="conv.id"
              class="flex items-center gap-2.5 px-3 py-2.5 c-p hover:bg-g-200/60 transition-colors"
              :class="{ 'bg-theme/8': currentConversation?.id === conv.id }"
              @click="handleSelectConversation(conv)"
            >
              <div class="relative shrink-0">
                <ElAvatar :size="36" :src="conv.avatar || undefined">
                  {{ conv.name?.charAt(0) }}
                </ElAvatar>
                <div
                  v-if="conv.online"
                  class="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full !bg-success border-2 border-white dark:border-g-800"
                ></div>
              </div>
              <div class="flex-1 min-w-0">
                <div class="flex-cb">
                  <span class="text-sm font-medium truncate">{{ conv.name }}</span>
                  <span class="text-[10px] text-g-500 shrink-0">{{ formatShortTime(conv.lastMessageTime) }}</span>
                </div>
                <div class="flex-cb mt-0.5">
                  <span class="text-xs text-g-500 truncate">{{ conv.lastMessage || '暂无消息' }}</span>
                  <span
                    v-if="conv.unread > 0"
                    class="min-w-4 h-4 px-1 text-[10px] leading-4 text-center text-white rounded-full !bg-danger shrink-0 ml-1"
                  >
                    {{ conv.unread > 99 ? '99+' : conv.unread }}
                  </span>
                </div>
              </div>
            </div>
            <div v-if="filteredConversations.length === 0" class="text-center text-g-500 text-xs mt-10">
              暂无会话
            </div>
          </div>
        </div>

        <!-- 联系人面板 -->
        <div
          v-if="showContactsPanel"
          class="absolute left-60 top-0 w-56 h-full bg-box border-r border-g-200 dark:border-g-700 z-10 flex flex-col"
          :class="{ 'left-0': isMobile }"
        >
          <div class="px-3 py-3 border-b border-g-200 dark:border-g-700 flex-cb">
            <span class="text-sm font-medium">联系人</span>
            <ElIcon class="c-p" :size="16" @click="showContactsPanel = false">
              <Close />
            </ElIcon>
          </div>
          <div class="px-3 py-2">
            <ElInput
              v-model="contactSearchKeyword"
              placeholder="搜索用户"
              size="small"
              clearable
              @input="handleContactSearch"
            />
          </div>
          <div class="flex-1 overflow-y-auto">
            <div
              v-for="contact in chatStore.contacts"
              :key="contact.id"
              class="flex items-center gap-2 px-3 py-2 c-p hover:bg-g-200/60"
              @click="startPrivateChat(contact)"
            >
              <div class="relative shrink-0">
                <ElAvatar :size="32" :src="contact.avatar || undefined">
                  {{ (contact.nickName || contact.username)?.charAt(0) }}
                </ElAvatar>
                <div
                  v-if="contact.online"
                  class="absolute -bottom-0.5 -right-0.5 size-2 rounded-full !bg-success border-2 border-white dark:border-g-800"
                ></div>
              </div>
              <div class="min-w-0">
                <div class="text-sm truncate">{{ contact.nickName || contact.username }}</div>
                <div class="text-[10px] text-g-500">{{ contact.online ? '在线' : '离线' }}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 右侧：聊天区域 -->
        <div class="flex-1 flex flex-col min-w-0">
          <!-- 聊天头部 -->
          <div class="px-4 py-3 border-b border-g-200 dark:border-g-700 flex-cb shrink-0">
            <div v-if="currentConversation" class="flex-c gap-2">
              <ElIcon v-if="isMobile" class="c-p mr-1" :size="20" @click="chatStore.currentConversationId = null">
                <ArrowLeft />
              </ElIcon>
              <span class="text-base font-medium">{{ currentConversation.name }}</span>
              <div
                v-if="currentConversation.type === 'private'"
                class="h-2 w-2 rounded-full"
                :class="currentConversation.online ? 'bg-success/100' : 'bg-g-400'"
              ></div>
              <span v-if="typingUser" class="text-xs text-g-500 ml-2">{{ typingUser }} 正在输入...</span>
            </div>
            <div v-else class="text-g-500">选择一个会话开始聊天</div>
            <ElIcon class="c-p" :size="20" @click="closeChat">
              <Close />
            </ElIcon>
          </div>

          <!-- 消息区域 -->
          <div
            class="flex-1 overflow-y-auto px-4 py-4 [&::-webkit-scrollbar]:!w-1"
            ref="messageContainer"
            v-if="currentConversation"
          >
            <div v-if="chatStore.messagesTotal > chatStore.messages.length" class="text-center mb-4">
              <ElButton size="small" text @click="loadMoreMessages">加载更多</ElButton>
            </div>
            <template v-for="message in chatStore.messages" :key="message.id">
              <div
                :class="[
                  'mb-5 flex w-full items-start gap-2',
                  message.senderId === currentUserId ? 'flex-row-reverse' : 'flex-row'
                ]"
              >
                <ElAvatar :size="32" :src="message.senderAvatar || undefined" class="shrink-0">
                  {{ message.senderName?.charAt(0) }}
                </ElAvatar>
                <div
                  :class="[
                    'flex max-w-[70%] flex-col',
                    message.senderId === currentUserId ? 'items-end' : 'items-start'
                  ]"
                >
                  <div
                    :class="[
                      'mb-1 flex gap-2 text-xs',
                      message.senderId === currentUserId ? 'flex-row-reverse' : 'flex-row'
                    ]"
                  >
                    <span class="font-medium">{{ message.senderName }}</span>
                    <span class="text-g-600">{{ formatMessageTime(message.createdAt) }}</span>
                  </div>
                  <div
                    :class="[
                      'rounded-md px-3.5 py-2.5 text-sm leading-[1.4] text-g-900',
                      message.senderId === currentUserId
                        ? 'message-right bg-theme/15'
                        : 'message-left bg-g-300/50'
                    ]"
                  >{{ message.content }}</div>
                </div>
              </div>
            </template>
          </div>

          <!-- 空状态 -->
          <div v-else class="flex-1 flex-cc text-g-500">
            <ArtSvgIcon icon="ri:chat-3-line" class="text-5xl mb-4" />
            <p class="text-sm">选择一个会话或发起新聊天</p>
          </div>

          <!-- 输入区域 -->
          <div v-if="currentConversation" class="px-4 py-3 border-t border-g-200 dark:border-g-700 shrink-0">
            <ElInput
              v-model="messageText"
              type="textarea"
              :rows="3"
              placeholder="输入消息，按 Enter 发送"
              resize="none"
              @keyup.enter.exact.prevent="handleSendMessage"
              @input="handleTyping"
            />
            <div class="mt-2 flex-cb">
              <div class="flex-c">
                <ArtSvgIcon icon="ri:image-line" class="mr-4 c-p text-g-600 text-lg" />
                <ArtSvgIcon icon="ri:emotion-happy-line" class="c-p text-g-600 text-lg" />
              </div>
              <ElButton type="primary" @click="handleSendMessage" v-ripple class="min-w-20">发送</ElButton>
            </div>
          </div>
        </div>
      </div>
    </ElDrawer>
  </div>
</template>

<script setup lang="ts">
  import { Close, Plus, Search, ArrowLeft } from '@element-plus/icons-vue'
  import { mittBus } from '@/utils/sys'
  import { useChatStore } from '@/store/modules/prometheus/chat'
  import { useUserStore } from '@/store/modules/user'
  import { useMessageWebSocket } from '@/hooks/useMessageWebSocket'
  import type { ChatConversation, ChatMessage } from '@/types/prometheus'

  defineOptions({ name: 'ArtChatWindow' })

  const MOBILE_BREAKPOINT = 640
  const SCROLL_DELAY = 100

  const { width } = useWindowSize()
  const isMobile = computed(() => width.value < MOBILE_BREAKPOINT)

  const chatStore = useChatStore()
  const userStore = useUserStore()
  const { sendChatMessage, sendMarkRead, sendTyping, on, off } = useMessageWebSocket()

  const isDrawerVisible = ref(false)
  const messageText = ref('')
  const messageContainer = ref<HTMLElement | null>(null)
  const searchKeyword = ref('')
  const showContactsPanel = ref(false)
  const contactSearchKeyword = ref('')
  const typingUser = ref('')
  let typingTimer: ReturnType<typeof setTimeout> | null = null

  const currentUserId = computed(() => userStore.info?.userId || '')
  const currentConversation = computed(() => chatStore.currentConversation)

  const filteredConversations = computed(() => {
    if (!searchKeyword.value) return chatStore.conversations
    const kw = searchKeyword.value.toLowerCase()
    return chatStore.conversations.filter((c) => c.name?.toLowerCase().includes(kw))
  })

  const scrollToBottom = () => {
    nextTick(() => {
      setTimeout(() => {
        if (messageContainer.value) {
          messageContainer.value.scrollTop = messageContainer.value.scrollHeight
        }
      }, SCROLL_DELAY)
    })
  }

  const formatMessageTime = (time: string) => {
    if (!time) return ''
    const date = new Date(time)
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const formatShortTime = (time: string | null) => {
    if (!time) return ''
    const date = new Date(time)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / 60000)
    if (minutes < 1) return '刚刚'
    if (minutes < 60) return `${minutes}分`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}时`
    return date.toLocaleDateString([], { month: 'numeric', day: 'numeric' })
  }

  const handleSelectConversation = async (conv: ChatConversation) => {
    await chatStore.selectConversation(conv.id)
    sendMarkRead(conv.id)
    scrollToBottom()
  }

  const handleSendMessage = () => {
    const text = messageText.value.trim()
    if (!text || !currentConversation.value) return

    sendChatMessage(currentConversation.value.id, text)
    messageText.value = ''
    scrollToBottom()
  }

  const loadMoreMessages = () => {
    if (!currentConversation.value) return
    const currentPage = Math.ceil(chatStore.messages.length / 30) + 1
    chatStore.loadMessages(currentConversation.value.id, currentPage, 30)
  }

  let lastTypingTime = 0
  const handleTyping = () => {
    if (!currentConversation.value) return
    const now = Date.now()
    if (now - lastTypingTime > 3000) {
      sendTyping(currentConversation.value.id)
      lastTypingTime = now
    }
  }

  const handleContactSearch = () => {
    chatStore.loadContacts(contactSearchKeyword.value || undefined)
  }

  const startPrivateChat = async (contact: { id: string }) => {
    showContactsPanel.value = false
    await chatStore.openPrivateChat(contact.id)
    scrollToBottom()
  }

  // WebSocket message handlers
  const onChatMessage = (data: ChatMessage) => {
    chatStore.addIncomingMessage(data)
    if (data.conversationId === currentConversation.value?.id) {
      scrollToBottom()
      // Auto-mark as read if chat is open
      sendMarkRead(data.conversationId, data.id)
    }
  }

  const onTyping = (data: { conversationId: string; username: string }) => {
    if (data.conversationId === currentConversation.value?.id) {
      typingUser.value = data.username
      if (typingTimer) clearTimeout(typingTimer)
      typingTimer = setTimeout(() => {
        typingUser.value = ''
      }, 3000)
    }
  }

  const onUserOnline = (data: { userId: string }) => {
    chatStore.conversations.forEach((c) => {
      if (c.targetUserId === data.userId) c.online = true
    })
  }

  const onUserOffline = (data: { userId: string }) => {
    chatStore.conversations.forEach((c) => {
      if (c.targetUserId === data.userId) c.online = false
    })
  }

  const openChat = (conversationId?: string) => {
    isDrawerVisible.value = true
    chatStore.loadConversations()
    chatStore.loadContacts()
    if (conversationId && typeof conversationId === 'string') {
      chatStore.selectConversation(conversationId).then(scrollToBottom)
    } else {
      scrollToBottom()
    }
  }

  const closeChat = () => {
    isDrawerVisible.value = false
  }

  onMounted(() => {
    mittBus.on('openChat', openChat)
    on('chat_message', onChatMessage)
    on('typing', onTyping)
    on('user_online', onUserOnline)
    on('user_offline', onUserOffline)
  })

  onUnmounted(() => {
    mittBus.off('openChat', openChat)
    off('chat_message', onChatMessage)
    off('typing', onTyping)
    off('user_online', onUserOnline)
    off('user_offline', onUserOffline)
    if (typingTimer) clearTimeout(typingTimer)
  })
</script>
