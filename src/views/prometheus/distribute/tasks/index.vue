<template>
  <div class="page-container p-4">
    <!-- Toolbar -->
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-3">
          <el-select v-model="filterStatus" placeholder="任务状态" clearable style="width: 160px" @change="loadTasks">
            <el-option label="等待中" value="pending" />
            <el-option label="运行中" value="running" />
            <el-option label="成功" value="success" />
            <el-option label="部分失败" value="partial_fail" />
            <el-option label="失败" value="failed" />
            <el-option label="已取消" value="cancelled" />
          </el-select>
          <el-button @click="loadTasks"><el-icon><Refresh /></el-icon>刷新</el-button>
        </div>
      </div>
    </el-card>

    <!-- Task List -->
    <el-card shadow="never">
      <el-table :data="tasks" stripe border v-loading="loading">
        <el-table-column prop="name" label="任务名称" min-width="200" />
        <el-table-column label="状态" width="110" align="center">
          <template #default="{ row }">
            <el-tag :type="taskStatusType(row.status)" size="small">
              {{ taskStatusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="进度" width="160" align="center">
          <template #default="{ row }">
            <span class="text-green-600 font-medium">{{ row.successCount }}</span>
            <span class="text-gray-400"> / </span>
            <span>{{ row.machineCount }}</span>
            <span v-if="row.failCount > 0" class="text-red-500 ml-1">({{ row.failCount }} 失败)</span>
          </template>
        </el-table-column>
        <el-table-column label="组件" min-width="200">
          <template #default="{ row }">
            <el-tag v-for="c in row.components" :key="c" size="small" class="mr-1 mb-1" type="info">{{ c }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="mode" label="模式" width="110" align="center">
          <template #default="{ row }">
            {{ { batch_unified: '批量统一', batch_custom: '批量自定义', single: '单机' }[row.mode] || row.mode }}
          </template>
        </el-table-column>
        <el-table-column label="开始时间" width="170">
          <template #default="{ row }">{{ row.startedAt || '-' }}</template>
        </el-table-column>
        <el-table-column label="结束时间" width="170">
          <template #default="{ row }">{{ row.finishedAt || '-' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="150" align="center" fixed="right">
          <template #default="{ row }">
            <el-button size="small" link type="primary" @click="showDetail(row)">详情</el-button>
            <el-button v-if="row.status === 'running'" size="small" link type="danger" @click="handleCancel(row.id)">取消</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- Detail Drawer -->
    <el-drawer v-model="drawerVisible" title="任务详情" size="680px">
      <div v-if="currentTask">
        <el-descriptions :column="2" border class="mb-4">
          <el-descriptions-item label="任务名称" :span="2">{{ currentTask.name }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="taskStatusType(currentTask.status)" size="small">{{ taskStatusLabel(currentTask.status) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="机器数">{{ currentTask.machineCount }}</el-descriptions-item>
          <el-descriptions-item label="成功数">{{ currentTask.successCount }}</el-descriptions-item>
          <el-descriptions-item label="失败数">{{ currentTask.failCount }}</el-descriptions-item>
        </el-descriptions>

        <div class="font-medium mb-3">任务明细</div>
        <div v-for="detail in currentDetails" :key="detail.id" class="mb-3">
          <el-card shadow="never">
            <div class="flex items-center justify-between mb-2">
              <div>
                <span class="font-mono font-medium">{{ detail.machineIp }}</span>
                <el-tag :type="detailStatusType(detail.status)" size="small" class="ml-2">
                  {{ detailStatusLabel(detail.status) }}
                </el-tag>
              </div>
              <div class="flex gap-2">
                <el-button v-if="detail.status === 'failed'" size="small" type="primary" link
                  @click="handleRetry(detail.taskId, detail.id)">重试</el-button>
              </div>
            </div>
            <el-progress :percentage="detail.progress"
              :status="detail.status === 'success' ? 'success' : detail.status === 'failed' ? 'exception' : undefined" />
            <div v-if="detail.currentStep" class="text-sm text-gray-500 mt-1">{{ detail.currentStep }}</div>
            <div v-if="detail.errorMessage" class="text-sm text-red-500 mt-1">{{ detail.errorMessage }}</div>
            <el-collapse v-if="detail.logText" class="mt-2">
              <el-collapse-item title="安装日志">
                <pre class="bg-gray-100 p-2 rounded text-xs font-mono whitespace-pre-wrap max-h-48 overflow-y-auto">{{ detail.logText }}</pre>
              </el-collapse-item>
            </el-collapse>
          </el-card>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Refresh } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import {
  fetchDistributeTasks,
  fetchDistributeTask,
  fetchDistributeTaskDetails,
  cancelDistributeTask,
  retryDistributeTaskDetail
} from '@/api/prometheus/distribute'
import type { DistributeTask, DistributeTaskDetail } from '@/types/prometheus/distribute'

const loading = ref(false)
const tasks = ref<DistributeTask[]>([])
const filterStatus = ref('')
const drawerVisible = ref(false)
const currentTask = ref<DistributeTask | null>(null)
const currentDetails = ref<DistributeTaskDetail[]>([])

function taskStatusType(status: string) {
  return { pending: 'info', running: '', success: 'success', partial_fail: 'warning', failed: 'danger', cancelled: 'info' }[status] || 'info'
}

function taskStatusLabel(status: string) {
  return { pending: '等待中', running: '运行中', success: '成功', partial_fail: '部分失败', failed: '失败', cancelled: '已取消' }[status] || status
}

function detailStatusType(status: string) {
  return { pending: 'info', running: '', success: 'success', failed: 'danger', cancelled: 'warning' }[status] || 'info'
}

function detailStatusLabel(status: string) {
  return { pending: '等待中', running: '运行中', success: '成功', failed: '失败', cancelled: '已取消' }[status] || status
}

async function loadTasks() {
  loading.value = true
  try {
    const res = await fetchDistributeTasks({ status: filterStatus.value || undefined })
    tasks.value = res?.data?.list || []
  } finally {
    loading.value = false
  }
}

async function showDetail(task: DistributeTask) {
  currentTask.value = task
  drawerVisible.value = true
  try {
    const taskRes = await fetchDistributeTask(task.id)
    currentTask.value = taskRes.data
    const detailRes = await fetchDistributeTaskDetails(task.id)
    currentDetails.value = (detailRes as any)?.data?.list || []
  } catch {
    // ignore
  }
}

async function handleCancel(taskId: string) {
  await cancelDistributeTask(taskId)
  ElMessage.warning('任务已取消')
  loadTasks()
}

async function handleRetry(taskId: string, detailId: string) {
  await retryDistributeTaskDetail(taskId, detailId)
  ElMessage.success('已提交重试')
  showDetail(currentTask.value!)
}

onMounted(() => {
  loadTasks()
})
</script>
