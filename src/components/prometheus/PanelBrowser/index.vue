<template>
  <el-drawer v-model="visible" title="面板模板库" size="75%" direction="rtl" destroy-on-close>
    <div class="panel-browser">
      <!-- Search bar -->
      <div class="browser-header">
        <el-input v-model="searchKeyword" placeholder="搜索面板名称 / PromQL" clearable prefix-icon="Search" style="width: 300px" />
        <div class="selected-info" v-if="selectedPanels.length > 0">
          <el-tag type="primary">已选 {{ selectedPanels.length }} 个面板</el-tag>
          <el-button size="small" @click="selectedPanels = []">清空</el-button>
        </div>
      </div>

      <div class="browser-body">
        <!-- Left: Category tree -->
        <div class="category-tree">
          <div
            class="tree-item"
            :class="{ active: !activeCategory }"
            @click="activeCategory = ''; activeExporterType = ''"
          >
            <el-icon><Grid /></el-icon>
            <span>全部面板</span>
            <el-badge :value="totalCount" type="info" />
          </div>
          <div
            v-for="cat in categoryTree"
            :key="cat.label"
            class="tree-item"
            :class="{ active: activeCategory === cat.label }"
            @click="activeCategory = cat.label; activeExporterType = cat.exporterType || ''"
          >
            <el-icon><Monitor /></el-icon>
            <span>{{ cat.label }}</span>
            <el-badge :value="cat.count" type="info" />
          </div>
        </div>

        <!-- Middle: Panel card grid -->
        <div class="panel-grid-container">
          <div v-if="loading" class="flex items-center justify-center py-12">
            <el-icon class="is-loading" :size="24"><Loading /></el-icon>
          </div>
          <div v-else-if="filteredPanels.length === 0" class="flex items-center justify-center py-12 text-gray-400">
            暂无匹配的面板模板
          </div>
          <div v-else class="panel-grid">
            <div
              v-for="panel in filteredPanels"
              :key="panel.id"
              class="panel-card"
              :class="{ selected: isSelected(panel.id) }"
              @click="toggleSelect(panel)"
            >
              <div class="panel-card-header">
                <div class="chart-type-icon">
                  <el-icon :size="16">
                    <TrendCharts v-if="panel.chartType === 'line'" />
                    <Histogram v-else-if="panel.chartType === 'bar'" />
                    <Odometer v-else-if="panel.chartType === 'gauge'" />
                    <DataLine v-else-if="panel.chartType === 'stat'" />
                    <PieChart v-else-if="panel.chartType === 'pie'" />
                    <Grid v-else />
                  </el-icon>
                </div>
                <span class="panel-name">{{ panel.name }}</span>
                <el-checkbox
                  :model-value="isSelected(panel.id)"
                  @click.stop
                  @change="toggleSelect(panel)"
                />
              </div>
              <div class="panel-card-body">
                <div class="promql-preview">{{ panel.promql }}</div>
              </div>
              <div class="panel-card-footer">
                <el-tag size="small" type="info">{{ panel.chartType }}</el-tag>
                <el-tag v-if="panel.unit" size="small">{{ panel.unit }}</el-tag>
                <el-tag size="small" type="warning">{{ panel.subCategory || panel.category }}</el-tag>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Bottom: Actions -->
      <div class="browser-footer">
        <span class="text-sm text-gray-500">共 {{ filteredPanels.length }} 个面板</span>
        <el-button type="primary" :disabled="selectedPanels.length === 0" @click="handleConfirm">
          添加 {{ selectedPanels.length }} 个面板到仪表盘
        </el-button>
      </div>
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { Grid, Monitor, Loading, TrendCharts, Histogram, Odometer, DataLine, PieChart } from '@element-plus/icons-vue'
import { fetchPanelTemplates, fetchPanelTemplateTree } from '@/api/prometheus/panel'
import type { PanelTemplate, PanelCategoryTreeNode } from '@/types/prometheus'

const visible = defineModel<boolean>('visible', { default: false })

const emit = defineEmits<{
  select: [panels: PanelTemplate[]]
}>()

const loading = ref(false)
const allPanels = ref<PanelTemplate[]>([])
const categoryTree = ref<PanelCategoryTreeNode[]>([])
const searchKeyword = ref('')
const activeCategory = ref('')
const activeExporterType = ref('')
const selectedPanels = ref<PanelTemplate[]>([])

const totalCount = computed(() => allPanels.value.length)

const filteredPanels = computed(() => {
  return allPanels.value.filter(p => {
    if (activeCategory.value && p.category !== activeCategory.value) return false
    if (searchKeyword.value) {
      const kw = searchKeyword.value.toLowerCase()
      if (!p.name.toLowerCase().includes(kw) && !p.promql.toLowerCase().includes(kw) && !(p.description || '').toLowerCase().includes(kw)) return false
    }
    return true
  })
})

const isSelected = (id: string) => selectedPanels.value.some(p => p.id === id)

const toggleSelect = (panel: PanelTemplate) => {
  const idx = selectedPanels.value.findIndex(p => p.id === panel.id)
  if (idx !== -1) {
    selectedPanels.value.splice(idx, 1)
  } else {
    selectedPanels.value.push(panel)
  }
}

const loadData = async () => {
  loading.value = true
  try {
    const [panelsRes, treeRes] = await Promise.all([
      fetchPanelTemplates(),
      fetchPanelTemplateTree()
    ])
    allPanels.value = (panelsRes as any)?.data?.list || []
    categoryTree.value = (treeRes as any)?.data || []
  } catch (e) {
    // ignore
  } finally {
    loading.value = false
  }
}

watch(visible, (val) => {
  if (val) {
    selectedPanels.value = []
    searchKeyword.value = ''
    activeCategory.value = ''
    loadData()
  }
})

const handleConfirm = () => {
  emit('select', [...selectedPanels.value])
  visible.value = false
}
</script>

<style scoped>
.panel-browser {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.browser-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}
.selected-info {
  display: flex;
  align-items: center;
  gap: 8px;
}
.browser-body {
  display: flex;
  flex: 1;
  gap: 16px;
  overflow: hidden;
}
.category-tree {
  width: 200px;
  flex-shrink: 0;
  overflow-y: auto;
  border-right: 1px solid var(--el-border-color-lighter);
  padding-right: 12px;
}
.tree-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 6px;
  cursor: pointer;
  margin-bottom: 2px;
  font-size: 13px;
  transition: background-color 0.2s;
}
.tree-item:hover {
  background-color: var(--el-fill-color-light);
}
.tree-item.active {
  background-color: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-weight: 500;
}
.panel-grid-container {
  flex: 1;
  overflow-y: auto;
}
.panel-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
}
.panel-card {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  padding: 12px;
  cursor: pointer;
  transition: all 0.2s;
}
.panel-card:hover {
  border-color: var(--el-color-primary-light-5);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}
.panel-card.selected {
  border-color: var(--el-color-primary);
  background-color: var(--el-color-primary-light-9);
}
.panel-card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.chart-type-icon {
  color: var(--el-text-color-secondary);
}
.panel-name {
  flex: 1;
  font-size: 13px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.panel-card-body {
  margin-bottom: 8px;
}
.promql-preview {
  font-family: monospace;
  font-size: 11px;
  color: var(--el-text-color-secondary);
  background: var(--el-fill-color-lighter);
  padding: 6px 8px;
  border-radius: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-height: 32px;
}
.panel-card-footer {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}
.browser-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 16px;
  border-top: 1px solid var(--el-border-color-lighter);
  margin-top: 16px;
}
</style>
