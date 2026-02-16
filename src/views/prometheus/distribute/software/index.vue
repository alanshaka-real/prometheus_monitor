<template>
  <div class="page-container p-4">
    <!-- Toolbar -->
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-3">
          <el-input v-model="filterName" placeholder="搜索组件名称" clearable style="width: 200px" @clear="loadSoftware" @keyup.enter="loadSoftware">
            <template #prefix><el-icon><Search /></el-icon></template>
          </el-input>
          <el-select v-model="filterOsType" placeholder="操作系统" clearable style="width: 130px" @change="loadSoftware">
            <el-option label="Linux" value="linux" />
            <el-option label="macOS" value="darwin" />
          </el-select>
          <el-select v-model="filterOsArch" placeholder="架构" clearable style="width: 130px" @change="loadSoftware">
            <el-option label="amd64" value="amd64" />
            <el-option label="arm64" value="arm64" />
            <el-option label="armv7" value="armv7" />
          </el-select>
          <el-button @click="loadSoftware"><el-icon><Refresh /></el-icon>刷新</el-button>
        </div>
        <div class="flex items-center gap-2">
          <el-button type="primary" @click="showDownloadDialog" :loading="downloading">
            <el-icon><Download /></el-icon>在线更新
          </el-button>
          <el-button @click="showUploadDialog">
            <el-icon><Upload /></el-icon>上传软件包
          </el-button>
          <el-button @click="handleScan" :loading="scanning">
            <el-icon><FolderOpened /></el-icon>扫描软件包目录
          </el-button>
        </div>
      </div>
    </el-card>

    <!-- Software Table -->
    <el-card shadow="never">
      <el-table :data="softwareList" stripe border v-loading="loading">
        <el-table-column prop="displayName" label="组件名称" min-width="160">
          <template #default="{ row }">
            <div class="font-medium">{{ row.displayName }}</div>
            <div class="text-xs text-gray-400 font-mono">{{ row.name }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="version" label="版本" width="110" align="center">
          <template #default="{ row }">
            <el-tag size="small">v{{ row.version }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="osType" label="操作系统" width="100" align="center" />
        <el-table-column prop="osArch" label="架构" width="100" align="center" />
        <el-table-column label="文件" min-width="260">
          <template #default="{ row }">
            <span class="font-mono text-sm">{{ row.fileName }}</span>
          </template>
        </el-table-column>
        <el-table-column label="大小" width="100" align="right">
          <template #default="{ row }">
            {{ formatFileSize(row.fileSize) }}
          </template>
        </el-table-column>
        <el-table-column label="默认端口" width="100" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.defaultPort" size="small" type="info">{{ row.defaultPort }}</el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="注册时间" width="170" />
      </el-table>

      <el-empty v-if="!loading && softwareList.length === 0" description="暂无软件包，请先扫描软件包目录" />
    </el-card>

    <!-- Download Dialog -->
    <el-dialog v-model="downloadDialogVisible" title="在线更新软件包" width="720px" :close-on-click-modal="false">
      <template v-if="!downloadStarted">
        <p class="mb-3 text-sm text-gray-500">从 GitHub Releases 获取各组件最新版本并下载到本地。请选择要更新的组件：</p>
        <div class="mb-4">
          <el-checkbox v-model="selectAll" :indeterminate="isIndeterminate" @change="handleSelectAll">全选</el-checkbox>
        </div>
        <el-checkbox-group v-model="selectedComponents" @change="handleComponentChange" class="flex flex-wrap gap-3">
          <el-checkbox v-for="comp in allComponents" :key="comp.name" :value="comp.name">
            {{ comp.displayName }}
          </el-checkbox>
        </el-checkbox-group>
      </template>

      <template v-else>
        <!-- Checking phase -->
        <div v-if="downloadStatus?.status === 'checking'" class="mb-4 text-center py-4">
          <el-icon class="is-loading text-2xl text-blue-500 mb-2"><Refresh /></el-icon>
          <div class="text-sm text-gray-500">
            正在检查版本...
            <span v-if="downloadStatus?.currentComponent">{{ downloadStatus.currentComponent }}</span>
          </div>
        </div>

        <!-- Overall Progress (only show when actually downloading) -->
        <div v-if="downloadStatus?.status === 'running'" class="mb-4">
          <div class="flex items-center justify-between mb-1 text-sm">
            <span>下载进度</span>
            <span>{{ downloadStatus.downloadedFiles + downloadStatus.failedFiles }} / {{ downloadStatus.totalFiles }} 文件</span>
          </div>
          <el-progress
            :percentage="overallProgress"
          />
          <div v-if="downloadStatus.currentComponent" class="text-xs text-gray-400 mt-1">
            正在下载: {{ downloadStatus.currentComponent }}
            <span v-if="downloadStatus.currentFile"> - {{ downloadStatus.currentFile }}</span>
          </div>
        </div>

        <!-- Completed summary -->
        <div v-if="downloadStatus?.status === 'completed' || downloadStatus?.status === 'failed'" class="mb-4">
          <el-alert
            :title="downloadStatus.message || ''"
            :type="downloadStatus.status === 'completed' ? (downloadStatus.failedFiles > 0 ? 'warning' : 'success') : 'error'"
            :closable="false"
            show-icon
          >
            <template v-if="downloadStatus.skippedComponents > 0 || downloadStatus.downloadedFiles > 0" #default>
              <div class="text-xs mt-1">
                <span v-if="downloadStatus.skippedComponents > 0">已是最新: {{ downloadStatus.skippedComponents }} 个组件</span>
                <span v-if="downloadStatus.skippedComponents > 0 && downloadStatus.downloadedFiles > 0"> | </span>
                <span v-if="downloadStatus.downloadedFiles > 0">已下载: {{ downloadStatus.downloadedFiles }} 个文件</span>
                <span v-if="downloadStatus.failedFiles > 0"> | 失败: {{ downloadStatus.failedFiles }} 个文件</span>
              </div>
            </template>
          </el-alert>
        </div>

        <!-- Component Results Table -->
        <el-table v-if="downloadStatus?.results?.length" :data="downloadStatus.results" size="small" border class="mb-4">
          <el-table-column prop="displayName" label="组件" width="160" />
          <el-table-column label="本地版本" width="100" align="center">
            <template #default="{ row }">
              <span v-if="row.previousVersion">v{{ row.previousVersion }}</span>
              <span v-else class="text-gray-400">无</span>
            </template>
          </el-table-column>
          <el-table-column label="最新版本" width="100" align="center">
            <template #default="{ row }">
              <span v-if="row.newVersion">v{{ row.newVersion }}</span>
              <span v-else class="text-gray-400">-</span>
            </template>
          </el-table-column>
          <el-table-column prop="status" label="状态" width="110" align="center">
            <template #default="{ row }">
              <el-tag :type="statusTagType(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="详情" min-width="120" align="center">
            <template #default="{ row }">
              <template v-if="row.status === 'skipped'">
                <span class="text-gray-400">无需更新</span>
              </template>
              <template v-else-if="row.filesDownloaded || row.filesFailed">
                {{ row.filesDownloaded }} 成功
                <span v-if="row.filesFailed" class="text-red-500"> / {{ row.filesFailed }} 失败</span>
              </template>
              <template v-else>
                <span class="text-gray-400">-</span>
              </template>
            </template>
          </el-table-column>
        </el-table>

        <!-- Log Output -->
        <div class="border rounded p-2 bg-gray-900 text-gray-200 text-xs font-mono overflow-auto" style="max-height: 200px" ref="logContainerRef">
          <div v-for="(log, i) in downloadLogs" :key="i" :class="logLevelClass(log.level)">
            <span class="text-gray-500">{{ formatLogTime(log.timestamp) }}</span> {{ log.line }}
          </div>
          <div v-if="downloadLogs.length === 0" class="text-gray-500">等待日志输出...</div>
        </div>
      </template>

      <template #footer>
        <template v-if="!downloadStarted">
          <el-button @click="downloadDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="startDownload" :disabled="selectedComponents.length === 0">开始下载</el-button>
        </template>
        <template v-else>
          <el-button v-if="downloadStatus?.status !== 'running'" @click="handleDownloadComplete">
            刷新列表并关闭
          </el-button>
          <span v-else class="text-sm text-gray-400">下载进行中，请勿关闭...</span>
        </template>
      </template>
    </el-dialog>

    <!-- Upload Dialog -->
    <el-dialog v-model="uploadDialogVisible" title="上传软件包" width="520px" :close-on-click-modal="false">
      <p class="mb-2 text-sm text-gray-500">上传 tar.gz 软件包文件，系统将自动解析文件名并注册到数据库。</p>
      <p class="mb-4 text-xs text-gray-400">
        文件命名规范：<code class="bg-gray-100 px-1 rounded">{'{name}'}-{'{version}'}.{'{os}'}-{'{arch}'}.tar.gz</code><br/>
        示例：<code class="bg-gray-100 px-1 rounded">node_exporter-1.10.2.linux-amd64.tar.gz</code>
      </p>

      <el-upload
        ref="uploadRef"
        drag
        :auto-upload="false"
        :limit="1"
        accept=".tar.gz,.gz"
        :on-change="handleUploadChange"
        :on-exceed="handleUploadExceed"
      >
        <el-icon class="el-icon--upload"><Upload /></el-icon>
        <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
        <template #tip>
          <div class="el-upload__tip">只能上传 .tar.gz 文件，且不超过 500MB</div>
        </template>
      </el-upload>

      <template #footer>
        <el-button @click="uploadDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleUpload" :loading="uploading" :disabled="!uploadFile">上传</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { Search, Refresh, FolderOpened, Download, Upload } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import type { UploadFile, UploadInstance, UploadRawFile } from 'element-plus'
import {
  fetchDistributeSoftware,
  scanDistributeSoftware,
  downloadLatestSoftware,
  getDownloadStatus,
  uploadSoftwarePackage
} from '@/api/prometheus/distribute'
import { useDistributeWebSocket } from '@/hooks/useDistributeWebSocket'
import type { DistributeSoftware, SoftwareDownloadVO, TaskLogMessage } from '@/types/prometheus/distribute'

const loading = ref(false)
const scanning = ref(false)
const softwareList = ref<DistributeSoftware[]>([])
const filterName = ref('')
const filterOsType = ref('')
const filterOsArch = ref('')

// ==================== Download State ====================
const downloading = ref(false)
const downloadDialogVisible = ref(false)
const downloadStarted = ref(false)
const downloadId = ref('')
const downloadStatus = ref<SoftwareDownloadVO | null>(null)
const downloadLogs = ref<TaskLogMessage[]>([])
const logContainerRef = ref<HTMLElement | null>(null)
let pollTimer: ReturnType<typeof setInterval> | null = null
let wsHook: ReturnType<typeof useDistributeWebSocket> | null = null

const allComponents = [
  { name: 'prometheus', displayName: 'Prometheus Server' },
  { name: 'node_exporter', displayName: 'Node Exporter' },
  { name: 'blackbox_exporter', displayName: 'Blackbox Exporter' },
  { name: 'process_exporter', displayName: 'Process Exporter' },
  { name: 'mysql_exporter', displayName: 'MySQL Exporter' },
  { name: 'redis_exporter', displayName: 'Redis Exporter' },
  { name: 'nginx_exporter', displayName: 'Nginx Exporter' },
  { name: 'cadvisor', displayName: 'cAdvisor' }
]

const selectedComponents = ref<string[]>(allComponents.map(c => c.name))
const selectAll = ref(true)
const isIndeterminate = ref(false)

// ==================== Upload State ====================
const uploadDialogVisible = ref(false)
const uploading = ref(false)
const uploadFile = ref<UploadRawFile | null>(null)
const uploadRef = ref<UploadInstance>()

// ==================== Computed ====================
const overallProgress = computed(() => {
  if (!downloadStatus.value) return 0
  const total = downloadStatus.value.totalFiles
  const done = downloadStatus.value.downloadedFiles + downloadStatus.value.failedFiles
  return total > 0 ? Math.round((done / total) * 100) : 0
})

// ==================== Common ====================
function formatFileSize(bytes: number) {
  if (!bytes) return '-'
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

async function loadSoftware() {
  loading.value = true
  try {
    const res = await fetchDistributeSoftware({
      name: filterName.value || undefined,
      osType: filterOsType.value || undefined,
      osArch: filterOsArch.value || undefined
    })
    softwareList.value = res?.data?.list || []
  } finally {
    loading.value = false
  }
}

async function handleScan() {
  scanning.value = true
  try {
    const res = await scanDistributeSoftware()
    ElMessage.success((res as any)?.data?.message || '扫描完成')
    loadSoftware()
  } finally {
    scanning.value = false
  }
}

// ==================== Download ====================
function handleSelectAll(val: boolean | string | number) {
  selectedComponents.value = val ? allComponents.map(c => c.name) : []
  isIndeterminate.value = false
}

function handleComponentChange(val: (string | number | boolean)[]) {
  selectAll.value = val.length === allComponents.length
  isIndeterminate.value = val.length > 0 && val.length < allComponents.length
}

function showDownloadDialog() {
  downloadStarted.value = false
  downloadStatus.value = null
  downloadLogs.value = []
  downloadDialogVisible.value = true
}

async function startDownload() {
  downloadStarted.value = true
  downloading.value = true

  try {
    const res = await downloadLatestSoftware(selectedComponents.value)
    downloadId.value = (res as any)?.data?.downloadId

    if (!downloadId.value) {
      ElMessage.error('启动下载任务失败')
      downloading.value = false
      return
    }

    // Connect WebSocket for real-time logs
    wsHook = useDistributeWebSocket(downloadId.value)
    wsHook.connect()

    // Start polling for status as fallback
    pollTimer = setInterval(async () => {
      try {
        const statusRes = await getDownloadStatus(downloadId.value)
        downloadStatus.value = (statusRes as any)?.data || null

        // Merge WebSocket logs
        if (wsHook && wsHook.logs.value.length > downloadLogs.value.length) {
          downloadLogs.value = [...wsHook.logs.value]
          scrollLogToBottom()
        }

        if (downloadStatus.value?.status !== 'running') {
          stopPolling()
          downloading.value = false
        }
      } catch {
        // Ignore polling errors
      }
    }, 3000)
  } catch (e: any) {
    ElMessage.error(e?.message || '启动下载失败')
    downloading.value = false
  }
}

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
  if (wsHook) {
    wsHook.disconnect()
    wsHook = null
  }
}

function handleDownloadComplete() {
  stopPolling()
  downloadDialogVisible.value = false
  downloading.value = false
  loadSoftware()
}

function scrollLogToBottom() {
  nextTick(() => {
    if (logContainerRef.value) {
      logContainerRef.value.scrollTop = logContainerRef.value.scrollHeight
    }
  })
}

function statusTagType(status: string) {
  switch (status) {
    case 'success': return 'success'
    case 'partial': return 'warning'
    case 'failed': return 'danger'
    case 'skipped': return 'info'
    default: return 'info'
  }
}

function statusText(status: string) {
  switch (status) {
    case 'success': return '成功'
    case 'partial': return '部分成功'
    case 'failed': return '失败'
    case 'skipped': return '已是最新'
    default: return status
  }
}

function logLevelClass(level: string) {
  switch (level) {
    case 'error': return 'text-red-400'
    case 'warn': return 'text-yellow-400'
    default: return ''
  }
}

function formatLogTime(timestamp: string) {
  if (!timestamp) return ''
  try {
    const d = new Date(timestamp)
    return d.toLocaleTimeString()
  } catch {
    return ''
  }
}

// ==================== Upload ====================
function showUploadDialog() {
  uploadFile.value = null
  uploadRef.value?.clearFiles()
  uploadDialogVisible.value = true
}

function handleUploadChange(file: UploadFile) {
  if (file.raw) {
    if (!file.name.endsWith('.tar.gz')) {
      ElMessage.warning('请上传 .tar.gz 格式的文件')
      uploadRef.value?.clearFiles()
      uploadFile.value = null
      return
    }
    uploadFile.value = file.raw
  }
}

function handleUploadExceed() {
  ElMessage.warning('只能上传一个文件，请先移除已选文件')
}

async function handleUpload() {
  if (!uploadFile.value) return

  uploading.value = true
  try {
    const res = await uploadSoftwarePackage(uploadFile.value)
    const data = (res as any)?.data
    ElMessage.success(data?.message || '上传成功')
    uploadDialogVisible.value = false
    loadSoftware()
  } catch (e: any) {
    // Error is handled by the HTTP interceptor
  } finally {
    uploading.value = false
  }
}

// ==================== Lifecycle ====================
onMounted(() => {
  loadSoftware()
})

onUnmounted(() => {
  stopPolling()
})
</script>
