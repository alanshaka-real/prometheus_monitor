<!-- 通知组件 -->
<template>
  <div
    class="art-notification-panel art-card-sm !shadow-xl"
    :style="{
      transform: show ? 'scaleY(1)' : 'scaleY(0.9)',
      opacity: show ? 1 : 0
    }"
    v-show="visible"
    @click.stop
  >
    <div class="flex-cb px-3.5 mt-3.5">
      <span class="text-base font-medium text-g-800">{{ $t('notice.title') }}</span>
      <span
        class="text-xs text-g-800 px-1.5 py-1 c-p select-none rounded hover:bg-g-200"
        @click="handleMarkAllRead"
      >
        {{ $t('notice.btnRead') }}
      </span>
    </div>

    <ul class="box-border flex items-end w-full h-12.5 px-3.5 border-b-d">
      <li
        v-for="(item, index) in barList"
        :key="index"
        class="h-12 leading-12 mr-5 overflow-hidden text-[13px] text-g-700 c-p select-none"
        :class="{ 'bar-active': barActiveIndex === index }"
        @click="changeBar(index)"
      >
        {{ item.name }} ({{ item.num }})
      </li>
    </ul>

    <div class="w-full h-[calc(100%-95px)]">
      <div class="h-[calc(100%-60px)] overflow-y-scroll scrollbar-thin">
        <!-- 通知 Tab -->
        <ul v-show="barActiveIndex === 0">
          <li
            v-for="item in notificationStore.notices"
            :key="item.id"
            class="box-border flex-c px-3.5 py-3.5 c-p last:border-b-0 hover:bg-g-200/60"
            :class="{ 'opacity-50': item.isRead }"
            @click="handleNoticeClick(item)"
          >
            <div
              class="size-9 leading-9 text-center rounded-lg flex-cc"
              :class="[getNoticeStyle(item.type).iconClass]"
            >
              <ArtSvgIcon class="text-lg !bg-transparent" :icon="getNoticeStyle(item.type).icon" />
            </div>
            <div class="w-[calc(100%-45px)] ml-3.5">
              <h4 class="text-sm font-normal leading-5.5 text-g-900">{{ item.title }}</h4>
              <p class="mt-1.5 text-xs text-g-500">{{ formatTime(item.createdAt) }}</p>
            </div>
          </li>
        </ul>

        <!-- 消息 Tab -->
        <ul v-show="barActiveIndex === 1">
          <li
            v-for="item in notificationStore.messageSummaries"
            :key="item.conversationId"
            class="box-border flex-c px-3.5 py-3.5 c-p last:border-b-0 hover:bg-g-200/60"
            @click="handleMessageClick(item)"
          >
            <div class="w-9 h-9">
              <ElAvatar :size="36" :src="item.avatar || undefined">
                {{ item.name?.charAt(0) }}
              </ElAvatar>
            </div>
            <div class="w-[calc(100%-45px)] ml-3.5">
              <div class="flex-cb">
                <h4 class="text-xs font-normal leading-5.5">{{ item.name }}</h4>
                <span
                  v-if="item.unread > 0"
                  class="min-w-4 h-4 px-1 text-[10px] leading-4 text-center text-white rounded-full bg-danger"
                >
                  {{ item.unread > 99 ? '99+' : item.unread }}
                </span>
              </div>
              <p class="mt-1 text-xs text-g-500 truncate">{{ item.lastMessage }}</p>
            </div>
          </li>
        </ul>

        <!-- 待办 Tab -->
        <ul v-show="barActiveIndex === 2">
          <li
            v-for="item in notificationStore.pendingList"
            :key="item.id"
            class="box-border px-3.5 py-3.5 last:border-b-0"
            :class="{ 'opacity-50': item.isHandled }"
          >
            <div class="flex-cb">
              <h4 class="text-sm">{{ item.title }}</h4>
              <ElButton
                v-if="!item.isHandled"
                size="small"
                type="primary"
                plain
                @click="handlePendingAction(item)"
              >
                处理
              </ElButton>
              <span v-else class="text-xs text-success">已处理</span>
            </div>
            <p class="text-xs text-g-500 mt-1">{{ formatTime(item.createdAt) }}</p>
          </li>
        </ul>

        <!-- 空状态 -->
        <div
          v-show="currentTabIsEmpty"
          class="relative top-25 h-full text-g-500 text-center !bg-transparent"
        >
          <ArtSvgIcon icon="system-uicons:inbox" class="text-5xl" />
          <p class="mt-3.5 text-xs !bg-transparent"
            >{{ $t('notice.text[0]') }}{{ barList[barActiveIndex].name }}</p
          >
        </div>
      </div>

      <div class="relative box-border w-full px-3.5">
        <ElButton class="w-full mt-3" @click="handleViewAll" v-ripple>
          {{ $t('notice.viewAll') }}
        </ElButton>
      </div>
    </div>

    <div class="h-25"></div>
  </div>
</template>

<script setup lang="ts">
  import { computed, ref, watch } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { useNotificationStore } from '@/store/modules/prometheus/notification'
  import { mittBus } from '@/utils/sys'
  import type { SysNotification, ChatMessageSummary } from '@/types/prometheus'

  defineOptions({ name: 'ArtNotification' })

  interface NoticeStyle {
    icon: string
    iconClass: string
  }

  const { t } = useI18n()
  const notificationStore = useNotificationStore()

  const props = defineProps<{
    value: boolean
  }>()

  const emit = defineEmits<{
    'update:value': [value: boolean]
  }>()

  const show = ref(false)
  const visible = ref(false)
  const barActiveIndex = ref(0)

  // Notification type to style mapping
  const noticeStyleMap: Record<string, NoticeStyle> = {
    alert_firing: { icon: 'ri:alarm-warning-line', iconClass: 'bg-danger/12 text-danger' },
    alert_resolved: { icon: 'ri:checkbox-circle-line', iconClass: 'bg-success/12 text-success' },
    deploy_success: { icon: 'ri:rocket-line', iconClass: 'bg-success/12 text-success' },
    deploy_failure: { icon: 'ri:error-warning-line', iconClass: 'bg-danger/12 text-danger' },
    alert_ack_required: {
      icon: 'ri:hand-heart-line',
      iconClass: 'bg-warning/12 text-warning'
    }
  }

  const defaultStyle: NoticeStyle = {
    icon: 'ri:notification-3-line',
    iconClass: 'bg-theme/12 text-theme'
  }

  const getNoticeStyle = (type: string): NoticeStyle => {
    return noticeStyleMap[type] || defaultStyle
  }

  const barList = computed(() => [
    { name: computed(() => t('notice.bar[0]')), num: notificationStore.counts.noticeUnread },
    { name: computed(() => t('notice.bar[1]')), num: notificationStore.counts.messageUnread },
    { name: computed(() => t('notice.bar[2]')), num: notificationStore.counts.pendingUnread }
  ])

  const currentTabIsEmpty = computed(() => {
    const dataSources = [
      notificationStore.notices,
      notificationStore.messageSummaries,
      notificationStore.pendingList
    ]
    return dataSources[barActiveIndex.value]?.length === 0
  })

  const changeBar = (index: number) => {
    barActiveIndex.value = index
  }

  const formatTime = (time: string) => {
    if (!time) return ''
    const date = new Date(time)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / 60000)
    if (minutes < 1) return '刚刚'
    if (minutes < 60) return `${minutes}分钟前`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}小时前`
    return date.toLocaleDateString()
  }

  const handleNoticeClick = (item: SysNotification) => {
    if (!item.isRead) {
      notificationStore.markRead(item.id)
    }
  }

  const handleMessageClick = (item: ChatMessageSummary) => {
    // Open chat window with this conversation
    mittBus.emit('openChat', item.conversationId)
    emit('update:value', false)
  }

  const handlePendingAction = (item: SysNotification) => {
    notificationStore.handlePending(item.id)
  }

  const handleMarkAllRead = () => {
    const categories = ['notice', 'notice', 'pending']
    notificationStore.markAllRead(categories[barActiveIndex.value])
  }

  const handleViewAll = () => {
    emit('update:value', false)
  }

  // Load data when panel opens
  const loadData = () => {
    notificationStore.loadCounts()
    notificationStore.loadNotices()
    notificationStore.loadMessageSummaries()
    notificationStore.loadPending()
  }

  // Animation
  const showNotice = (open: boolean) => {
    if (open) {
      visible.value = true
      loadData()
      setTimeout(() => {
        show.value = true
      }, 5)
    } else {
      show.value = false
      setTimeout(() => {
        visible.value = false
      }, 350)
    }
  }

  watch(
    () => props.value,
    (newValue) => {
      showNotice(newValue)
    }
  )
</script>

<style scoped>
  @reference '@styles/core/tailwind.css';

  .art-notification-panel {
    @apply absolute
    top-14.5
    right-5
    w-90
    h-125
    overflow-hidden
    transition-all
    duration-300
    origin-top
    will-change-[top,left]
    max-[640px]:top-[65px]
    max-[640px]:right-0
    max-[640px]:w-full
    max-[640px]:h-[80vh];
  }

  .bar-active {
    color: var(--theme-color) !important;
    border-bottom: 2px solid var(--theme-color);
  }

  .scrollbar-thin::-webkit-scrollbar {
    width: 5px !important;
  }

  .dark .scrollbar-thin::-webkit-scrollbar-track {
    background-color: var(--default-box-color);
  }

  .dark .scrollbar-thin::-webkit-scrollbar-thumb {
    background-color: #222 !important;
  }
</style>
