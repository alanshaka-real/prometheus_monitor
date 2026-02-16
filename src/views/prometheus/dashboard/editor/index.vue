<template>
  <div class="page-container p-4">
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-3">
          <el-button @click="$router.back()">
            <el-icon><ArrowLeft /></el-icon>
          </el-button>
          <el-input v-model="dashboardName" placeholder="仪表盘名称" style="width: 250px" />
          <el-select v-model="selectedInstanceId" placeholder="选择数据源" style="width: 200px" :loading="instancesLoading">
            <el-option v-for="inst in instanceList" :key="inst.id" :label="inst.name" :value="inst.id">
              <div class="flex items-center justify-between w-full">
                <span>{{ inst.name }}</span>
                <el-tag :type="inst.status === 'online' ? 'success' : 'danger'" size="small" style="margin-left: 8px">
                  {{ inst.status === 'online' ? '在线' : '离线' }}
                </el-tag>
              </div>
            </el-option>
          </el-select>
          <el-button text type="info" @click="metaDrawerVisible = true">
            <el-icon class="mr-1"><Setting /></el-icon>设置
          </el-button>
        </div>
        <div class="flex gap-2">
          <el-dropdown trigger="click" @command="handleAddCommand">
            <el-button>
              <el-icon class="mr-1"><Plus /></el-icon>添加面板
              <el-icon class="el-icon--right"><ArrowDown /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="blank">
                  <el-icon><EditPen /></el-icon>空白面板（手动配置）
                </el-dropdown-item>
                <el-dropdown-item command="library" divided>
                  <el-icon><Grid /></el-icon>从面板库选取
                </el-dropdown-item>
                <el-dropdown-item command="template">
                  <el-icon><Document /></el-icon>从模板导入全部面板
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <el-button type="primary" @click="handleSave">保存</el-button>
        </div>
      </div>
    </el-card>

    <div v-loading="editorLoading">
      <DashboardGrid
        :panels="panels"
        :editable="true"
        :instance-id="selectedInstanceId"
        @edit-panel="handleEditPanel"
        @delete-panel="handleDeletePanel"
        @reorder="handleReorder"
        @duplicate-panel="handleDuplicatePanel"
        @move-panel="handleMovePanel"
      />
    </div>

    <el-empty v-if="panels.length === 0" description="点击「添加面板」开始构建仪表盘" class="mt-8" />

    <!-- Enhanced Panel Config Dialog -->
    <el-dialog v-model="panelDialogVisible" title="面板配置" width="720px" destroy-on-close>
      <el-form :model="panelForm" label-width="100px">
        <el-form-item label="面板标题">
          <el-input v-model="panelForm.title" placeholder="输入面板标题" />
        </el-form-item>
        <el-form-item label="图表类型">
          <el-radio-group v-model="panelForm.type">
            <el-radio-button value="line">折线图</el-radio-button>
            <el-radio-button value="bar">柱状图</el-radio-button>
            <el-radio-button value="gauge">仪表盘</el-radio-button>
            <el-radio-button value="stat">统计值</el-radio-button>
            <el-radio-button value="table">表格</el-radio-button>
            <el-radio-button value="pie">饼图</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="PromQL">
          <el-input v-model="panelForm.promql" type="textarea" :rows="3" placeholder="输入 PromQL 表达式" />
        </el-form-item>
        <el-form-item label="图例格式">
          <el-input v-model="panelForm.legendFormat" placeholder="例如: {{instance}} 或 {{pod}}" style="width: 300px" />
        </el-form-item>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="宽度">
              <el-slider v-model="panelForm.w" :min="3" :max="12" :step="1" show-stops />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="高度">
              <el-slider v-model="panelForm.h" :min="2" :max="8" :step="1" show-stops />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="单位">
              <el-select v-model="panelForm.unit" filterable allow-create placeholder="选择单位" style="width: 100%">
                <el-option-group label="百分比">
                  <el-option label="%" value="%" />
                </el-option-group>
                <el-option-group label="数据量">
                  <el-option label="bytes" value="bytes" />
                  <el-option label="Bps" value="Bps" />
                  <el-option label="bps" value="bps" />
                </el-option-group>
                <el-option-group label="时间">
                  <el-option label="s (秒)" value="s" />
                  <el-option label="ms (毫秒)" value="ms" />
                </el-option-group>
                <el-option-group label="速率">
                  <el-option label="req/s" value="req/s" />
                  <el-option label="ops" value="ops" />
                  <el-option label="iops" value="iops" />
                </el-option-group>
                <el-option-group label="其他">
                  <el-option label="无" value="" />
                </el-option-group>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="小数位">
              <el-input-number v-model="panelForm.decimals" :min="0" :max="6" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="填充透明">
              <el-slider v-model="panelForm.fillOpacity" :min="0" :max="100" :step="5" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="显示图例">
              <el-switch v-model="panelForm.showLegend" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="颜色模式">
              <el-select v-model="panelForm.colorMode" style="width: 100%">
                <el-option label="固定" value="fixed" />
                <el-option label="阈值" value="thresholds" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="堆叠模式">
              <el-select v-model="panelForm.stackMode" style="width: 100%">
                <el-option label="无" value="none" />
                <el-option label="正常堆叠" value="normal" />
                <el-option label="百分比堆叠" value="percent" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <!-- Thresholds Editor -->
        <el-form-item label="阈值设置">
          <div class="threshold-editor">
            <div v-for="(t, idx) in panelForm.thresholds" :key="idx" class="threshold-row">
              <el-input-number v-model="t.value" :controls="false" placeholder="值" style="width: 120px" />
              <el-color-picker v-model="t.color" size="small" />
              <el-input v-model="t.label" placeholder="标签" style="width: 120px" />
              <el-button type="danger" text size="small" @click="panelForm.thresholds.splice(idx, 1)">
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
            <el-button size="small" @click="panelForm.thresholds.push({ value: 0, color: '#faad14', label: '' })">
              + 添加阈值
            </el-button>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="panelDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSavePanel">确定</el-button>
      </template>
    </el-dialog>

    <!-- Panel Browser Drawer -->
    <PanelBrowser v-model:visible="panelBrowserVisible" @select="handlePanelBrowserSelect" />

    <!-- Dashboard Metadata Drawer -->
    <el-drawer v-model="metaDrawerVisible" title="仪表盘设置" size="400px" direction="rtl">
      <el-form label-width="80px">
        <el-form-item label="名称">
          <el-input v-model="dashboardName" placeholder="仪表盘名称" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="dashboardDesc" type="textarea" :rows="3" placeholder="仪表盘描述（可选）" />
        </el-form-item>
        <el-form-item label="标签">
          <div class="flex gap-1 flex-wrap">
            <el-tag v-for="tag in dashboardTags" :key="tag" closable @close="dashboardTags = dashboardTags.filter(t => t !== tag)">{{ tag }}</el-tag>
            <el-input
              v-if="tagInputVisible"
              ref="tagInputRef"
              v-model="tagInputValue"
              size="small"
              style="width: 100px"
              @keyup.enter="handleAddTag"
              @blur="handleAddTag"
            />
            <el-button v-else size="small" @click="tagInputVisible = true; nextTick(() => tagInputRef?.focus())">+ 添加</el-button>
          </div>
        </el-form-item>
        <el-form-item label="刷新间隔">
          <el-select v-model="dashboardRefreshInterval" style="width: 100%">
            <el-option label="关闭" :value="0" />
            <el-option label="5秒" :value="5" />
            <el-option label="10秒" :value="10" />
            <el-option label="30秒" :value="30" />
            <el-option label="1分钟" :value="60" />
            <el-option label="5分钟" :value="300" />
          </el-select>
        </el-form-item>
      </el-form>
    </el-drawer>

    <!-- Template Import Dialog -->
    <el-dialog v-model="templateImportVisible" title="从模板导入面板" width="600px" destroy-on-close>
      <div class="mb-4">
        <el-input v-model="templateSearchKw" placeholder="搜索模板" clearable prefix-icon="Search" />
      </div>
      <div class="template-import-list" v-loading="templateLoading">
        <div
          v-for="tpl in filteredImportTemplates"
          :key="tpl.id"
          class="template-import-item"
          @click="handleImportTemplatePanels(tpl)"
        >
          <div class="flex items-center justify-between">
            <span class="font-medium">{{ tpl.name }}</span>
            <el-tag size="small">{{ tpl.category }}</el-tag>
          </div>
          <div class="text-xs text-gray-400 mt-1">{{ tpl.description }}</div>
          <div class="text-xs text-gray-400 mt-1">{{ tpl.panels?.length || 0 }} 个面板</div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Plus, ArrowDown, EditPen, Grid, Document, Delete, Setting } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import DashboardGrid from '@/components/prometheus/DashboardGrid/index.vue'
import PanelBrowser from '@/components/prometheus/PanelBrowser/index.vue'
import { fetchDashboardById, createDashboard, updateDashboard, fetchTemplates } from '@/api/prometheus/dashboard'
import { fetchInstances } from '@/api/prometheus/datasource'
import type { Panel, PanelTemplate, DashboardTemplate, PrometheusInstance } from '@/types/prometheus'

const route = useRoute()
const router = useRouter()
const dashboardName = ref('新建仪表盘')
const dashboardDesc = ref('')
const dashboardTags = ref<string[]>([])
const dashboardRefreshInterval = ref(30)
const panels = ref<Panel[]>([])
const panelDialogVisible = ref(false)
const editingPanelId = ref<string | null>(null)
const panelBrowserVisible = ref(false)
const templateImportVisible = ref(false)
const templateLoading = ref(false)
const templateSearchKw = ref('')
const importTemplates = ref<DashboardTemplate[]>([])
const metaDrawerVisible = ref(false)
const tagInputVisible = ref(false)
const tagInputValue = ref('')
const tagInputRef = ref()
const editorLoading = ref(false)
const instanceList = ref<PrometheusInstance[]>([])
const selectedInstanceId = ref('')
const instancesLoading = ref(false)

const loadInstances = async () => {
  instancesLoading.value = true
  try {
    const res = await fetchInstances()
    instanceList.value = (res as any)?.data?.list || []
    const onlineInst = instanceList.value.find(i => i.status === 'online')
    if (onlineInst) {
      selectedInstanceId.value = onlineInst.id
    }
  } catch (e) {
    // ignore
  } finally {
    instancesLoading.value = false
  }
}

const handleAddTag = () => {
  const val = tagInputValue.value.trim()
  if (val && !dashboardTags.value.includes(val)) {
    dashboardTags.value.push(val)
  }
  tagInputVisible.value = false
  tagInputValue.value = ''
}

const panelForm = ref({
  title: '',
  type: 'line' as Panel['type'],
  promql: '',
  legendFormat: '',
  w: 6,
  h: 4,
  unit: '',
  decimals: 2,
  fillOpacity: 20,
  showLegend: true,
  colorMode: 'fixed' as 'fixed' | 'thresholds',
  stackMode: 'none' as 'none' | 'normal' | 'percent',
  thresholds: [] as { value: number; color: string; label: string }[]
})

const filteredImportTemplates = computed(() => {
  if (!templateSearchKw.value) return importTemplates.value
  const kw = templateSearchKw.value.toLowerCase()
  return importTemplates.value.filter(t =>
    t.name.toLowerCase().includes(kw) || (t.description || '').toLowerCase().includes(kw)
  )
})

onMounted(async () => {
  loadInstances()
  const id = route.params.id as string
  if (id && !id.startsWith(':')) {
    editorLoading.value = true
    try {
      const res = await fetchDashboardById(id)
      if (res.data) {
        dashboardName.value = res.data.name
        dashboardDesc.value = res.data.description || ''
        dashboardTags.value = [...(res.data.tags || [])]
        dashboardRefreshInterval.value = res.data.refreshInterval || 30
        panels.value = [...(res.data.panels || [])]
      }
    } catch (e) {
      // ignore
    } finally {
      editorLoading.value = false
    }
  }
})

const handleAddCommand = (command: string) => {
  if (command === 'blank') {
    handleAddPanel()
  } else if (command === 'library') {
    panelBrowserVisible.value = true
  } else if (command === 'template') {
    openTemplateImport()
  }
}

const handleAddPanel = () => {
  editingPanelId.value = null
  panelForm.value = {
    title: '', type: 'line', promql: '', legendFormat: '',
    w: 6, h: 4, unit: '', decimals: 2, fillOpacity: 20,
    showLegend: true, colorMode: 'fixed', stackMode: 'none', thresholds: []
  }
  panelDialogVisible.value = true
}

const handleEditPanel = (panel: Panel) => {
  editingPanelId.value = panel.id
  panelForm.value = {
    title: panel.title,
    type: panel.type,
    promql: panel.promql,
    legendFormat: panel.legendFormat || '',
    w: panel.size.w,
    h: panel.size.h,
    unit: panel.options?.unit || '',
    decimals: panel.options?.decimals ?? 2,
    fillOpacity: panel.options?.fillOpacity ?? 20,
    showLegend: panel.options?.showLegend ?? true,
    colorMode: panel.options?.colorMode || 'fixed',
    stackMode: panel.options?.stackMode || 'none',
    thresholds: (panel.thresholds || []).map(t => ({ ...t }))
  }
  panelDialogVisible.value = true
}

const handleSavePanel = () => {
  if (!panelForm.value.title.trim() && !panelForm.value.promql.trim()) {
    ElMessage.warning('请输入面板标题或 PromQL 表达式')
    return
  }
  const panelData: Panel = {
    id: editingPanelId.value || `panel-${Date.now()}`,
    title: panelForm.value.title || '未命名面板',
    type: panelForm.value.type,
    promql: panelForm.value.promql,
    position: { x: 0, y: panels.value.length * 4 },
    size: { w: panelForm.value.w, h: panelForm.value.h },
    thresholds: panelForm.value.thresholds,
    options: {
      unit: panelForm.value.unit,
      decimals: panelForm.value.decimals,
      colorMode: panelForm.value.colorMode,
      fillOpacity: panelForm.value.fillOpacity,
      showLegend: panelForm.value.showLegend,
      stackMode: panelForm.value.stackMode
    },
    legendFormat: panelForm.value.legendFormat
  }
  if (editingPanelId.value) {
    const idx = panels.value.findIndex(p => p.id === editingPanelId.value)
    if (idx !== -1) {
      panelData.position = panels.value[idx].position
      panels.value[idx] = panelData
    }
  } else {
    panels.value.push(panelData)
  }
  panelDialogVisible.value = false
}

const handleDeletePanel = (panelId: string) => {
  panels.value = panels.value.filter(p => p.id !== panelId)
  ElMessage.success('面板已删除')
}

const handleReorder = (newPanels: Panel[]) => {
  panels.value = newPanels
}

const handleDuplicatePanel = (panel: Panel) => {
  const cloned: Panel = {
    ...panel,
    id: `panel-${Date.now()}`,
    title: `${panel.title} (副本)`,
    position: { ...panel.position },
    size: { ...panel.size },
    thresholds: panel.thresholds.map(t => ({ ...t })),
    options: { ...panel.options }
  }
  const sourceIndex = panels.value.findIndex(p => p.id === panel.id)
  panels.value.splice(sourceIndex + 1, 0, cloned)
  ElMessage.success('面板已复制')
}

const handleMovePanel = (fromIndex: number, toIndex: number) => {
  const newPanels = [...panels.value]
  const [movedPanel] = newPanels.splice(fromIndex, 1)
  newPanels.splice(toIndex, 0, movedPanel)
  panels.value = newPanels
}

// Panel Browser: add selected panel templates as panels
const handlePanelBrowserSelect = (panelTemplates: PanelTemplate[]) => {
  const newPanels: Panel[] = panelTemplates.map((pt, idx) => ({
    id: `panel-${Date.now()}-${idx}`,
    title: pt.name,
    type: pt.chartType as Panel['type'],
    promql: pt.promql,
    position: { x: (idx % 2) * 6, y: panels.value.length * 4 + Math.floor(idx / 2) * (pt.defaultHeight || 4) },
    size: { w: pt.defaultWidth || 6, h: pt.defaultHeight || 4 },
    thresholds: (pt.thresholds || []).map((t: any) => ({ value: t.value, color: t.color, label: t.label || '' })),
    options: {
      unit: pt.unit || '',
      decimals: (pt.options as any)?.decimals ?? 2,
      colorMode: (pt.options as any)?.colorMode || 'fixed',
      fillOpacity: (pt.options as any)?.fillOpacity ?? 20,
      showLegend: (pt.options as any)?.showLegend ?? true,
      stackMode: (pt.options as any)?.stackMode || 'none'
    },
    legendFormat: (pt.options as any)?.legendFormat || ''
  }))
  panels.value.push(...newPanels)
  ElMessage.success(`已添加 ${newPanels.length} 个面板`)
}

// Template import
const openTemplateImport = async () => {
  templateImportVisible.value = true
  templateLoading.value = true
  try {
    const res = await fetchTemplates()
    importTemplates.value = (res as any)?.data?.list || []
  } catch (e) {
    // ignore
  } finally {
    templateLoading.value = false
  }
}

const handleImportTemplatePanels = (tpl: DashboardTemplate) => {
  if (tpl.panels && tpl.panels.length > 0) {
    const importedPanels = tpl.panels.map((p, idx) => ({
      ...p,
      id: `panel-${Date.now()}-${idx}`,
      position: p.position || { x: (idx % 2) * 6, y: panels.value.length * 4 + Math.floor(idx / 2) * 4 },
      size: p.size || { w: 6, h: 4 },
      thresholds: p.thresholds || [],
      options: p.options || { unit: '', decimals: 2, colorMode: 'fixed', fillOpacity: 20, showLegend: true, stackMode: 'none' },
      legendFormat: p.legendFormat || ''
    }))
    panels.value.push(...importedPanels)
    ElMessage.success(`已从模板 "${tpl.name}" 导入 ${importedPanels.length} 个面板`)
  } else {
    ElMessage.warning('该模板暂无面板数据')
  }
  templateImportVisible.value = false
}

const handleSave = async () => {
  if (!dashboardName.value.trim()) {
    ElMessage.warning('请输入仪表盘名称')
    return
  }
  try {
    const id = route.params.id as string
    const data = {
      name: dashboardName.value,
      description: dashboardDesc.value,
      panels: panels.value,
      tags: dashboardTags.value,
      refreshInterval: dashboardRefreshInterval.value
    }
    if (id) {
      await updateDashboard(id, data)
    } else {
      await createDashboard(data)
    }
    ElMessage.success('仪表盘保存成功')
    router.push('/prometheus/dashboard/list')
  } catch (e) {
    ElMessage.error('保存失败')
  }
}
</script>

<style scoped>
.threshold-editor {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.threshold-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.template-import-list {
  max-height: 400px;
  overflow-y: auto;
}
.template-import-item {
  padding: 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  margin-bottom: 8px;
  cursor: pointer;
  transition: all 0.2s;
}
.template-import-item:hover {
  border-color: var(--el-color-primary);
  background-color: var(--el-color-primary-light-9);
}
</style>
