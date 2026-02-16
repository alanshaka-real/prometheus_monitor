<template>
  <div class="page-container p-4">
    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-medium text-lg">部署安装</span>
          <el-steps :active="currentStep" align-center style="max-width: 600px">
            <el-step title="选择机器" />
            <el-step title="选择组件" />
            <el-step title="配置组件" />
            <el-step title="确认部署" />
            <el-step title="执行安装" />
          </el-steps>
        </div>
      </template>

      <!-- Step 0: Select Machines -->
      <div v-show="currentStep === 0">
        <div class="mb-4">
          <el-alert title="选择要安装 Prometheus 组件的目标机器" type="info" :closable="false" show-icon />
        </div>
        <el-table ref="machineTableRef" :data="machines" stripe border @selection-change="handleMachineSelect" v-loading="loadingMachines">
          <el-table-column type="selection" width="50" />
          <el-table-column prop="name" label="名称" min-width="140" />
          <el-table-column prop="ip" label="IP 地址" width="150">
            <template #default="{ row }">
              <span class="font-mono">{{ row.ip }}</span>
            </template>
          </el-table-column>
          <el-table-column label="操作系统" min-width="160">
            <template #default="{ row }">
              <el-tag v-if="row.osDistribution" size="small" type="info">{{ row.osDistribution }}</el-tag>
              <el-tag v-else size="small" type="warning">未检测</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="架构" width="90" align="center">
            <template #default="{ row }">
              <el-tag v-if="row.osArch" size="small">{{ row.osArch }}</el-tag>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="90" align="center">
            <template #default="{ row }">
              <el-tag :type="row.status === 'online' ? 'success' : row.status === 'offline' ? 'danger' : 'info'" size="small">
                {{ { online: '在线', offline: '离线', unknown: '未知' }[row.status] || row.status }}
              </el-tag>
            </template>
          </el-table-column>
        </el-table>
        <div class="mt-3 text-gray-500 text-sm">已选择 {{ selectedMachines.length }} 台机器</div>
      </div>

      <!-- Step 1: Select Components -->
      <div v-show="currentStep === 1">
        <div class="mb-4">
          <el-alert title="选择要安装的 Prometheus 监控组件" type="info" :closable="false" show-icon />
        </div>

        <!-- Prometheus Server area (visually distinct) -->
        <div class="mb-6">
          <div class="text-base font-medium mb-3">Prometheus 服务端</div>
          <el-card shadow="hover" class="cursor-pointer"
            :class="selectedComponents.includes('prometheus') ? 'border-orange-500 border-2 bg-orange-50' : ''"
            @click="toggleComponent('prometheus')">
            <div class="flex items-center gap-3">
              <el-checkbox :model-value="selectedComponents.includes('prometheus')" @click.stop />
              <div>
                <div class="font-medium">Prometheus Server</div>
                <div class="text-sm text-gray-500">Prometheus 监控服务端 — TSDB 时序存储、采集引擎、PromQL 查询、Web UI</div>
                <el-tag size="small" class="mt-1" type="warning">端口: 9090</el-tag>
              </div>
            </div>
          </el-card>
        </div>

        <el-divider>监控采集器 (Exporters)</el-divider>

        <!-- Existing Exporter cards -->
        <div class="grid grid-cols-3 gap-4">
          <el-card v-for="comp in availableComponents" :key="comp.name" shadow="hover"
            :class="{ 'border-blue-500 border-2': selectedComponents.includes(comp.name) }"
            class="cursor-pointer" @click="toggleComponent(comp.name)">
            <div class="flex items-center gap-3">
              <el-checkbox :model-value="selectedComponents.includes(comp.name)" @click.stop />
              <div>
                <div class="font-medium">{{ comp.displayName }}</div>
                <div class="text-sm text-gray-500">{{ comp.description }}</div>
                <el-tag size="small" class="mt-1">端口: {{ comp.defaultPort }}</el-tag>
              </div>
            </div>
          </el-card>
        </div>
      </div>

      <!-- Step 2: Configure Components -->
      <div v-show="currentStep === CONFIG_STEP">
        <!-- Prometheus config section -->
        <template v-if="hasPrometheus">
          <div class="mb-4">
            <el-alert title="配置 Prometheus Server 参数" type="info" :closable="false" show-icon />
          </div>
          <PrometheusConfigEditor v-model="prometheusConfig" />
        </template>

        <!-- Divider when both sections are visible -->
        <el-divider v-if="hasPrometheus && hasNonPrometheus">Exporter 组件配置</el-divider>

        <!-- Exporter config section -->
        <template v-if="hasNonPrometheus">
          <div class="mb-4" v-if="!hasPrometheus">
            <el-alert title="配置 Exporter 组件参数" type="info" :closable="false" show-icon />
          </div>
          <ComponentConfigEditor
            v-model="componentConfigs"
            :selectedComponents="selectedComponents"
          />
        </template>
      </div>

      <!-- Step 3: Confirm -->
      <div v-show="currentStep === CONFIRM_STEP">
        <div class="mb-4">
          <el-alert title="请确认部署信息" type="warning" :closable="false" show-icon />
        </div>
        <el-form label-width="100px">
          <el-form-item label="任务名称">
            <el-input v-model="taskName" placeholder="输入任务名称" style="max-width: 400px" />
          </el-form-item>
        </el-form>
        <el-descriptions :column="1" border class="mt-4">
          <el-descriptions-item label="目标机器">
            <el-tag v-for="m in selectedMachines" :key="m.id" class="mr-2 mb-1" size="small">
              {{ m.name }} ({{ m.ip }})
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="安装组件">
            <el-tag v-for="c in selectedComponents" :key="c" class="mr-2" type="success" size="small">
              {{ getComponentDisplayName(c) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="机器数量">{{ selectedMachines.length }}</el-descriptions-item>
          <el-descriptions-item label="组件数量">{{ selectedComponents.length }}</el-descriptions-item>
          <template v-if="hasPrometheus">
            <el-descriptions-item label="Prometheus 配置">
              监听: {{ prometheusConfig.cliFlags.webListenAddress }}，
              保留: {{ prometheusConfig.cliFlags.storageTsdbRetentionTime }}，
              采集间隔: {{ prometheusConfig.global.scrapeInterval }}
            </el-descriptions-item>
            <el-descriptions-item label="采集任务数">
              {{ prometheusConfig.scrapeConfigs.length }} 个 Job
            </el-descriptions-item>
          </template>
          <!-- Exporter config summaries -->
          <template v-for="comp in nonPrometheusComponents" :key="comp">
            <el-descriptions-item :label="getComponentDisplayName(comp)">
              <span class="text-sm">
                端口: {{ (componentConfigs as any)[comp]?.port || '-' }}，
                安装目录: {{ (componentConfigs as any)[comp]?.installDir || '-' }}
                <template v-if="comp === 'mysql_exporter' && (componentConfigs as any)[comp]?.mysqlUser">
                  ，MySQL: {{ (componentConfigs as any)[comp].mysqlUser }}@{{ (componentConfigs as any)[comp].mysqlHost || 'localhost' }}:{{ (componentConfigs as any)[comp].mysqlPort || 3306 }}
                </template>
                <template v-if="comp === 'redis_exporter' && (componentConfigs as any)[comp]?.redisAddr">
                  ，Redis: {{ (componentConfigs as any)[comp].redisAddr }}
                </template>
                <template v-if="comp === 'nginx_exporter' && (componentConfigs as any)[comp]?.nginxScrapeUri">
                  ，Nginx: {{ (componentConfigs as any)[comp].nginxScrapeUri }}
                </template>
              </span>
            </el-descriptions-item>
          </template>
        </el-descriptions>
      </div>

      <!-- Step 4: Execute -->
      <div v-show="currentStep === EXECUTE_STEP">
        <div class="mb-4 flex items-center justify-between">
          <el-alert v-if="taskStatus === 'running'" title="正在执行安装..." type="info" :closable="false" show-icon />
          <el-alert v-else-if="taskStatus === 'success'" title="所有任务已完成" type="success" :closable="false" show-icon />
          <el-alert v-else-if="taskStatus === 'partial_fail'" title="部分任务失败" type="warning" :closable="false" show-icon />
          <el-alert v-else-if="taskStatus === 'failed'" title="任务执行失败" type="error" :closable="false" show-icon />
          <div class="flex gap-2" v-if="taskStatus === 'running'">
            <el-tag type="info">
              <el-icon class="is-loading mr-1"><Loading /></el-icon>
              WebSocket: {{ wsConnected ? '已连接' : '未连接' }}
            </el-tag>
          </div>
        </div>

        <!-- Progress per detail -->
        <div v-for="detail in taskDetails" :key="detail.id" class="mb-4">
          <el-card shadow="never">
            <div class="flex items-center justify-between mb-2">
              <div>
                <span class="font-medium font-mono">{{ detail.machineIp }}</span>
                <el-tag :type="detailStatusType(detail.status)" size="small" class="ml-2">
                  {{ detailStatusLabel(detail.status) }}
                </el-tag>
              </div>
              <span class="text-sm text-gray-500">{{ wsProgress[detail.id]?.currentStep || detail.currentStep || '-' }}</span>
            </div>
            <el-progress
              :percentage="wsProgress[detail.id]?.progress ?? detail.progress"
              :status="detail.status === 'success' ? 'success' : detail.status === 'failed' ? 'exception' : undefined"
            />
            <div v-if="detail.errorMessage" class="mt-2 text-sm text-red-500">{{ detail.errorMessage }}</div>
          </el-card>
        </div>

        <!-- Deployment Result Summary -->
        <el-card v-if="['success','partial_fail','failed'].includes(taskStatus)" shadow="never" class="mt-4">
          <template #header>
            <div class="flex items-center">
              <span class="font-medium">部署结果摘要</span>
              <el-tag type="success" class="ml-2">成功: {{ summarySuccessCount }}</el-tag>
              <el-tag v-if="summaryFailCount > 0" type="danger" class="ml-2">失败: {{ summaryFailCount }}</el-tag>
            </div>
          </template>
          <el-table :data="taskDetails" stripe border size="small">
            <el-table-column prop="machineIp" label="机器 IP" width="160">
              <template #default="{ row }">
                <span class="font-mono">{{ row.machineIp }}</span>
              </template>
            </el-table-column>
            <el-table-column label="组件" min-width="160">
              <template #default="{ row }">
                <el-tag v-for="c in (row.components || [])" :key="c" size="small" class="mr-1">
                  {{ getComponentDisplayName(c) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="100" align="center">
              <template #default="{ row }">
                <el-tag :type="detailStatusType(row.status)" size="small">
                  {{ detailStatusLabel(row.status) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="错误信息" min-width="200">
              <template #default="{ row }">
                <span v-if="row.errorMessage" class="text-red-500 text-xs">{{ row.errorMessage }}</span>
                <span v-else class="text-gray-400">-</span>
              </template>
            </el-table-column>
          </el-table>
        </el-card>

        <!-- Log Panel -->
        <el-card shadow="never" class="mt-4" v-if="taskStatus === 'running' || wsLogs.length > 0">
          <template #header>
            <div class="flex items-center justify-between">
              <span class="font-medium">安装日志</span>
              <el-button size="small" @click="clearWsLogs">清空</el-button>
            </div>
          </template>
          <div class="bg-gray-900 text-green-400 p-3 rounded font-mono text-xs max-h-96 overflow-y-auto" ref="logPanel">
            <div v-if="wsLogs.length === 0" class="text-gray-500">等待日志输出...</div>
            <div v-for="(log, idx) in wsLogs" :key="idx" :class="{ 'text-red-400': log.level === 'error', 'text-yellow-400': log.level === 'warn' }">
              [{{ log.timestamp }}] {{ log.machineIp }} - {{ log.line }}
            </div>
          </div>
        </el-card>
      </div>

      <!-- Footer Actions -->
      <div class="mt-6 flex justify-end gap-3">
        <el-button v-if="currentStep > 0 && currentStep < EXECUTE_STEP" @click="currentStep--">上一步</el-button>
        <el-button v-if="currentStep < CONFIRM_STEP" type="primary" @click="handleNext"
          :disabled="(currentStep === 0 && selectedMachines.length === 0) || (currentStep === 1 && selectedComponents.length === 0)">
          下一步
        </el-button>
        <el-button v-if="currentStep === CONFIRM_STEP" type="primary" @click="handleDeploy" :loading="deploying">
          开始部署
        </el-button>
        <el-button v-if="currentStep === EXECUTE_STEP && taskStatus === 'running'" type="danger" @click="handleCancel">
          取消任务
        </el-button>
        <template v-if="currentStep === EXECUTE_STEP && ['success', 'partial_fail', 'failed'].includes(taskStatus)">
          <el-button v-if="hasFailedDetails" type="warning" @click="handleRetryFailed" :loading="retrying">
            重新安装失败项
          </el-button>
          <el-button @click="handleBackToDeploy">返回部署安装</el-button>
          <el-button type="primary" @click="handleReset">新建任务</el-button>
        </template>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onUnmounted } from 'vue'
import { Loading } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import {
  fetchDistributeMachines,
  createDistributeTask,
  fetchDistributeTaskDetails,
  cancelDistributeTask,
  fetchDistributeTask,
  retryDistributeTaskDetail
} from '@/api/prometheus/distribute'
import { useDistributeWebSocket } from '@/hooks/useDistributeWebSocket'
import PrometheusConfigEditor from './components/PrometheusConfigEditor.vue'
import ComponentConfigEditor from './components/ComponentConfigEditor.vue'
import type { DistributeMachine, DistributeTaskDetail, PrometheusConfig, ComponentConfigMap } from '@/types/prometheus/distribute'

// Fixed step constants
const CONFIG_STEP = 2
const CONFIRM_STEP = 3
const EXECUTE_STEP = 4

const currentStep = ref(0)
const loadingMachines = ref(false)
const deploying = ref(false)
const retrying = ref(false)
const machines = ref<DistributeMachine[]>([])
const selectedMachines = ref<DistributeMachine[]>([])
const selectedComponents = ref<string[]>([])
const taskName = ref('')
const taskId = ref('')
const taskStatus = ref('')
const taskDetails = ref<DistributeTaskDetail[]>([])
const logPanel = ref<HTMLElement>()
const machineTableRef = ref<any>()

// Prometheus config with defaults
const defaultPrometheusConfig = (): PrometheusConfig => ({
  installDir: '~/prometheus',
  dataDir: '~/prometheus/data',
  global: {
    scrapeInterval: '15s',
    scrapeTimeout: '10s',
    evaluationInterval: '15s',
    externalLabels: {}
  },
  scrapeConfigs: [
    {
      jobName: 'prometheus',
      metricsPath: '/metrics',
      scheme: 'http',
      staticConfigs: [{ targets: ['localhost:9090'], labels: {} }]
    }
  ],
  cliFlags: {
    storageTsdbRetentionTime: '15d',
    storageWalCompression: true,
    webListenAddress: '0.0.0.0:9090',
    webEnableLifecycle: false,
    webEnableAdminApi: false,
    queryTimeout: '2m',
    queryMaxConcurrency: 20,
    logLevel: 'info',
    logFormat: 'logfmt'
  }
})

const prometheusConfig = ref<PrometheusConfig>(defaultPrometheusConfig())
const componentConfigs = ref<ComponentConfigMap>({})

// Component selection helpers
const hasPrometheus = computed(() => selectedComponents.value.includes('prometheus'))
const hasNonPrometheus = computed(() => selectedComponents.value.some(c => c !== 'prometheus'))
const nonPrometheusComponents = computed(() => selectedComponents.value.filter(c => c !== 'prometheus'))

// Deployment result summary
const hasFailedDetails = computed(() => taskDetails.value.some(d => d.status === 'failed'))
const summarySuccessCount = computed(() => taskDetails.value.filter(d => d.status === 'success').length)
const summaryFailCount = computed(() => taskDetails.value.filter(d => d.status === 'failed').length)

// WebSocket state
const wsConnected = ref(false)
const wsProgress = ref<Record<string, { progress: number; currentStep: string }>>({})
const wsLogs = ref<Array<{ timestamp: string; machineIp: string; line: string; level: string }>>([])

let wsInstance: ReturnType<typeof useDistributeWebSocket> | null = null
let pollTimer: ReturnType<typeof setInterval> | null = null

const availableComponents = [
  { name: 'node_exporter', displayName: 'Node Exporter', description: '主机系统指标采集', defaultPort: 9100 },
  { name: 'blackbox_exporter', displayName: 'Blackbox Exporter', description: '黑盒探测（HTTP/TCP/ICMP）', defaultPort: 9115 },
  { name: 'process_exporter', displayName: 'Process Exporter', description: '进程级别指标采集', defaultPort: 9256 },
  { name: 'cadvisor', displayName: 'cAdvisor', description: '容器资源监控', defaultPort: 8080 },
  { name: 'mysql_exporter', displayName: 'MySQL Exporter', description: 'MySQL 数据库指标', defaultPort: 9104 },
  { name: 'redis_exporter', displayName: 'Redis Exporter', description: 'Redis 指标采集', defaultPort: 9121 },
  { name: 'nginx_exporter', displayName: 'Nginx Exporter', description: 'Nginx 指标采集', defaultPort: 9113 }
]

function getComponentDisplayName(name: string) {
  if (name === 'prometheus') return 'Prometheus Server'
  return availableComponents.find(c => c.name === name)?.displayName || name
}

function toggleComponent(name: string) {
  const idx = selectedComponents.value.indexOf(name)
  if (idx >= 0) {
    selectedComponents.value.splice(idx, 1)
  } else {
    selectedComponents.value.push(name)
  }
}

function detailStatusType(status: string) {
  return { pending: 'info', running: '', success: 'success', failed: 'danger', cancelled: 'warning' }[status] || 'info'
}

function detailStatusLabel(status: string) {
  return { pending: '等待中', running: '运行中', success: '成功', failed: '失败', cancelled: '已取消' }[status] || status
}

function handleMachineSelect(selection: DistributeMachine[]) {
  selectedMachines.value = selection
}

function handleNext() {
  // Validate when leaving Step 2 (config step)
  if (currentStep.value === CONFIG_STEP) {
    const errors: string[] = []
    const configs = componentConfigs.value as any
    if (configs.mysql_exporter) {
      if (!configs.mysql_exporter.mysqlUser?.trim()) errors.push('MySQL Exporter: 请填写 MySQL 用户名')
      if (!configs.mysql_exporter.mysqlPassword?.trim()) errors.push('MySQL Exporter: 请填写 MySQL 密码')
    }
    if (configs.redis_exporter) {
      if (!configs.redis_exporter.redisAddr?.trim()) errors.push('Redis Exporter: 请填写 Redis 地址')
    }
    if (configs.nginx_exporter) {
      if (!configs.nginx_exporter.nginxScrapeUri?.trim()) errors.push('Nginx Exporter: 请填写 stub_status URL')
    }
    if (errors.length > 0) {
      ElMessage.error(errors[0])
      return
    }
  }
  currentStep.value++
}

async function loadMachineList() {
  loadingMachines.value = true
  try {
    const res = await fetchDistributeMachines()
    machines.value = res?.data?.list || []
  } finally {
    loadingMachines.value = false
  }
}

async function handleDeploy() {
  if (!taskName.value.trim()) {
    taskName.value = `部署任务 ${new Date().toLocaleString()}`
  }

  deploying.value = true
  try {
    const payload: Record<string, any> = {
      name: taskName.value,
      mode: 'batch_unified',
      components: selectedComponents.value,
      machines: selectedMachines.value.map(m => ({ machineId: m.id }))
    }

    const config: Record<string, any> = {}
    if (hasPrometheus.value) {
      config.prometheusConfig = prometheusConfig.value
    }
    if (hasNonPrometheus.value) {
      config.componentConfigs = componentConfigs.value
    }
    if (Object.keys(config).length > 0) {
      payload.config = config
    }

    const res: any = await createDistributeTask(payload)

    taskId.value = res.data.id
    taskStatus.value = 'running'
    currentStep.value = EXECUTE_STEP

    connectWebSocketAndPoll()
  } catch (e) {
    ElMessage.error('创建任务失败')
  } finally {
    deploying.value = false
  }
}

function connectWebSocketAndPoll() {
  // Connect WebSocket
  wsInstance = useDistributeWebSocket(taskId.value)
  wsInstance.connect()

  // Watch WebSocket data
  watch(() => wsInstance!.connected.value, (val) => { wsConnected.value = val })
  watch(() => wsInstance!.progressMap.value, (val) => {
    wsProgress.value = {}
    for (const [key, msg] of Object.entries(val)) {
      wsProgress.value[key] = { progress: msg.progress, currentStep: msg.currentStep }
    }
  }, { deep: true })
  watch(() => wsInstance!.logs.value, (val) => {
    wsLogs.value = val.map(l => ({
      timestamp: l.timestamp,
      machineIp: l.machineIp,
      line: l.line,
      level: l.level
    }))
    // Auto scroll
    nextTick(() => {
      if (logPanel.value) {
        logPanel.value.scrollTop = logPanel.value.scrollHeight
      }
    })
  }, { deep: true })
  watch(() => wsInstance!.statusMap.value, () => {
    // Reload task details on status changes
    loadTaskDetails()
  }, { deep: true })

  // Poll task status
  startPolling()
  loadTaskDetails()
}

async function loadTaskDetails() {
  if (!taskId.value) return
  try {
    const res = await fetchDistributeTaskDetails(taskId.value)
    taskDetails.value = res?.data?.list || res?.data || []
  } catch {
    // ignore
  }
}

function startPolling() {
  pollTimer = setInterval(async () => {
    if (!taskId.value) return
    try {
      const res: any = await fetchDistributeTask(taskId.value)
      taskStatus.value = res.data?.status
      if (['success', 'partial_fail', 'failed', 'cancelled'].includes(res.data?.status)) {
        stopPolling()
        wsInstance?.disconnect()
        loadTaskDetails()
      }
    } catch {
      // ignore
    }
  }, 3000)
}

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

async function handleCancel() {
  if (!taskId.value) return
  await cancelDistributeTask(taskId.value)
  taskStatus.value = 'cancelled'
  wsInstance?.disconnect()
  stopPolling()
  loadTaskDetails()
  ElMessage.warning('任务已取消')
}

async function handleRetryFailed() {
  if (!taskId.value) return
  const failedDetails = taskDetails.value.filter(d => d.status === 'failed')
  if (failedDetails.length === 0) return

  retrying.value = true
  try {
    for (const detail of failedDetails) {
      await retryDistributeTaskDetail(taskId.value, detail.id)
    }
    taskStatus.value = 'running'
    wsLogs.value = []
    wsProgress.value = {}

    // Reconnect WebSocket and resume polling
    wsInstance?.disconnect()
    stopPolling()
    connectWebSocketAndPoll()

    ElMessage.success(`已重新提交 ${failedDetails.length} 个失败任务`)
  } catch (e) {
    ElMessage.error('重试失败')
  } finally {
    retrying.value = false
  }
}

function handleBackToDeploy() {
  // Go back to step 0, preserve machine and component selections, clear task state
  const preservedMachines = [...selectedMachines.value]
  const preservedComponents = [...selectedComponents.value]

  taskId.value = ''
  taskStatus.value = ''
  taskDetails.value = []
  wsProgress.value = {}
  wsLogs.value = []
  wsInstance?.disconnect()
  wsInstance = null
  stopPolling()
  taskName.value = ''

  currentStep.value = 0
  selectedMachines.value = preservedMachines
  selectedComponents.value = preservedComponents

  // Restore table row selections after DOM update
  nextTick(() => {
    if (machineTableRef.value) {
      for (const m of preservedMachines) {
        const row = machines.value.find(r => r.id === m.id)
        if (row) {
          machineTableRef.value.toggleRowSelection(row, true)
        }
      }
    }
  })
}

function handleReset() {
  currentStep.value = 0
  selectedMachines.value = []
  machineTableRef.value?.clearSelection()
  selectedComponents.value = []
  taskName.value = ''
  taskId.value = ''
  taskStatus.value = ''
  taskDetails.value = []
  wsProgress.value = {}
  wsLogs.value = []
  wsInstance?.disconnect()
  wsInstance = null
  stopPolling()
  // Reset configs to defaults
  prometheusConfig.value = defaultPrometheusConfig()
  componentConfigs.value = {}
}

function clearWsLogs() {
  wsLogs.value = []
  wsInstance?.clearLogs()
}

onUnmounted(() => {
  wsInstance?.disconnect()
  stopPolling()
})

// Load machines on mount
loadMachineList()
</script>
