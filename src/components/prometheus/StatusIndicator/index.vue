<template>
  <span class="status-indicator" :class="statusClass">
    <span class="status-dot"></span>
    <span v-if="showLabel" class="status-label">{{ label }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  status: 'online' | 'offline' | 'unknown' | 'running' | 'stopped' | 'error' | 'healthy' | 'warning' | 'critical' | 'maintenance' | 'active' | 'expired' | 'pending' | 'disabled'
  showLabel?: boolean
}>(), {
  showLabel: true
})

const statusClass = computed(() => `status-${props.status}`)

const label = computed(() => {
  const map: Record<string, string> = {
    online: '在线', offline: '离线', unknown: '未知',
    running: '运行中', stopped: '已停止', error: '异常',
    healthy: '健康', warning: '警告', critical: '严重',
    maintenance: '维护中', active: '生效中', expired: '已过期',
    pending: '待生效', disabled: '已禁用'
  }
  return map[props.status] || props.status
})
</script>

<style scoped>
.status-indicator {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}
.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.status-online .status-dot, .status-running .status-dot, .status-healthy .status-dot, .status-active .status-dot { background-color: #52c41a; box-shadow: 0 0 6px rgba(82, 196, 26, 0.4); }
.status-offline .status-dot, .status-stopped .status-dot, .status-disabled .status-dot, .status-expired .status-dot { background-color: #d9d9d9; }
.status-unknown .status-dot, .status-maintenance .status-dot, .status-pending .status-dot { background-color: #1890ff; }
.status-error .status-dot, .status-critical .status-dot { background-color: #f5222d; box-shadow: 0 0 6px rgba(245, 34, 34, 0.4); }
.status-warning .status-dot { background-color: #faad14; box-shadow: 0 0 6px rgba(250, 173, 20, 0.4); }
.status-label { color: var(--el-text-color-regular); }
</style>
