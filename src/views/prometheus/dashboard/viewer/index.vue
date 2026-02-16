<template>
  <div class="page-container p-4">
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center justify-between flex-wrap gap-2">
        <div class="flex items-center gap-3">
          <el-button @click="$router.back()">
            <el-icon><ArrowLeft /></el-icon>
          </el-button>
          <span class="text-lg font-medium">{{ dashboard?.name || '加载中...' }}</span>
          <el-tag v-for="tag in dashboard?.tags" :key="tag" size="small" type="info">{{ tag }}</el-tag>
        </div>
        <div class="flex items-center gap-2">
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
          <TimeRangeSelector v-model="timeRange" :auto-refresh="refreshInterval" @refresh="handleRefresh" />
          <el-button @click="handleFullscreen">
            <el-icon><FullScreen /></el-icon>
          </el-button>
          <el-dropdown trigger="click" @command="handleMoreCommand">
            <el-button>
              更多
              <el-icon class="el-icon--right"><ArrowDown /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="publish">
                  <el-icon><Upload /></el-icon>发布到项目
                </el-dropdown-item>
                <el-dropdown-item command="export">
                  <el-icon><Download /></el-icon>导出
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <el-button type="primary" @click="handleEdit">编辑</el-button>
        </div>
      </div>
    </el-card>

    <div v-loading="loading" style="min-height: 200px">
      <DashboardGrid v-if="dashboard" ref="dashboardGridRef" :panels="dashboard.panels" :editable="false" :time-range="timeRange" :instance-id="selectedInstanceId" />
    </div>
    <el-empty v-if="!loading && !dashboard" description="仪表盘不存在" />

    <!-- Publish to Workspace Dialog -->
    <el-dialog v-model="publishDialogVisible" title="发布到监控项目" width="500px" destroy-on-close>
      <div v-loading="workspacesLoading">
        <div v-if="workspaces.length === 0" class="text-center text-gray-400 py-8">
          暂无监控项目，请先创建项目
        </div>
        <div v-else>
          <div class="mb-3 text-sm text-gray-500">选择要发布到的监控项目：</div>
          <div class="workspace-list">
            <div
              v-for="ws in workspaces"
              :key="ws.id"
              class="workspace-item"
              :class="{ selected: selectedWorkspaceId === ws.id }"
              @click="selectedWorkspaceId = ws.id"
            >
              <div class="flex items-center gap-2">
                <el-icon><Monitor /></el-icon>
                <span class="font-medium">{{ ws.name }}</span>
              </div>
              <span class="text-xs text-gray-400">{{ ws.description }}</span>
            </div>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="publishDialogVisible = false">取消</el-button>
        <el-button type="primary" :disabled="!selectedWorkspaceId" :loading="publishing" @click="handlePublish">
          确认发布
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, FullScreen, ArrowDown, Upload, Download, Monitor } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import TimeRangeSelector from '@/components/prometheus/TimeRangeSelector/index.vue'
import DashboardGrid from '@/components/prometheus/DashboardGrid/index.vue'
import { fetchDashboardById, exportDashboard } from '@/api/prometheus/dashboard'
import { fetchWorkspaces, publishDashboardToWorkspace } from '@/api/prometheus/workspace'
import { fetchInstances } from '@/api/prometheus/datasource'
import type { Dashboard, Workspace, PrometheusInstance } from '@/types/prometheus'

const route = useRoute()
const router = useRouter()
const dashboard = ref<Dashboard | null>(null)
const loading = ref(false)
const dashboardGridRef = ref<InstanceType<typeof DashboardGrid> | null>(null)
const timeRange = ref({ from: 'now-1h', to: 'now', label: '最近1小时' })
const refreshInterval = ref(30)
const publishDialogVisible = ref(false)
const workspacesLoading = ref(false)
const workspaces = ref<Workspace[]>([])
const selectedWorkspaceId = ref('')
const publishing = ref(false)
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

const loadDashboard = async () => {
  const id = route.params.id as string
  if (!id || id.startsWith(':')) return
  loading.value = true
  try {
    const res = await fetchDashboardById(id)
    dashboard.value = res.data || null
  } catch (e) {
    // ignore
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadInstances()
  loadDashboard()
})

const handleRefresh = () => {
  dashboardGridRef.value?.refresh()
}
const handleFullscreen = () => { document.documentElement.requestFullscreen?.() }
const handleEdit = () => { router.push(`/prometheus/dashboard/editor/${route.params.id}`) }

const handleMoreCommand = (command: string) => {
  if (command === 'publish') {
    openPublishDialog()
  } else if (command === 'export') {
    handleExport()
  }
}

const openPublishDialog = async () => {
  publishDialogVisible.value = true
  workspacesLoading.value = true
  selectedWorkspaceId.value = ''
  try {
    const res = await fetchWorkspaces()
    workspaces.value = (res as any)?.data?.list || []
  } catch (e) {
    // ignore
  } finally {
    workspacesLoading.value = false
  }
}

const handlePublish = async () => {
  if (!selectedWorkspaceId.value || !dashboard.value) return
  publishing.value = true
  try {
    await publishDashboardToWorkspace(selectedWorkspaceId.value, dashboard.value.id)
    ElMessage.success('仪表盘已发布到项目')
    publishDialogVisible.value = false
  } catch (e) {
    ElMessage.error('发布失败')
  } finally {
    publishing.value = false
  }
}

const handleExport = async () => {
  try {
    const id = route.params.id as string
    const res = await exportDashboard(id)
    const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${dashboard.value?.name || 'dashboard'}.json`
    a.click()
    URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch (e) {
    ElMessage.error('导出失败')
  }
}
</script>

<style scoped>
.workspace-list {
  max-height: 300px;
  overflow-y: auto;
}
.workspace-item {
  padding: 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  margin-bottom: 8px;
  cursor: pointer;
  transition: all 0.2s;
}
.workspace-item:hover {
  border-color: var(--el-color-primary-light-5);
}
.workspace-item.selected {
  border-color: var(--el-color-primary);
  background-color: var(--el-color-primary-light-9);
}
</style>
