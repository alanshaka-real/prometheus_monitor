<template>
  <div class="dashboard-grid">
    <div
      v-for="(panel, index) in panels"
      :key="panel.id"
      class="grid-panel"
      :class="{
        'grid-panel--dragging': editable && dragIndex === index,
        'grid-panel--drag-over': editable && dragOverIndex === index && dragIndex !== index,
        'grid-panel--editable': editable
      }"
      :style="getPanelStyle(panel)"
      :draggable="editable"
      @dragstart="onDragStart($event, index)"
      @dragenter.prevent="onDragEnter(index)"
      @dragover.prevent="onDragOver($event, index)"
      @dragleave="onDragLeave(index)"
      @drop.prevent="onDrop(index)"
      @dragend="onDragEnd"
    >
      <div class="panel-header">
        <span class="panel-title">
          <el-icon v-if="editable" class="drag-handle"><Rank /></el-icon>
          {{ panel.title }}
        </span>
        <div class="panel-actions">
          <el-dropdown v-if="editable" trigger="click" @command="(cmd: string) => handleCommand(cmd, panel, index)">
            <el-icon class="action-btn"><MoreFilled /></el-icon>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="edit">编辑</el-dropdown-item>
                <el-dropdown-item command="duplicate">复制</el-dropdown-item>
                <el-dropdown-item command="move-up" :disabled="index === 0">上移</el-dropdown-item>
                <el-dropdown-item command="move-down" :disabled="index === panels.length - 1">下移</el-dropdown-item>
                <el-dropdown-item command="delete" divided>删除</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>
      <div class="panel-content">
        <slot :panel="panel">
          <MetricChart :type="panel.type" :data="getChartData(panel)" :height="getContentHeight(panel)" :unit="panel.options?.unit" :thresholds="panel.thresholds" :show-legend="panel.options?.showLegend" :fill-opacity="panel.options?.fillOpacity" :stack-mode="panel.options?.stackMode" />
        </slot>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { MoreFilled, Rank } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import MetricChart from '@/components/prometheus/MetricChart/index.vue'
import type { Panel } from '@/types/prometheus'
import { rangeQuery } from '@/api/prometheus/query'

// Time constants (seconds)
const SECONDS_PER_HOUR = 3600
const SECONDS_PER_DAY = 86400
const SECONDS_PER_WEEK = 604800

const props = withDefaults(defineProps<{
  panels: Panel[]
  editable?: boolean
  columns?: number
  timeRange?: { from: string; to: string; label: string }
  instanceId?: string
}>(), {
  editable: false,
  columns: 12
})

const emit = defineEmits<{
  'edit-panel': [panel: Panel]
  'delete-panel': [panelId: string]
  'reorder': [panels: Panel[]]
  'duplicate-panel': [panel: Panel]
  'move-panel': [fromIndex: number, toIndex: number]
}>()

// Panel data cache
const panelData = ref(new Map<string, any>())

/**
 * Parse timeRange prop into start/end/step for PromQL range queries.
 * Supports relative strings like 'now-1h' and absolute datetime strings.
 */
const parseTimeRange = () => {
  const now = Math.floor(Date.now() / 1000)
  let start = now - SECONDS_PER_HOUR
  let end = now

  if (props.timeRange) {
    const from = props.timeRange.from
    const to = props.timeRange.to

    // Parse 'from'
    if (from.startsWith('now-')) {
      const match = from.match(/^now-(\d+)([smhd])$/)
      if (match) {
        const val = parseInt(match[1])
        const unit = match[2]
        const multiplier = unit === 's' ? 1 : unit === 'm' ? 60 : unit === 'h' ? SECONDS_PER_HOUR : SECONDS_PER_DAY
        start = now - val * multiplier
      }
    } else if (from !== 'now') {
      const ts = new Date(from).getTime() / 1000
      if (!isNaN(ts)) start = ts
    }

    // Parse 'to'
    if (to === 'now') {
      end = now
    } else {
      const ts = new Date(to).getTime() / 1000
      if (!isNaN(ts)) end = ts
    }
  }

  // Auto-calculate step based on duration
  const duration = end - start
  let step = '15s'
  if (duration > SECONDS_PER_WEEK) step = '5m'
  else if (duration > SECONDS_PER_DAY) step = '1m'
  else if (duration > SECONDS_PER_HOUR * 6) step = '30s'

  return { start, end, step }
}

const loadAllPanelData = async () => {
  const { start, end, step } = parseTimeRange()
  const promises = props.panels
    .filter((panel) => !!panel.promql)
    .map((panel) =>
      rangeQuery({ query: panel.promql, start, end, step, instanceId: props.instanceId || undefined })
        .then((res) => {
          if (res.data) {
            panelData.value.set(panel.id, res.data)
          }
          return { panelId: panel.id, status: 'fulfilled' as const }
        })
    )

  const results = await Promise.allSettled(promises)
  const rejected = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected')

  if (rejected.length > 0 && rejected.length < promises.length) {
    ElMessage.warning(`${rejected.length} 个面板数据加载失败`)
  } else if (rejected.length > 0 && rejected.length === promises.length) {
    ElMessage.error('所有面板数据加载失败，请检查数据源连接')
  }
}

// Expose refresh method so parent can trigger data reload
const refresh = () => {
  if (props.panels.length > 0) {
    loadAllPanelData()
  }
}

defineExpose({ refresh })

onMounted(() => {
  if (props.panels.length > 0) {
    loadAllPanelData()
  }
})

onUnmounted(() => {
  panelData.value.clear()
})

// Reload data when panels structure changes (new panel added/removed)
watch(() => props.panels.length, () => {
  loadAllPanelData()
})

// Reload data when time range changes
watch(() => props.timeRange, () => {
  loadAllPanelData()
}, { deep: true })

// Reload data when instance changes
watch(() => props.instanceId, () => {
  loadAllPanelData()
})

// Drag and drop state
const dragIndex = ref<number | null>(null)
const dragOverIndex = ref<number | null>(null)

const onDragStart = (event: DragEvent, index: number) => {
  if (!props.editable) return
  dragIndex.value = index
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', String(index))
  }
}

const onDragEnter = (index: number) => {
  if (!props.editable || dragIndex.value === null) return
  dragOverIndex.value = index
}

const onDragOver = (event: DragEvent, index: number) => {
  if (!props.editable || dragIndex.value === null) return
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move'
  }
  dragOverIndex.value = index
}

const onDragLeave = (index: number) => {
  if (dragOverIndex.value === index) {
    dragOverIndex.value = null
  }
}

const onDrop = (targetIndex: number) => {
  if (!props.editable || dragIndex.value === null || dragIndex.value === targetIndex) {
    dragIndex.value = null
    dragOverIndex.value = null
    return
  }
  const newPanels = [...props.panels]
  const [movedPanel] = newPanels.splice(dragIndex.value, 1)
  newPanels.splice(targetIndex, 0, movedPanel)
  emit('reorder', newPanels)
  dragIndex.value = null
  dragOverIndex.value = null
}

const onDragEnd = () => {
  dragIndex.value = null
  dragOverIndex.value = null
}

const getPanelStyle = (panel: Panel) => {
  const colSpan = panel.size?.w || 6
  const rowSpan = panel.size?.h || 4
  return {
    gridColumn: `span ${colSpan}`,
    minHeight: `${rowSpan * 60}px`
  }
}

const getContentHeight = (panel: Panel) => {
  return (panel.size?.h || 4) * 60 - 40
}

const getChartData = (panel: Panel) => {
  return panelData.value.get(panel.id) || null
}

const handleCommand = (cmd: string, panel: Panel, index: number) => {
  if (cmd === 'edit') emit('edit-panel', panel)
  if (cmd === 'delete') emit('delete-panel', panel.id)
  if (cmd === 'duplicate') emit('duplicate-panel', panel)
  if (cmd === 'move-up' && index > 0) emit('move-panel', index, index - 1)
  if (cmd === 'move-down' && index < props.panels.length - 1) emit('move-panel', index, index + 1)
}
</script>

<style scoped>
.dashboard-grid {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 12px;
  padding: 4px;
}
.grid-panel {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  overflow: hidden;
  transition: opacity 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease, transform 0.15s ease;
}
.grid-panel--editable {
  cursor: grab;
}
.grid-panel--editable:active {
  cursor: grabbing;
}
.grid-panel--dragging {
  opacity: 0.4;
  box-shadow: none;
  transform: scale(0.98);
}
.grid-panel--drag-over {
  border-color: var(--el-color-primary);
  box-shadow: 0 0 0 2px var(--el-color-primary-light-5);
  transform: scale(1.01);
}
.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  border-bottom: 1px solid var(--el-border-color-extra-light);
}
.panel-title {
  font-size: 13px;
  font-weight: 500;
  color: var(--el-text-color-primary);
  display: flex;
  align-items: center;
  gap: 6px;
}
.drag-handle {
  color: var(--el-text-color-placeholder);
  cursor: grab;
  font-size: 14px;
}
.drag-handle:hover {
  color: var(--el-text-color-secondary);
}
.panel-actions {
  display: flex;
  gap: 4px;
}
.action-btn {
  cursor: pointer;
  color: var(--el-text-color-secondary);
}
.action-btn:hover {
  color: var(--el-color-primary);
}
.panel-content {
  padding: 8px;
}
</style>
