<template>
  <el-drawer v-model="visible" title="PromQL 模板库" size="720px" :destroy-on-close="false">
    <div class="template-browser">
      <div class="browser-body">
        <!-- Left: Category Navigation -->
        <div class="category-nav">
          <div
            v-for="node in treeData"
            :key="node.category"
            class="category-item"
            :class="{ active: activeCategory === node.category }"
            @click="selectCategory(node)"
          >
            <span class="category-label">{{ node.category }}</span>
            <el-tag size="small" type="info" round>{{ countTemplates(node) }}</el-tag>
          </div>
        </div>

        <!-- Right: Template List -->
        <div class="template-list">
          <div v-if="!activeCategoryNode" class="empty-hint">
            <el-empty description="请选择左侧分类" :image-size="80" />
          </div>
          <template v-else>
            <el-collapse v-model="expandedSubs">
              <el-collapse-item
                v-for="sub in activeCategoryNode.subCategories"
                :key="sub.subCategory"
                :name="sub.subCategory"
              >
                <template #title>
                  <span class="sub-title">{{ sub.subCategory }}</span>
                  <el-tag size="small" class="ml-2">{{ sub.templates.length }}</el-tag>
                </template>
                <div
                  v-for="tpl in sub.templates"
                  :key="tpl.id"
                  class="template-card"
                  :class="{ selected: selectedTemplate?.id === tpl.id }"
                  @click="selectTemplate(tpl)"
                >
                  <div class="template-header">
                    <span class="template-name">{{ tpl.name }}</span>
                    <el-tag v-if="tpl.unitFormat !== 'none'" size="small" type="success">{{ unitLabel(tpl.unitFormat) }}</el-tag>
                  </div>
                  <div class="template-desc">{{ tpl.description }}</div>
                </div>
              </el-collapse-item>
            </el-collapse>
          </template>
        </div>
      </div>

      <!-- Bottom: Instance Selection & Preview -->
      <div v-if="selectedTemplate" class="browser-footer">
        <div class="instance-section">
          <span class="section-label">实例选择:</span>
          <el-select
            v-model="selectedInstances"
            multiple
            filterable
            clearable
            placeholder="不选则匹配全部实例"
            style="flex: 1"
            size="small"
            :loading="loadingInstances"
          >
            <el-option
              v-for="inst in instances"
              :key="inst.id"
              :label="inst.address + ' (' + inst.name + ')'"
              :value="inst.address"
            >
              <div class="instance-option">
                <span>{{ inst.address }}</span>
                <span class="instance-name">{{ inst.name }}</span>
                <el-tag :type="inst.status === 'running' ? 'success' : 'danger'" size="small" round>
                  {{ inst.status === 'running' ? '在线' : '离线' }}
                </el-tag>
              </div>
            </el-option>
          </el-select>
        </div>
        <div class="preview-section">
          <span class="section-label">预览:</span>
          <div class="preview-query">{{ previewQuery }}</div>
        </div>
        <div class="action-section">
          <el-button type="primary" @click="handleApply">应用到编辑器</el-button>
        </div>
      </div>
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { fetchTemplateTree, fetchExporterInstances } from '@/api/prometheus/query'
import type { TemplateTreeNode, TemplateItem, ExporterInstance, UnitFormat } from '@/types/prometheus/query'

const visible = defineModel<boolean>('visible', { default: false })

const emit = defineEmits<{
  apply: [payload: { query: string; unit: string; unitFormat: UnitFormat }]
}>()

const treeData = ref<TemplateTreeNode[]>([])
const activeCategory = ref('')
const expandedSubs = ref<string[]>([])
const selectedTemplate = ref<TemplateItem | null>(null)
const selectedInstances = ref<string[]>([])
const instances = ref<ExporterInstance[]>([])
const loadingInstances = ref(false)
const loading = ref(false)

const activeCategoryNode = computed(() =>
  treeData.value.find(n => n.category === activeCategory.value) || null
)

const previewQuery = computed(() => {
  if (!selectedTemplate.value) return ''
  let q = selectedTemplate.value.query
  const instancePattern = selectedInstances.value.length > 0
    ? selectedInstances.value.join('|')
    : '.*'
  q = q.replace(/\{\{instance\}\}/g, instancePattern)
  return q
})

const countTemplates = (node: TemplateTreeNode) =>
  node.subCategories.reduce((sum, s) => sum + s.templates.length, 0)

const unitLabel = (format: UnitFormat) => {
  const labels: Record<string, string> = {
    percent: '%',
    bytes_iec: 'bytes',
    duration: 'time',
    bps: 'bps',
    ops: 'ops/s',
    number: 'num',
    none: ''
  }
  return labels[format] || format
}

const loadTree = async () => {
  loading.value = true
  try {
    const res = await fetchTemplateTree()
    treeData.value = (res as any)?.data || []
    if (treeData.value.length > 0) {
      selectCategory(treeData.value[0])
    }
  } catch (e) {
    // ignore
  } finally {
    loading.value = false
  }
}

const selectCategory = (node: TemplateTreeNode) => {
  activeCategory.value = node.category
  expandedSubs.value = node.subCategories.map(s => s.subCategory)
  selectedTemplate.value = null
  selectedInstances.value = []
}

const selectTemplate = async (tpl: TemplateItem) => {
  selectedTemplate.value = tpl
  selectedInstances.value = []
  // Load instances for this exporter type
  const categoryNode = activeCategoryNode.value
  if (categoryNode?.exporterType) {
    loadingInstances.value = true
    try {
      const res = await fetchExporterInstances(categoryNode.exporterType)
      instances.value = (res as any)?.data || []
    } catch (e) {
      instances.value = []
    } finally {
      loadingInstances.value = false
    }
  }
}

const handleApply = () => {
  if (!selectedTemplate.value) return
  emit('apply', {
    query: previewQuery.value,
    unit: selectedTemplate.value.unit,
    unitFormat: selectedTemplate.value.unitFormat
  })
  visible.value = false
}

watch(visible, (val) => {
  if (val && treeData.value.length === 0) {
    loadTree()
  }
})
</script>

<style scoped>
.template-browser {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.browser-body {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}
.category-nav {
  width: 160px;
  border-right: 1px solid var(--el-border-color-lighter);
  overflow-y: auto;
  padding: 8px 0;
  flex-shrink: 0;
}
.category-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  cursor: pointer;
  transition: background 0.2s;
  font-size: 13px;
}
.category-item:hover {
  background: var(--el-fill-color-light);
}
.category-item.active {
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-weight: 500;
}
.category-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.template-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px 16px;
}
.sub-title {
  font-weight: 500;
  font-size: 14px;
}
.template-card {
  padding: 10px 12px;
  margin: 4px 0;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}
.template-card:hover {
  border-color: var(--el-color-primary-light-5);
  background: var(--el-fill-color-lighter);
}
.template-card.selected {
  border-color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
}
.template-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
}
.template-name {
  font-weight: 500;
  font-size: 13px;
}
.template-desc {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.browser-footer {
  border-top: 1px solid var(--el-border-color-lighter);
  padding: 12px 16px;
  flex-shrink: 0;
}
.instance-section {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}
.section-label {
  font-size: 13px;
  color: var(--el-text-color-regular);
  white-space: nowrap;
}
.preview-section {
  margin-bottom: 10px;
}
.preview-query {
  font-family: monospace;
  font-size: 12px;
  background: var(--el-fill-color);
  padding: 8px 12px;
  border-radius: 4px;
  margin-top: 4px;
  word-break: break-all;
  max-height: 80px;
  overflow-y: auto;
}
.action-section {
  text-align: right;
}
.instance-option {
  display: flex;
  align-items: center;
  gap: 8px;
}
.instance-name {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.empty-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}
</style>
