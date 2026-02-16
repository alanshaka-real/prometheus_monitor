<template>
  <el-dialog :model-value="modelValue" title="添加仪表盘到项目" width="600px" destroy-on-close @update:model-value="emit('update:modelValue', $event)">
    <div class="mb-3">
      <el-input v-model="searchKeyword" placeholder="搜索仪表盘" clearable prefix-icon="Search" />
    </div>

    <div v-loading="loading" class="dashboard-select-list">
      <div v-if="filteredDashboards.length === 0" class="text-center text-gray-400 py-8">
        暂无可添加的仪表盘
      </div>
      <div
        v-for="dash in filteredDashboards"
        :key="dash.id"
        class="dashboard-select-item"
        :class="{ selected: selectedIds.includes(dash.id) }"
        @click="toggleSelect(dash.id)"
      >
        <div class="flex items-center gap-2">
          <el-checkbox :model-value="selectedIds.includes(dash.id)" @click.stop @change="toggleSelect(dash.id)" />
          <div>
            <div class="font-medium">{{ dash.name }}</div>
            <div class="text-xs text-gray-400">{{ dash.description || '暂无描述' }}</div>
          </div>
        </div>
        <div class="flex items-center gap-1">
          <el-tag v-for="tag in (dash.tags || []).slice(0, 3)" :key="tag" size="small" type="info">{{ tag }}</el-tag>
          <span class="text-xs text-gray-400">{{ dash.panels?.length || 0 }} 面板</span>
        </div>
      </div>
    </div>

    <div v-if="selectedIds.length > 0" class="mt-3 text-sm text-gray-500">
      已选择 {{ selectedIds.length }} 个仪表盘
    </div>

    <template #footer>
      <el-button @click="emit('update:modelValue', false)">取消</el-button>
      <el-button type="primary" :disabled="selectedIds.length === 0" :loading="publishing" @click="handlePublish">
        添加 {{ selectedIds.length > 0 ? `(${selectedIds.length})` : '' }}
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { fetchDashboards } from '@/api/prometheus/dashboard'
import { publishDashboardToWorkspace } from '@/api/prometheus/workspace'
import type { Dashboard } from '@/types/prometheus'

const props = defineProps<{
  modelValue: boolean
  workspaceId: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  published: []
}>()

const loading = ref(false)
const publishing = ref(false)
const allDashboards = ref<Dashboard[]>([])
const selectedIds = ref<string[]>([])
const searchKeyword = ref('')

const filteredDashboards = computed(() => {
  if (!searchKeyword.value) return allDashboards.value
  const kw = searchKeyword.value.toLowerCase()
  return allDashboards.value.filter(d =>
    d.name.toLowerCase().includes(kw) || (d.description || '').toLowerCase().includes(kw)
  )
})

const loadDashboards = async () => {
  loading.value = true
  try {
    const res = await fetchDashboards()
    const data = res.data
    allDashboards.value = Array.isArray(data) ? data : (data as any)?.list || []
  } catch (e) {
    // ignore
  } finally {
    loading.value = false
  }
}

watch(() => props.modelValue, (val) => {
  if (val) {
    selectedIds.value = []
    searchKeyword.value = ''
    loadDashboards()
  }
})

const toggleSelect = (id: string) => {
  const idx = selectedIds.value.indexOf(id)
  if (idx >= 0) {
    selectedIds.value.splice(idx, 1)
  } else {
    selectedIds.value.push(id)
  }
}

const handlePublish = async () => {
  if (selectedIds.value.length === 0) return
  publishing.value = true
  try {
    let successCount = 0
    let failCount = 0
    for (const dashId of selectedIds.value) {
      try {
        await publishDashboardToWorkspace(props.workspaceId, dashId)
        successCount++
      } catch {
        failCount++
      }
    }
    if (successCount > 0) {
      ElMessage.success(`成功添加 ${successCount} 个仪表盘${failCount > 0 ? `，${failCount} 个失败（可能已存在）` : ''}`)
    } else {
      ElMessage.warning('添加失败，仪表盘可能已存在于项目中')
    }
    emit('update:modelValue', false)
    emit('published')
  } catch (e) {
    ElMessage.error('添加失败')
  } finally {
    publishing.value = false
  }
}
</script>

<style scoped>
.dashboard-select-list {
  max-height: 400px;
  overflow-y: auto;
}
.dashboard-select-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  margin-bottom: 8px;
  cursor: pointer;
  transition: all 0.2s;
}
.dashboard-select-item:hover {
  border-color: var(--el-color-primary-light-5);
}
.dashboard-select-item.selected {
  border-color: var(--el-color-primary);
  background-color: var(--el-color-primary-light-9);
}
</style>
