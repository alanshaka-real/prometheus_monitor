<template>
  <el-dialog v-model="visible" title="从模板创建仪表盘" width="720px" destroy-on-close>
    <el-steps :active="currentStep" align-center class="mb-6">
      <el-step title="模板信息" />
      <el-step title="选择面板" />
      <el-step title="确认创建" />
    </el-steps>

    <!-- Step 1: Template Preview -->
    <div v-if="currentStep === 0" class="step-content">
      <div v-if="template" class="template-preview">
        <div class="flex items-center gap-3 mb-4">
          <span class="text-lg font-medium">{{ template.name }}</span>
          <el-tag size="small">{{ template.category }}</el-tag>
          <el-tag v-if="template.exporterType" size="small" type="warning">{{ template.exporterType }}</el-tag>
        </div>
        <div class="text-sm text-gray-500 mb-4">{{ template.description }}</div>
        <div class="flex items-center gap-2 mb-4">
          <el-tag v-for="tag in template.tags" :key="tag" size="small" type="info">{{ tag }}</el-tag>
        </div>
        <div class="info-grid">
          <div class="info-item">
            <span class="info-label">版本</span>
            <span class="info-value">v{{ template.version }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">面板数量</span>
            <span class="info-value">{{ template.panels?.length || template.panelCount || 0 }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Step 2: Panel Selection -->
    <div v-if="currentStep === 1" class="step-content">
      <div class="flex items-center justify-between mb-3">
        <span class="text-sm text-gray-500">选择要包含的面板（可取消不需要的面板）</span>
        <div class="flex gap-2">
          <el-button size="small" @click="selectAllPanels">全选</el-button>
          <el-button size="small" @click="deselectAllPanels">取消全选</el-button>
        </div>
      </div>
      <div class="panel-select-list">
        <div
          v-for="(panel, idx) in templatePanels"
          :key="panel.id"
          class="panel-select-item"
          :class="{ disabled: !selectedPanelIds.has(panel.id) }"
        >
          <el-checkbox
            :model-value="selectedPanelIds.has(panel.id)"
            @change="togglePanelSelect(panel.id)"
          />
          <div class="panel-select-info">
            <span class="font-medium text-sm">{{ idx + 1 }}. {{ panel.title }}</span>
            <span class="text-xs text-gray-400 font-mono ml-2">{{ panel.type }}</span>
          </div>
          <span class="text-xs text-gray-400 font-mono" style="max-width: 300px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
            {{ panel.promql }}
          </span>
        </div>
      </div>
      <div class="mt-3 text-sm text-gray-500">
        已选 {{ selectedPanelIds.size }} / {{ templatePanels.length }} 个面板
      </div>
    </div>

    <!-- Step 3: Confirm & Create -->
    <div v-if="currentStep === 2" class="step-content">
      <el-form label-width="100px">
        <el-form-item label="仪表盘名称">
          <el-input v-model="dashboardName" placeholder="输入仪表盘名称" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="dashboardDesc" type="textarea" :rows="2" placeholder="可选描述" />
        </el-form-item>
        <el-form-item label="标签">
          <div class="flex gap-1 flex-wrap">
            <el-tag v-for="tag in dashboardTags" :key="tag" closable @close="removeTag(tag)">{{ tag }}</el-tag>
            <el-input
              v-if="tagInputVisible"
              ref="tagInputRef"
              v-model="tagInputValue"
              size="small"
              style="width: 100px"
              @keyup.enter="addTag"
              @blur="addTag"
            />
            <el-button v-else size="small" @click="showTagInput">+ 添加标签</el-button>
          </div>
        </el-form-item>
      </el-form>
      <div class="confirm-summary">
        <div class="text-sm">
          <span class="text-gray-500">基于模板：</span>
          <span class="font-medium">{{ template?.name }}</span>
        </div>
        <div class="text-sm">
          <span class="text-gray-500">包含面板：</span>
          <span class="font-medium">{{ selectedPanelIds.size }} 个</span>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="flex justify-between w-full">
        <el-button v-if="currentStep > 0" @click="currentStep--">上一步</el-button>
        <div v-else></div>
        <div class="flex gap-2">
          <el-button @click="visible = false">取消</el-button>
          <el-button v-if="currentStep < 2" type="primary" @click="currentStep++">下一步</el-button>
          <el-button v-else type="primary" :loading="creating" @click="handleCreate">确认创建</el-button>
        </div>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { createDashboard } from '@/api/prometheus/dashboard'
import type { DashboardTemplate, Panel } from '@/types/prometheus'

const visible = defineModel<boolean>('visible', { default: false })
const props = defineProps<{
  template: DashboardTemplate | null
}>()

const router = useRouter()
const currentStep = ref(0)
const creating = ref(false)
const selectedPanelIds = ref(new Set<string>())

// Step 3 form
const dashboardName = ref('')
const dashboardDesc = ref('')
const dashboardTags = ref<string[]>([])
const tagInputVisible = ref(false)
const tagInputValue = ref('')
const tagInputRef = ref()

const templatePanels = computed<Panel[]>(() => {
  return props.template?.panels || []
})

watch(visible, (val) => {
  if (val && props.template) {
    currentStep.value = 0
    dashboardName.value = props.template.name
    dashboardDesc.value = props.template.description || ''
    dashboardTags.value = [...(props.template.tags || [])]
    // Select all panels by default
    selectedPanelIds.value = new Set(templatePanels.value.map(p => p.id))
  }
})

const selectAllPanels = () => {
  selectedPanelIds.value = new Set(templatePanels.value.map(p => p.id))
}

const deselectAllPanels = () => {
  selectedPanelIds.value = new Set()
}

const togglePanelSelect = (id: string) => {
  const s = new Set(selectedPanelIds.value)
  if (s.has(id)) {
    s.delete(id)
  } else {
    s.add(id)
  }
  selectedPanelIds.value = s
}

const showTagInput = () => {
  tagInputVisible.value = true
  nextTick(() => tagInputRef.value?.focus())
}

const addTag = () => {
  const val = tagInputValue.value.trim()
  if (val && !dashboardTags.value.includes(val)) {
    dashboardTags.value.push(val)
  }
  tagInputVisible.value = false
  tagInputValue.value = ''
}

const removeTag = (tag: string) => {
  dashboardTags.value = dashboardTags.value.filter(t => t !== tag)
}

const handleCreate = async () => {
  if (!dashboardName.value.trim()) {
    ElMessage.warning('请输入仪表盘名称')
    return
  }
  creating.value = true
  try {
    const selectedPanels = templatePanels.value.filter(p => selectedPanelIds.value.has(p.id))
    // Re-layout panels in 2-column grid
    let y = 0
    let rowMaxH = 0
    const layoutPanels = selectedPanels.map((p, idx) => {
      const colIdx = idx % 2
      const x = colIdx * 6
      // Start new row every 2 panels
      if (colIdx === 0 && idx > 0) {
        y += rowMaxH
        rowMaxH = 0
      }
      const h = p.size?.h || 4
      rowMaxH = Math.max(rowMaxH, h)
      return { ...p, position: { x, y } }
    })

    const res = await createDashboard({
      name: dashboardName.value,
      description: dashboardDesc.value,
      panels: layoutPanels,
      tags: dashboardTags.value
    })
    ElMessage.success('仪表盘创建成功')
    visible.value = false
    if ((res as any)?.data?.id) {
      router.push(`/prometheus/dashboard/editor/${(res as any).data.id}`)
    }
  } catch (e) {
    ElMessage.error('创建失败')
  } finally {
    creating.value = false
  }
}
</script>

<style scoped>
.step-content {
  min-height: 300px;
}
.info-grid {
  display: flex;
  gap: 24px;
}
.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.info-label {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.info-value {
  font-size: 14px;
  font-weight: 500;
}
.panel-select-list {
  max-height: 360px;
  overflow-y: auto;
}
.panel-select-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  border-radius: 6px;
  transition: background-color 0.15s;
}
.panel-select-item:hover {
  background-color: var(--el-fill-color-light);
}
.panel-select-item.disabled {
  opacity: 0.5;
}
.panel-select-info {
  flex-shrink: 0;
  min-width: 180px;
}
.confirm-summary {
  background: var(--el-fill-color-lighter);
  border-radius: 8px;
  padding: 16px;
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
</style>
