<template>
  <div class="page-container p-4">
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center justify-between flex-wrap gap-2">
        <div class="flex items-center gap-3">
          <el-button @click="$router.push('/prometheus/workbench/list')">
            <el-icon><ArrowLeft /></el-icon>
          </el-button>
          <el-icon :size="24" color="var(--el-color-primary)"><Monitor /></el-icon>
          <div>
            <span class="text-lg font-medium">{{ workspace?.name || '加载中...' }}</span>
            <div class="text-xs text-gray-400 mt-0.5">{{ workspace?.description }}</div>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <el-button @click="showPublishDialog = true">
            <el-icon class="mr-1"><Plus /></el-icon>添加仪表盘
          </el-button>
          <el-button @click="handleEditWorkspace">
            <el-icon class="mr-1"><Setting /></el-icon>项目设置
          </el-button>
        </div>
      </div>
    </el-card>

    <div v-loading="loading" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      <el-card
        v-for="(dash, index) in dashboards"
        :key="dash.id"
        shadow="hover"
        class="cursor-pointer dashboard-card"
        draggable="true"
        @dragstart="handleDragStart(index)"
        @dragover.prevent="handleDragOver(index)"
        @drop="handleDrop(index)"
        @click="handleViewDashboard(dash.id)"
      >
        <div class="flex items-start justify-between mb-2">
          <div>
            <div class="font-medium text-base">{{ dash.name }}</div>
            <div class="text-xs text-gray-400 mt-1 line-clamp-2">{{ dash.description || '暂无描述' }}</div>
          </div>
          <el-icon class="drag-handle text-gray-300 cursor-move" @click.stop><Rank /></el-icon>
        </div>
        <div class="flex items-center gap-1 mb-2 flex-wrap">
          <el-tag v-for="tag in dash.tags" :key="tag" size="small" type="info">{{ tag }}</el-tag>
        </div>
        <div class="flex items-center justify-between text-xs text-gray-400">
          <span>{{ dash.panelCount }} 个面板</span>
          <span>{{ dash.publishedAt }}</span>
        </div>
        <div class="mt-3 flex gap-2" @click.stop>
          <el-button size="small" type="primary" link @click="handleViewDashboard(dash.id)">查看</el-button>
          <el-button size="small" type="primary" link @click="handleEditDashboard(dash.id)">编辑</el-button>
          <el-popconfirm title="确认从项目中移除该仪表盘?" @confirm="handleRemoveDashboard(dash.id)">
            <template #reference>
              <el-button size="small" type="danger" link>移除</el-button>
            </template>
          </el-popconfirm>
        </div>
      </el-card>
    </div>

    <el-empty v-if="!loading && dashboards.length === 0" description="暂无仪表盘">
      <el-button type="primary" @click="showPublishDialog = true">添加仪表盘</el-button>
    </el-empty>

    <PublishDialog v-model="showPublishDialog" :workspace-id="workspaceId" @published="loadDetail" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Plus, Setting, Monitor, Rank } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { fetchWorkspaceDetail, removeDashboardFromWorkspace, updateWorkspaceDashboardSort } from '@/api/prometheus/workspace'
import type { Workspace, WorkspaceDashboard } from '@/types/prometheus'
import PublishDialog from '../components/PublishDialog.vue'

const route = useRoute()
const router = useRouter()
const loading = ref(false)
const workspace = ref<Workspace | null>(null)
const dashboards = ref<WorkspaceDashboard[]>([])
const showPublishDialog = ref(false)

const workspaceId = computed(() => route.params.id as string)

const loadDetail = async () => {
  if (!workspaceId.value || workspaceId.value.startsWith(':')) return
  loading.value = true
  try {
    const res = await fetchWorkspaceDetail(workspaceId.value)
    const data = (res as any)?.data
    workspace.value = data?.workspace || null
    dashboards.value = data?.dashboards || []
  } catch (e) {
    // ignore
  } finally {
    loading.value = false
  }
}

onMounted(() => { loadDetail() })

const handleEditWorkspace = () => { router.push(`/prometheus/workbench/${workspaceId.value}/settings`) }
const handleViewDashboard = (id: string) => { router.push(`/prometheus/dashboard/viewer/${id}`) }
const handleEditDashboard = (id: string) => { router.push(`/prometheus/dashboard/editor/${id}`) }

const handleRemoveDashboard = async (dashboardId: string) => {
  try {
    await removeDashboardFromWorkspace(workspaceId.value, dashboardId)
    ElMessage.success('已移除')
    await loadDetail()
  } catch (e) {
    ElMessage.error('移除失败')
  }
}

// Drag and drop sorting
const dragIndex = ref(-1)

const handleDragStart = (index: number) => {
  dragIndex.value = index
}

const handleDragOver = (index: number) => {
  // Visual feedback handled by CSS
}

const handleDrop = async (targetIndex: number) => {
  if (dragIndex.value === targetIndex || dragIndex.value < 0) return

  const items = [...dashboards.value]
  const [moved] = items.splice(dragIndex.value, 1)
  items.splice(targetIndex, 0, moved)
  dashboards.value = items

  const sortList = items.map((item, idx) => ({
    dashboardId: item.id,
    sortOrder: idx
  }))

  try {
    await updateWorkspaceDashboardSort(workspaceId.value, sortList)
  } catch (e) {
    ElMessage.error('排序保存失败')
    await loadDetail()
  }
  dragIndex.value = -1
}
</script>

<style scoped>
.dashboard-card:hover { border-color: var(--el-color-primary-light-5); }
.drag-handle:hover { color: var(--el-color-primary); }
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
