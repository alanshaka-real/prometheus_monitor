<template>
  <div class="page-container p-4">
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <el-input v-model="searchKeyword" placeholder="搜索模板" clearable style="width: 250px" prefix-icon="Search" />
          <el-select v-model="filterExporterType" placeholder="Exporter 类型" clearable style="width: 180px">
            <el-option v-for="et in exporterTypes" :key="et" :label="et" :value="et" />
          </el-select>
        </div>
        <span class="text-sm text-gray-400">共 {{ filteredTemplates.length }} 个模板</span>
      </div>
    </el-card>

    <div class="template-layout">
      <!-- Left: Category Navigation -->
      <div class="category-nav">
        <div
          class="nav-item"
          :class="{ active: !filterCategory }"
          @click="filterCategory = ''"
        >
          <el-icon><Grid /></el-icon>
          <span>全部模板</span>
          <el-badge :value="templates.length" type="info" />
        </div>
        <div
          v-for="cat in categories"
          :key="cat.label"
          class="nav-item"
          :class="{ active: filterCategory === cat.label }"
          @click="filterCategory = cat.label"
        >
          <el-icon><Monitor /></el-icon>
          <span>{{ cat.label }}</span>
          <el-badge :value="cat.count" type="info" />
        </div>
      </div>

      <!-- Right: Template Grid -->
      <div class="template-grid-container">
        <div v-if="loading" class="flex items-center justify-center py-12">
          <el-icon class="is-loading" :size="24"><Loading /></el-icon>
        </div>
        <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <el-card v-for="tpl in filteredTemplates" :key="tpl.id" shadow="hover" class="template-card">
            <div class="flex items-center justify-between mb-2">
              <span class="font-medium text-base">{{ tpl.name }}</span>
              <div class="flex gap-1">
                <el-tag size="small">{{ tpl.category }}</el-tag>
                <el-tag v-if="tpl.exporterType" size="small" type="warning">{{ tpl.exporterType }}</el-tag>
              </div>
            </div>
            <div class="text-sm text-gray-500 mb-3 line-clamp-2">{{ tpl.description }}</div>
            <div class="flex items-center gap-1 mb-3 flex-wrap">
              <el-tag v-for="tag in (tpl.tags || []).slice(0, 4)" :key="tag" size="small" type="info">{{ tag }}</el-tag>
            </div>
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2 text-xs text-gray-400">
                <span>v{{ tpl.version }}</span>
                <span v-if="tpl.panelCount || tpl.panels?.length">{{ tpl.panelCount || tpl.panels?.length }} 面板</span>
              </div>
              <div class="flex gap-2">
                <el-button size="small" @click="handlePreview(tpl)">预览</el-button>
                <el-button size="small" type="primary" @click="handleCreateFromTemplate(tpl)">使用模板</el-button>
              </div>
            </div>
          </el-card>
        </div>
      </div>
    </div>

    <!-- Template Preview Dialog -->
    <el-dialog v-model="previewVisible" :title="previewTemplate?.name || '模板预览'" width="800px" destroy-on-close>
      <div v-if="previewTemplate">
        <div class="mb-4">
          <span class="text-gray-500">{{ previewTemplate.description }}</span>
        </div>
        <div class="mb-4 flex gap-2">
          <el-tag>{{ previewTemplate.category }}</el-tag>
          <el-tag v-if="previewTemplate.exporterType" type="warning">{{ previewTemplate.exporterType }}</el-tag>
        </div>
        <el-divider>面板列表 ({{ previewTemplate.panels?.length || 0 }})</el-divider>
        <div class="preview-panel-list">
          <div v-for="(panel, idx) in (previewTemplate.panels || [])" :key="panel.id" class="preview-panel-item">
            <div class="flex items-center gap-2">
              <span class="text-sm font-medium">{{ idx + 1 }}. {{ panel.title }}</span>
              <el-tag size="small" type="info">{{ panel.type }}</el-tag>
            </div>
            <div class="text-xs text-gray-400 font-mono mt-1">{{ panel.promql }}</div>
          </div>
        </div>
      </div>
    </el-dialog>

    <!-- Template Creation Wizard -->
    <DashboardTemplateWizard v-model:visible="wizardVisible" :template="wizardTemplate" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Grid, Monitor, Loading } from '@element-plus/icons-vue'
import { fetchTemplates, fetchTemplateTree } from '@/api/prometheus/dashboard'
import DashboardTemplateWizard from '@/components/prometheus/DashboardTemplateWizard/index.vue'
import type { DashboardTemplate, TemplateCategoryTreeNode } from '@/types/prometheus'

const templates = ref<DashboardTemplate[]>([])
const categories = ref<TemplateCategoryTreeNode[]>([])
const loading = ref(false)
const searchKeyword = ref('')
const filterCategory = ref('')
const filterExporterType = ref('')
const previewVisible = ref(false)
const previewTemplate = ref<DashboardTemplate | null>(null)
const wizardVisible = ref(false)
const wizardTemplate = ref<DashboardTemplate | null>(null)

const exporterTypes = computed(() => {
  const types = new Set(templates.value.map(t => t.exporterType).filter(Boolean))
  return [...types]
})

const filteredTemplates = computed(() => {
  return templates.value.filter(t => {
    if (filterCategory.value && t.category !== filterCategory.value) return false
    if (filterExporterType.value && t.exporterType !== filterExporterType.value) return false
    if (searchKeyword.value) {
      const kw = searchKeyword.value.toLowerCase()
      if (!t.name.toLowerCase().includes(kw) && !(t.description || '').toLowerCase().includes(kw)) return false
    }
    return true
  })
})

const loadData = async () => {
  loading.value = true
  try {
    const [tplRes, treeRes] = await Promise.all([
      fetchTemplates(),
      fetchTemplateTree()
    ])
    templates.value = (tplRes as any)?.data?.list || []
    categories.value = (treeRes as any)?.data || []
  } catch (e) {
    // ignore
  } finally {
    loading.value = false
  }
}

onMounted(() => { loadData() })

const handlePreview = (tpl: DashboardTemplate) => {
  previewTemplate.value = tpl
  previewVisible.value = true
}

const handleCreateFromTemplate = (tpl: DashboardTemplate) => {
  wizardTemplate.value = tpl
  wizardVisible.value = true
}
</script>

<style scoped>
.template-layout {
  display: flex;
  gap: 16px;
}
.category-nav {
  width: 200px;
  flex-shrink: 0;
}
.nav-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 6px;
  cursor: pointer;
  margin-bottom: 2px;
  font-size: 13px;
  transition: background-color 0.2s;
}
.nav-item:hover {
  background-color: var(--el-fill-color-light);
}
.nav-item.active {
  background-color: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-weight: 500;
}
.template-grid-container {
  flex: 1;
}
.template-card {
  transition: transform 0.2s;
}
.template-card:hover {
  transform: translateY(-2px);
}
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.preview-panel-list {
  max-height: 400px;
  overflow-y: auto;
}
.preview-panel-item {
  padding: 8px 12px;
  border-radius: 6px;
  margin-bottom: 4px;
}
.preview-panel-item:hover {
  background-color: var(--el-fill-color-lighter);
}
</style>
