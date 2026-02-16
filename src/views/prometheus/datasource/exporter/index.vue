<template>
  <div class="page-container p-4">
    <!-- Health Overview Cards -->
    <div class="grid grid-cols-5 gap-4 mb-4">
      <el-card shadow="never" class="text-center">
        <div class="text-2xl font-bold">{{ exporters.length }}</div>
        <div class="text-sm text-gray-500">总数</div>
      </el-card>
      <el-card shadow="never" class="text-center">
        <div class="text-2xl font-bold text-green-500">{{ statusCounts.running }}</div>
        <div class="text-sm text-gray-500">运行中</div>
      </el-card>
      <el-card shadow="never" class="text-center">
        <div class="text-2xl font-bold text-gray-400">{{ statusCounts.stopped }}</div>
        <div class="text-sm text-gray-500">已停止</div>
      </el-card>
      <el-card shadow="never" class="text-center">
        <div class="text-2xl font-bold text-red-500">{{ statusCounts.error }}</div>
        <div class="text-sm text-gray-500">异常</div>
      </el-card>
      <el-card shadow="never" class="text-center">
        <div class="text-2xl font-bold text-blue-500">{{ statusCounts.unlinked }}</div>
        <div class="text-sm text-gray-500">未关联</div>
      </el-card>
    </div>

    <el-card shadow="never" class="mb-4">
      <div class="flex items-center justify-between mb-4">
        <el-input v-model="searchKeyword" placeholder="搜索 Exporter 名称/主机" clearable style="width: 300px" prefix-icon="Search" />
        <div class="flex gap-2">
          <el-button @click="handleBatchRefreshStatus" :loading="batchRefreshing" :disabled="exporters.filter(e => e.machineId).length === 0">
            <el-icon class="mr-1"><Refresh /></el-icon>刷新全部状态
          </el-button>
          <el-button type="warning" @click="handleAutoDetect">
            <el-icon class="mr-1"><Aim /></el-icon>自动探测
          </el-button>
          <el-button type="success" @click="handleImport">
            <el-icon class="mr-1"><Download /></el-icon>从实例导入
          </el-button>
          <el-button type="primary" @click="handleAdd">
            <el-icon class="mr-1"><Plus /></el-icon>新增 Exporter
          </el-button>
        </div>
      </div>

      <el-tabs v-model="activeTab" @tab-change="handleTabChange">
        <el-tab-pane v-for="tab in tabs" :key="tab.value" :label="`${tab.label} (${getCountByType(tab.value)})`" :name="tab.value" />
      </el-tabs>

      <el-table :data="filteredExporters" v-loading="loading" stripe border @selection-change="handleSelectionChange" ref="mainTableRef">
        <el-table-column type="selection" width="45" />
        <el-table-column prop="name" label="名称" min-width="180" />
        <el-table-column label="地址" width="180">
          <template #default="{ row }">{{ row.host }}:{{ row.port }}</template>
        </el-table-column>
        <el-table-column label="关联机器" width="160">
          <template #default="{ row }">
            <template v-if="row.machineId">
              <span class="text-sm">{{ getMachineName(row.machineId) }}</span>
            </template>
            <el-tag v-else type="info" size="small">未关联</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="interval" label="采集间隔" width="90" />
        <el-table-column prop="status" label="状态" width="120" align="center">
          <template #default="{ row }">
            <div class="flex items-center justify-center gap-1">
              <StatusIndicator :status="row.status" />
              <el-button v-if="row.machineId" size="small" :icon="Refresh" circle link
                :loading="refreshingIds.has(row.id)" @click.stop="handleRefreshStatus(row)" />
            </div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" link @click="handleToggle(row)" :loading="togglingIds.has(row.id)">
              {{ row.status === 'running' ? '停止' : '启动' }}
            </el-button>
            <el-button v-if="row.machineId" size="small" type="warning" link @click="handleRestart(row)" :loading="restartingIds.has(row.id)">
              重启
            </el-button>
            <el-button v-if="row.machineId" size="small" link @click="handleShowConfig(row)">
              <el-icon><Setting /></el-icon>
            </el-button>
            <el-button v-if="row.machineId" size="small" link @click="handleShowLogs(row)">
              <el-icon><Document /></el-icon>
            </el-button>
            <el-button size="small" type="primary" link @click="handleEdit(row)">编辑</el-button>
            <el-popconfirm title="确认删除?" @confirm="handleDelete(row.id)">
              <template #reference>
                <el-button size="small" type="danger" link>删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>

      <!-- Batch operation bar -->
      <div v-if="selectedRows.length > 0" class="mt-3 flex items-center gap-3">
        <span class="text-sm text-gray-500">已选 {{ selectedRows.length }} 项</span>
        <el-button size="small" type="success" @click="handleBatchOperation('start')" :loading="batchOperating">批量启动</el-button>
        <el-button size="small" type="danger" @click="handleBatchOperation('stop')" :loading="batchOperating">批量停止</el-button>
        <el-button size="small" type="warning" @click="handleBatchOperation('restart')" :loading="batchOperating">批量重启</el-button>
        <el-button size="small" @click="handleBatchOperation('status')" :loading="batchOperating">批量刷新状态</el-button>
      </div>
    </el-card>

    <!-- Add/Edit Dialog -->
    <el-dialog v-model="dialogVisible" :title="editingExporter ? '编辑 Exporter' : '新增 Exporter'" width="600px" destroy-on-close>
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="100px">
        <el-form-item label="类型" prop="type">
          <el-select v-model="formData.type" style="width: 100%">
            <el-option v-for="tab in tabs.filter(t => t.value !== 'all')" :key="tab.value" :label="tab.label" :value="tab.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="名称" prop="name">
          <el-input v-model="formData.name" placeholder="Exporter 名称" />
        </el-form-item>
        <el-form-item label="主机" prop="host">
          <el-input v-model="formData.host" placeholder="10.0.1.10" />
        </el-form-item>
        <el-form-item label="端口" prop="port">
          <el-input-number v-model="formData.port" :min="1" :max="65535" style="width: 100%" />
        </el-form-item>
        <el-form-item label="采集间隔">
          <el-select v-model="formData.interval" style="width: 100%">
            <el-option label="15秒" value="15s" />
            <el-option label="30秒" value="30s" />
            <el-option label="60秒" value="60s" />
          </el-select>
        </el-form-item>
        <el-form-item label="指标路径">
          <el-input v-model="formData.metricsPath" placeholder="/metrics" />
        </el-form-item>
        <el-divider content-position="left">机器关联（可选）</el-divider>
        <el-form-item label="关联机器">
          <el-select v-model="formData.machineId" placeholder="选择已注册机器" clearable style="width: 100%"
            :loading="machinesLoading" @change="handleMachineChange">
            <el-option v-for="m in machines" :key="m.id" :label="`${m.name} (${m.ip})`" :value="m.id" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="formData.machineId" label="服务名">
          <el-input v-model="formData.serviceName" :placeholder="defaultServiceName" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">确定</el-button>
      </template>
    </el-dialog>

    <!-- Import Dialog -->
    <el-dialog v-model="importDialogVisible" title="从 Prometheus 实例导入 Exporter" width="720px" destroy-on-close>
      <el-steps :active="importStep - 1" finish-status="success" class="mb-6">
        <el-step title="选择实例" />
        <el-step title="选择目标" />
        <el-step title="确认导入" />
      </el-steps>

      <!-- Step 1: Select Instance -->
      <div v-if="importStep === 1">
        <el-form label-width="120px">
          <el-form-item label="Prometheus 实例">
            <el-select v-model="selectedInstanceId" placeholder="请选择已有实例" style="width: 100%" v-loading="instancesLoading">
              <el-option v-for="inst in instances" :key="inst.id" :label="inst.name" :value="inst.id">
                <div class="flex items-center justify-between w-full">
                  <span>{{ inst.name }}</span>
                  <span class="text-xs text-gray-400 ml-2">{{ inst.url }}</span>
                </div>
              </el-option>
            </el-select>
          </el-form-item>
        </el-form>
      </div>

      <!-- Step 2: Select Targets -->
      <div v-if="importStep === 2" v-loading="targetsLoading">
        <el-table :data="importTargets" stripe border @selection-change="handleImportSelectionChange" ref="importTableRef" max-height="400">
          <el-table-column type="selection" width="45" :selectable="(row: ImportTarget) => !row.duplicate" />
          <el-table-column prop="name" label="Job 名称" min-width="140" />
          <el-table-column prop="host" label="主机" min-width="130" />
          <el-table-column prop="port" label="端口" width="80" />
          <el-table-column label="类型" width="120">
            <template #default="{ row }">
              <el-select v-model="row.type" size="small" :disabled="row.duplicate">
                <el-option v-for="tab in tabs.filter(t => t.value !== 'all')" :key="tab.value" :label="tab.label" :value="tab.value" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="" width="60" align="center">
            <template #default="{ row }">
              <el-tag v-if="row.duplicate" type="warning" size="small">重复</el-tag>
            </template>
          </el-table-column>
        </el-table>
        <div class="mt-3 text-sm text-gray-500">
          共 {{ importTargets.length }} 个目标，已选 {{ selectedImportTargets.length }} 个<template v-if="duplicateCount > 0">，{{ duplicateCount }} 个重复</template>
        </div>
      </div>

      <!-- Step 3: Confirm -->
      <div v-if="importStep === 3">
        <p class="mb-4">
          将导入 <strong>{{ selectedImportTargets.length }}</strong> 个 Exporter（来自实例「{{ selectedInstanceName }}」）
        </p>
        <el-table :data="selectedImportTargets" stripe border max-height="400">
          <el-table-column prop="name" label="名称" min-width="140" />
          <el-table-column label="地址" min-width="180">
            <template #default="{ row }">{{ row.host }}:{{ row.port }}</template>
          </el-table-column>
          <el-table-column label="类型" width="100">
            <template #default="{ row }">
              {{ tabs.find(t => t.value === row.type)?.label || row.type }}
            </template>
          </el-table-column>
        </el-table>
      </div>

      <template #footer>
        <div class="flex justify-between w-full">
          <div>
            <el-button v-if="importStep > 1" @click="importStep--">上一步</el-button>
          </div>
          <div class="flex gap-2">
            <el-button @click="importDialogVisible = false">取消</el-button>
            <el-button v-if="importStep < 3" type="primary" @click="handleImportNext" :disabled="importStep === 1 && !selectedInstanceId">
              下一步
            </el-button>
            <el-button v-if="importStep === 3" type="primary" @click="handleImportConfirm" :loading="importSubmitting" :disabled="selectedImportTargets.length === 0">
              确认导入
            </el-button>
          </div>
        </div>
      </template>
    </el-dialog>

    <!-- Auto Detect Drawer -->
    <el-drawer v-model="detectDrawerVisible" title="自动探测服务" size="720px" destroy-on-close>
      <!-- Config Phase -->
      <template v-if="detectPhase === 'config'">
        <p class="mb-4 text-sm text-gray-500">选择要探测的服务类型及端口，将对所有已注册主机进行扫描。</p>
        <el-checkbox-group v-model="detectSelectedServices" class="mb-4">
          <div v-for="svc in detectServiceOptions" :key="svc.key" class="flex items-center mb-3">
            <el-checkbox :label="svc.key" :value="svc.key" class="mr-2" style="width: 180px">{{ svc.label }}</el-checkbox>
            <el-input-number v-model="svc.port" :min="1" :max="65535" size="small" style="width: 120px" controls-position="right" />
          </div>
        </el-checkbox-group>
      </template>

      <!-- Results Phase -->
      <template v-if="detectPhase === 'results'">
        <div class="flex gap-4 mb-4">
          <el-tag type="success">发现 {{ detectResultStats.detected }} 个服务</el-tag>
          <el-tag type="warning">已注册 {{ detectResultStats.alreadyRegistered }} 个</el-tag>
          <el-tag type="info">新发现 {{ detectResultStats.newFound }} 个</el-tag>
        </div>
        <el-table
          :data="detectResultsFiltered"
          stripe border
          @selection-change="handleDetectSelectionChange"
          ref="detectTableRef"
          max-height="400"
        >
          <el-table-column type="selection" width="45" :selectable="(row: any) => !row.alreadyRegistered" />
          <el-table-column prop="machineName" label="主机名" min-width="120" />
          <el-table-column prop="machineIp" label="IP" min-width="130" />
          <el-table-column label="服务类型" width="160">
            <template #default="{ row }">
              <el-select v-model="row.exporterType" size="small" :disabled="row.alreadyRegistered">
                <el-option v-for="tab in tabs.filter(t => t.value !== 'all')" :key="tab.value" :label="tab.label" :value="tab.value" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column prop="port" label="端口" width="80" />
          <el-table-column label="延迟" width="80">
            <template #default="{ row }">{{ row.latencyMs ? row.latencyMs + 'ms' : '-' }}</template>
          </el-table-column>
          <el-table-column label="" width="80" align="center">
            <template #default="{ row }">
              <el-tag v-if="row.alreadyRegistered" type="warning" size="small">已注册</el-tag>
            </template>
          </el-table-column>
        </el-table>
        <div class="mt-4 flex items-center gap-4">
          <span class="text-sm text-gray-500">关联实例（可选）：</span>
          <el-select v-model="detectInstanceId" placeholder="不关联" clearable style="width: 240px" size="small">
            <el-option v-for="inst in instances" :key="inst.id" :label="inst.name" :value="inst.id" />
          </el-select>
        </div>
      </template>

      <template #footer>
        <div class="flex justify-between w-full">
          <div>
            <el-button v-if="detectPhase === 'results'" @click="detectPhase = 'config'">返回配置</el-button>
          </div>
          <div class="flex gap-2">
            <el-button @click="detectDrawerVisible = false">关闭</el-button>
            <el-button v-if="detectPhase === 'config'" type="primary" @click="startDetection" :loading="detecting"
              :disabled="detectSelectedServices.length === 0">
              开始探测
            </el-button>
            <el-button v-if="detectPhase === 'results'" type="primary" @click="handleDetectRegister" :loading="detectRegistering"
              :disabled="selectedDetectServices.length === 0">
              注册为 Exporter
            </el-button>
          </div>
        </div>
      </template>
    </el-drawer>

    <!-- Config Drawer -->
    <el-drawer v-model="configDrawerVisible" title="Exporter 配置管理" size="680px" destroy-on-close>
      <template v-if="configExporter">
        <div class="flex items-center gap-4 mb-4 pb-4 border-b">
          <div>
            <div class="font-bold text-lg">{{ configExporter.name }}</div>
            <div class="text-sm text-gray-500">{{ getMachineName(configExporter.machineId!) }} / {{ configExporter.host }}:{{ configExporter.port }}</div>
          </div>
          <StatusIndicator :status="configExporter.status" />
        </div>

        <div v-loading="configLoading">
          <el-tabs v-model="configActiveTab">
            <el-tab-pane label="服务配置" name="service">
              <div class="mb-2 text-sm text-gray-500">systemd 服务文件内容</div>
              <el-input v-model="configData.serviceFileContent" type="textarea" :rows="16"
                :style="{ fontFamily: 'monospace' }" placeholder="服务文件内容..." />
            </el-tab-pane>
            <el-tab-pane label="启动参数" name="flags">
              <div class="mb-2 text-sm text-gray-500">命令行启动参数（每行一个）</div>
              <el-input v-model="configData.cliFlags" type="textarea" :rows="12"
                :style="{ fontFamily: 'monospace' }" placeholder="--web.listen-address=:9100&#10;--collector.systemd" />
            </el-tab-pane>
            <el-tab-pane label="基本信息" name="info">
              <el-descriptions :column="1" border>
                <el-descriptions-item label="二进制路径">{{ configExporter.binaryPath || '-' }}</el-descriptions-item>
                <el-descriptions-item label="版本">{{ configData.binaryVersion || '-' }}</el-descriptions-item>
                <el-descriptions-item label="安装目录">{{ configExporter.installDir || '-' }}</el-descriptions-item>
                <el-descriptions-item label="服务名">{{ configExporter.serviceName || '-' }}</el-descriptions-item>
                <el-descriptions-item label="PID">{{ configExporter.pid || '-' }}</el-descriptions-item>
                <el-descriptions-item label="运行状态">{{ configData.runningStatus || '-' }}</el-descriptions-item>
                <el-descriptions-item label="服务文件存在">
                  <el-tag :type="configData.serviceExists ? 'success' : 'danger'" size="small">
                    {{ configData.serviceExists ? '是' : '否' }}
                  </el-tag>
                </el-descriptions-item>
              </el-descriptions>
            </el-tab-pane>
          </el-tabs>
        </div>
      </template>

      <template #footer>
        <div class="flex gap-2">
          <el-button @click="configDrawerVisible = false">关闭</el-button>
          <el-button type="primary" @click="handleSaveConfig(false)" :loading="configSaving">仅保存</el-button>
          <el-button type="warning" @click="handleSaveConfig(true)" :loading="configSaving">保存并重启</el-button>
        </div>
      </template>
    </el-drawer>

    <!-- Log Drawer -->
    <el-drawer v-model="logDrawerVisible" title="Exporter 日志" size="720px" destroy-on-close>
      <template v-if="logExporter">
        <div class="flex items-center gap-4 mb-4">
          <span class="text-sm text-gray-500">日志行数：</span>
          <el-select v-model="logLines" size="small" style="width: 100px" @change="loadExporterLogs">
            <el-option :value="50" label="50 行" />
            <el-option :value="100" label="100 行" />
            <el-option :value="200" label="200 行" />
            <el-option :value="500" label="500 行" />
          </el-select>
          <el-button size="small" :icon="Refresh" @click="loadExporterLogs" :loading="logLoading">刷新</el-button>
        </div>
        <div v-loading="logLoading"
          ref="logContainerRef"
          class="p-4 rounded overflow-auto"
          style="background: #1e1e1e; color: #d4d4d4; font-family: 'Cascadia Code', 'Fira Code', 'Consolas', monospace; font-size: 12px; line-height: 1.5; max-height: calc(100vh - 240px); white-space: pre-wrap; word-break: break-all;">{{ logContent || '暂无日志' }}</div>
      </template>
    </el-drawer>

    <!-- Operation History Dialog -->
    <el-dialog v-model="operationDialogVisible" title="操作记录" width="800px" destroy-on-close>
      <el-table :data="operationLogs" v-loading="operationLogsLoading" stripe border>
        <el-table-column prop="createdAt" label="时间" width="180" />
        <el-table-column prop="operation" label="操作" width="120">
          <template #default="{ row }">
            <el-tag :type="operationTagType(row.operation)" size="small">{{ operationLabel(row.operation) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="operator" label="操作者" width="100" />
        <el-table-column label="结果" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="row.success ? 'success' : 'danger'" size="small">{{ row.success ? '成功' : '失败' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="message" label="消息" min-width="200" show-overflow-tooltip />
        <el-table-column label="" width="60" align="center">
          <template #default="{ row }">
            <el-button v-if="row.detail" size="small" link @click="showOperationDetail(row)">
              <el-icon><View /></el-icon>
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>

    <!-- Operation Detail Dialog -->
    <el-dialog v-model="operationDetailVisible" title="SSH 输出详情" width="640px">
      <pre class="p-4 rounded overflow-auto text-sm" style="background: #1e1e1e; color: #d4d4d4; font-family: monospace; max-height: 400px; white-space: pre-wrap;">{{ operationDetailContent }}</pre>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import { Plus, Download, Aim, Refresh, Setting, Document, View } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import StatusIndicator from '@/components/prometheus/StatusIndicator/index.vue'
import {
  fetchExporters,
  createExporter,
  updateExporter,
  deleteExporter,
  toggleExporter,
  fetchInstances,
  getInstanceConfig,
  batchCreateExporters,
  detectExporterServices,
  linkExporterMachine,
  unlinkExporterMachine,
  restartExporter,
  checkExporterStatus,
  batchCheckExporterStatus,
  getExporterConfig,
  updateExporterConfig,
  getExporterLogs,
  getExporterOperationLogs
} from '@/api/prometheus/datasource'
import { fetchDistributeMachines } from '@/api/prometheus/distribute'
import type { ExporterConfig, PrometheusInstance, DetectedService, ExporterOperationRecord } from '@/types/prometheus'

// ==================== Exporter List ====================

const exporters = ref<ExporterConfig[]>([])
const loading = ref(false)
const searchKeyword = ref('')
const activeTab = ref('all')
const dialogVisible = ref(false)
const editingExporter = ref<ExporterConfig | null>(null)
const submitting = ref(false)
const selectedRows = ref<ExporterConfig[]>([])
const mainTableRef = ref()

const tabs = [
  { label: '全部', value: 'all' },
  { label: 'Node', value: 'node' },
  { label: 'Blackbox', value: 'blackbox' },
  { label: 'Process', value: 'process' },
  { label: 'cAdvisor', value: 'cadvisor' },
  { label: 'MySQL', value: 'mysqld' },
  { label: 'Redis', value: 'redis' },
  { label: 'Nginx', value: 'nginx' },
  { label: '自定义', value: 'custom' }
]

// Machine data
const machines = ref<any[]>([])
const machinesLoading = ref(false)

const loadMachines = async () => {
  machinesLoading.value = true
  try {
    const res: any = await fetchDistributeMachines()
    machines.value = res?.data?.list || []
  } catch (e) {
    // ignore
  } finally {
    machinesLoading.value = false
  }
}

const getMachineName = (machineId: string) => {
  const m = machines.value.find(m => m.id === machineId)
  return m ? `${m.name} (${m.ip})` : machineId
}

// Status counts
const statusCounts = computed(() => {
  const running = exporters.value.filter(e => e.status === 'running').length
  const stopped = exporters.value.filter(e => e.status === 'stopped').length
  const error = exporters.value.filter(e => e.status === 'error').length
  const unlinked = exporters.value.filter(e => !e.machineId).length
  return { running, stopped, error, unlinked }
})

const loadExporters = async () => {
  loading.value = true
  try {
    const res: any = await fetchExporters()
    exporters.value = res?.data?.list || []
  } catch (e) {
    // ignore
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadExporters()
  loadMachines()
})

const getCountByType = (type: string) => {
  if (type === 'all') return exporters.value.length
  return exporters.value.filter(e => e.type === type).length
}

const filteredExporters = computed(() => {
  return exporters.value.filter(e => {
    if (activeTab.value !== 'all' && e.type !== activeTab.value) return false
    if (searchKeyword.value && !e.name.includes(searchKeyword.value) && !e.host.includes(searchKeyword.value)) return false
    return true
  })
})

const handleTabChange = () => {}

const handleSelectionChange = (selection: ExporterConfig[]) => {
  selectedRows.value = selection
}

// ==================== Form ====================

const formRef = ref()
const formData = ref({
  type: 'node' as ExporterConfig['type'],
  name: '',
  host: '',
  port: 9100,
  interval: '15s',
  metricsPath: '/metrics',
  machineId: '' as string | undefined,
  serviceName: '' as string | undefined
})
const formRules = {
  type: [{ required: true, message: '请选择类型', trigger: 'change' }],
  name: [{ required: true, message: '请输入名称', trigger: 'blur' }],
  host: [{ required: true, message: '请输入主机地址', trigger: 'blur' }],
  port: [{ required: true, message: '请输入端口', trigger: 'blur' }]
}

const defaultServiceName = computed(() => {
  const typeMap: Record<string, string> = {
    node: 'node_exporter', blackbox: 'blackbox_exporter', process: 'process_exporter',
    cadvisor: 'cadvisor', mysqld: 'mysqld_exporter', redis: 'redis_exporter', nginx: 'nginx_exporter'
  }
  return typeMap[formData.value.type] || formData.value.type
})

const handleMachineChange = (machineId: string) => {
  if (machineId) {
    const machine = machines.value.find(m => m.id === machineId)
    if (machine && !formData.value.host) {
      formData.value.host = machine.ip
    }
  }
}

const handleAdd = () => {
  editingExporter.value = null
  formData.value = { type: 'node', name: '', host: '', port: 9100, interval: '15s', metricsPath: '/metrics', machineId: undefined, serviceName: undefined }
  dialogVisible.value = true
}

const handleEdit = (row: ExporterConfig) => {
  editingExporter.value = row
  formData.value = {
    type: row.type, name: row.name, host: row.host, port: row.port,
    interval: row.interval, metricsPath: row.metricsPath,
    machineId: row.machineId || undefined,
    serviceName: row.serviceName || undefined
  }
  dialogVisible.value = true
}

const handleSubmit = async () => {
  if (!formRef.value) return
  await formRef.value.validate()
  submitting.value = true
  try {
    const data: any = {
      type: formData.value.type,
      name: formData.value.name,
      host: formData.value.host,
      port: formData.value.port,
      interval: formData.value.interval,
      metricsPath: formData.value.metricsPath
    }

    if (editingExporter.value) {
      await updateExporter(editingExporter.value.id, data)

      // Handle machine link changes
      const oldMachineId = editingExporter.value.machineId
      const newMachineId = formData.value.machineId

      if (newMachineId && newMachineId !== oldMachineId) {
        await linkExporterMachine(editingExporter.value.id, {
          machineId: newMachineId,
          serviceName: formData.value.serviceName || undefined
        })
      } else if (!newMachineId && oldMachineId) {
        await unlinkExporterMachine(editingExporter.value.id)
      }

      ElMessage.success('修改成功')
    } else {
      const res: any = await createExporter(data)
      const newId = res?.data?.id

      // Link machine if selected
      if (newId && formData.value.machineId) {
        await linkExporterMachine(newId, {
          machineId: formData.value.machineId,
          serviceName: formData.value.serviceName || undefined
        })
      }

      ElMessage.success('新增成功')
    }
    dialogVisible.value = false
    await loadExporters()
  } catch (e) {
    // ignore
  } finally {
    submitting.value = false
  }
}

const handleDelete = async (id: string) => {
  try {
    await deleteExporter(id)
    ElMessage.success('删除成功')
    await loadExporters()
  } catch (e) {
    // ignore
  }
}

// ==================== Toggle / Restart ====================

const togglingIds = ref(new Set<string>())
const restartingIds = ref(new Set<string>())
const refreshingIds = ref(new Set<string>())

const handleToggle = async (row: ExporterConfig) => {
  const action = row.status === 'running' ? 'stop' : 'start'
  togglingIds.value.add(row.id)
  try {
    await toggleExporter(row.id, action)
    ElMessage.success(`${row.name} 已${action === 'start' ? '启动' : '停止'}`)
    await loadExporters()
  } catch (e) {
    // ignore
  } finally {
    togglingIds.value.delete(row.id)
  }
}

const handleRestart = async (row: ExporterConfig) => {
  restartingIds.value.add(row.id)
  try {
    const res: any = await restartExporter(row.id)
    if (res?.data?.success) {
      ElMessage.success(`${row.name} 已重启`)
    } else {
      ElMessage.warning(res?.data?.message || '重启失败')
    }
    await loadExporters()
  } catch (e) {
    ElMessage.error('重启失败')
  } finally {
    restartingIds.value.delete(row.id)
  }
}

// ==================== Status Refresh ====================

const batchRefreshing = ref(false)

const handleRefreshStatus = async (row: ExporterConfig) => {
  refreshingIds.value.add(row.id)
  try {
    const res: any = await checkExporterStatus(row.id)
    const status = res?.data?.status
    if (status) {
      row.status = status
      row.pid = res?.data?.pid
    }
  } catch (e) {
    // ignore
  } finally {
    refreshingIds.value.delete(row.id)
  }
}

const handleBatchRefreshStatus = async () => {
  const linkedExporters = exporters.value.filter(e => e.machineId)
  if (linkedExporters.length === 0) return

  batchRefreshing.value = true
  try {
    const ids = linkedExporters.map(e => e.id)
    await batchCheckExporterStatus(ids)
    await loadExporters()
    ElMessage.success('状态刷新完成')
  } catch (e) {
    ElMessage.error('批量刷新失败')
  } finally {
    batchRefreshing.value = false
  }
}

// ==================== Batch Operations ====================

const batchOperating = ref(false)

const handleBatchOperation = async (action: string) => {
  const rows = selectedRows.value
  if (rows.length === 0) return

  batchOperating.value = true
  try {
    if (action === 'status') {
      const ids = rows.filter(r => r.machineId).map(r => r.id)
      if (ids.length > 0) {
        await batchCheckExporterStatus(ids)
      }
    } else {
      for (const row of rows) {
        try {
          if (action === 'start') {
            await toggleExporter(row.id, 'start')
          } else if (action === 'stop') {
            await toggleExporter(row.id, 'stop')
          } else if (action === 'restart' && row.machineId) {
            await restartExporter(row.id)
          }
        } catch (e) {
          // continue with next
        }
      }
    }
    await loadExporters()
    ElMessage.success(`批量${action === 'status' ? '刷新状态' : action === 'start' ? '启动' : action === 'stop' ? '停止' : '重启'}完成`)
  } catch (e) {
    ElMessage.error('批量操作失败')
  } finally {
    batchOperating.value = false
  }
}

// ==================== Config Drawer ====================

const configDrawerVisible = ref(false)
const configExporter = ref<ExporterConfig | null>(null)
const configLoading = ref(false)
const configSaving = ref(false)
const configActiveTab = ref('service')
const configData = ref({
  serviceFileContent: '',
  cliFlags: '',
  binaryVersion: '',
  runningStatus: '',
  serviceExists: false
})

const handleShowConfig = async (row: ExporterConfig) => {
  configExporter.value = row
  configActiveTab.value = 'service'
  configDrawerVisible.value = true
  configLoading.value = true

  try {
    const res: any = await getExporterConfig(row.id)
    const data = res?.data
    if (data) {
      configData.value = {
        serviceFileContent: data.serviceFileContent || '',
        cliFlags: data.cliFlags || '',
        binaryVersion: data.binaryVersion || '',
        runningStatus: data.runningStatus || '',
        serviceExists: data.serviceExists || false
      }
    }
  } catch (e: any) {
    ElMessage.error(e?.message || '加载配置失败')
  } finally {
    configLoading.value = false
  }
}

const handleSaveConfig = async (restartAfter: boolean) => {
  if (!configExporter.value) return
  configSaving.value = true
  try {
    const res: any = await updateExporterConfig(configExporter.value.id, {
      cliFlags: configData.value.cliFlags || undefined,
      serviceFileContent: configData.value.serviceFileContent || undefined,
      restartAfterUpdate: restartAfter
    })
    if (res?.data?.success) {
      ElMessage.success(res.data.message || '保存成功')
      await loadExporters()
    } else {
      ElMessage.warning(res?.data?.message || '保存失败')
    }
  } catch (e) {
    ElMessage.error('保存失败')
  } finally {
    configSaving.value = false
  }
}

// ==================== Log Drawer ====================

const logDrawerVisible = ref(false)
const logExporter = ref<ExporterConfig | null>(null)
const logLoading = ref(false)
const logLines = ref(100)
const logContent = ref('')
const logContainerRef = ref<HTMLElement>()

const handleShowLogs = async (row: ExporterConfig) => {
  logExporter.value = row
  logDrawerVisible.value = true
  await loadExporterLogs()
}

const loadExporterLogs = async () => {
  if (!logExporter.value) return
  logLoading.value = true
  try {
    const res: any = await getExporterLogs(logExporter.value.id, { lines: logLines.value })
    logContent.value = res?.data?.logContent || ''

    // Auto scroll to bottom
    await nextTick()
    if (logContainerRef.value) {
      logContainerRef.value.scrollTop = logContainerRef.value.scrollHeight
    }
  } catch (e: any) {
    ElMessage.error(e?.message || '加载日志失败')
  } finally {
    logLoading.value = false
  }
}

// ==================== Operation History ====================

const operationDialogVisible = ref(false)
const operationLogs = ref<ExporterOperationRecord[]>([])
const operationLogsLoading = ref(false)
const operationDetailVisible = ref(false)
const operationDetailContent = ref('')

const operationTagType = (op: string): 'success' | 'danger' | 'warning' | 'primary' | 'info' => {
  const map: Record<string, 'success' | 'danger' | 'warning' | 'primary' | 'info'> = { start: 'success', stop: 'danger', restart: 'warning', config_update: 'primary', status_check: 'info' }
  return map[op] || 'info'
}

const operationLabel = (op: string) => {
  const map: Record<string, string> = { start: '启动', stop: '停止', restart: '重启', config_update: '配置更新', status_check: '状态检查' }
  return map[op] || op
}

const showOperationDetail = (row: ExporterOperationRecord) => {
  operationDetailContent.value = row.detail || ''
  operationDetailVisible.value = true
}

// ==================== Import from Instance ====================

interface ImportTarget {
  name: string
  host: string
  port: number
  type: ExporterConfig['type']
  interval: string
  metricsPath: string
  labels: Record<string, string>
  duplicate: boolean
}

const importDialogVisible = ref(false)
const importStep = ref(1)
const instances = ref<PrometheusInstance[]>([])
const instancesLoading = ref(false)
const selectedInstanceId = ref('')
const targetsLoading = ref(false)
const importTargets = ref<ImportTarget[]>([])
const selectedImportTargets = ref<ImportTarget[]>([])
const importSubmitting = ref(false)
const importTableRef = ref()

const selectedInstanceName = computed(() => {
  const inst = instances.value.find(i => i.id === selectedInstanceId.value)
  return inst?.name || ''
})

const duplicateCount = computed(() => {
  return importTargets.value.filter(t => t.duplicate).length
})

function detectExporterType(jobName: string, port: number): ExporterConfig['type'] {
  const name = jobName.toLowerCase()
  if (name.includes('node')) return 'node'
  if (name.includes('blackbox')) return 'blackbox'
  if (name.includes('process')) return 'process'
  if (name.includes('cadvisor') || name.includes('docker')) return 'cadvisor'
  if (name.includes('mysql')) return 'mysqld'
  if (name.includes('redis')) return 'redis'
  if (name.includes('nginx')) return 'nginx'
  const portMap: Record<number, ExporterConfig['type']> = {
    9100: 'node', 9115: 'blackbox', 9256: 'process',
    8080: 'cadvisor', 9104: 'mysqld', 9121: 'redis', 9113: 'nginx'
  }
  return portMap[port] || 'custom'
}

const handleImport = async () => {
  importStep.value = 1
  selectedInstanceId.value = ''
  importTargets.value = []
  selectedImportTargets.value = []
  importDialogVisible.value = true

  instancesLoading.value = true
  try {
    const res: any = await fetchInstances()
    instances.value = res?.data?.list || []
  } catch (e) {
    // ignore
  } finally {
    instancesLoading.value = false
  }
}

const handleImportNext = async () => {
  if (importStep.value === 1) {
    if (!selectedInstanceId.value) return
    targetsLoading.value = true
    importStep.value = 2
    try {
      const configRes: any = await getInstanceConfig(selectedInstanceId.value)
      const scrapeConfigs = configRes?.data?.scrapeConfigs || []

      // Build existing keys set for dedup
      const existingKeys = new Set(
        exporters.value.map(e => `${e.host}:${e.port}`)
      )

      // Parse scrapeConfigs into flat target list
      const targets: ImportTarget[] = []
      for (const sc of scrapeConfigs) {
        for (const stc of sc.staticConfigs || []) {
          for (const target of stc.targets || []) {
            if (!target || !target.trim()) continue
            const parts = target.split(':')
            const host = parts[0]
            const port = parseInt(parts[1]) || 9090
            const key = `${host}:${port}`
            const isDuplicate = existingKeys.has(key)

            targets.push({
              name: sc.jobName || 'unknown',
              host,
              port,
              type: detectExporterType(sc.jobName || '', port),
              interval: sc.scrapeInterval || '15s',
              metricsPath: sc.metricsPath || '/metrics',
              labels: stc.labels || {},
              duplicate: isDuplicate
            })
          }
        }
      }

      importTargets.value = targets

      if (targets.length === 0) {
        ElMessage.warning('该实例配置中没有可导入的采集目标')
        importStep.value = 1
        return
      }

      // Default select all non-duplicate rows
      await nextTick()
      if (importTableRef.value) {
        targets.forEach(row => {
          if (!row.duplicate) {
            importTableRef.value.toggleRowSelection(row, true)
          }
        })
      }
    } catch (e) {
      ElMessage.error('加载实例配置失败')
      importStep.value = 1
    } finally {
      targetsLoading.value = false
    }
  } else if (importStep.value === 2) {
    if (selectedImportTargets.value.length === 0) {
      ElMessage.warning('请至少选择一个目标')
      return
    }
    importStep.value = 3
  }
}

const handleImportSelectionChange = (selection: ImportTarget[]) => {
  selectedImportTargets.value = selection
}

const handleImportConfirm = async () => {
  importSubmitting.value = true
  try {
    const res: any = await batchCreateExporters({
      instanceId: selectedInstanceId.value,
      exporters: selectedImportTargets.value.map(t => ({
        type: t.type,
        name: t.name,
        host: t.host,
        port: t.port,
        interval: t.interval,
        metricsPath: t.metricsPath,
        labels: t.labels
      }))
    })

    const created = res?.data?.created ?? 0
    const skipped = res?.data?.skipped ?? 0
    if (created > 0) {
      ElMessage.success(`成功导入 ${created} 个 Exporter` + (skipped > 0 ? `，跳过 ${skipped} 个重复` : ''))
    } else {
      ElMessage.warning(`全部 ${skipped} 个目标已存在，未导入新记录`)
    }

    importDialogVisible.value = false
    await loadExporters()
  } catch (e) {
    ElMessage.error('批量导入失败')
  } finally {
    importSubmitting.value = false
  }
}

// ==================== Auto Detect ====================

const detectDrawerVisible = ref(false)
const detectPhase = ref<'config' | 'results'>('config')
const detecting = ref(false)
const detectRegistering = ref(false)
const detectTableRef = ref()
const detectInstanceId = ref('')
const selectedDetectServices = ref<DetectedService[]>([])

const detectServiceOptions = ref([
  { key: 'node_exporter', label: 'Node Exporter', port: 9100 },
  { key: 'blackbox_exporter', label: 'Blackbox Exporter', port: 9115 },
  { key: 'process_exporter', label: 'Process Exporter', port: 9256 },
  { key: 'cadvisor', label: 'cAdvisor', port: 8080 },
  { key: 'mysql_exporter', label: 'MySQL Exporter', port: 9104 },
  { key: 'redis_exporter', label: 'Redis Exporter', port: 9121 },
  { key: 'nginx_exporter', label: 'Nginx Exporter', port: 9113 },
  { key: 'prometheus', label: 'Prometheus', port: 9090 }
])

const detectSelectedServices = ref<string[]>([
  'node_exporter', 'blackbox_exporter', 'mysql_exporter', 'redis_exporter', 'nginx_exporter', 'prometheus'
])

const detectResults = ref<DetectedService[]>([])

const detectResultsFiltered = computed(() => {
  return detectResults.value.filter(s => s.detected)
})

const detectResultStats = computed(() => {
  const detected = detectResults.value.filter(s => s.detected).length
  const alreadyRegistered = detectResults.value.filter(s => s.detected && s.alreadyRegistered).length
  return { detected, alreadyRegistered, newFound: detected - alreadyRegistered }
})

const handleAutoDetect = async () => {
  detectPhase.value = 'config'
  detectResults.value = []
  detectSelectedServices.value = ['node_exporter', 'blackbox_exporter', 'mysql_exporter', 'redis_exporter', 'nginx_exporter', 'prometheus']
  selectedDetectServices.value = []
  detectInstanceId.value = ''
  detectDrawerVisible.value = true

  // Preload instances list
  if (instances.value.length === 0) {
    try {
      const res: any = await fetchInstances()
      instances.value = res?.data?.list || []
    } catch (e) {
      // ignore
    }
  }
}

const startDetection = async () => {
  detecting.value = true
  try {
    const serviceTypes: Record<string, number> = {}
    for (const svc of detectServiceOptions.value) {
      if (detectSelectedServices.value.includes(svc.key)) {
        serviceTypes[svc.key] = svc.port
      }
    }

    const res: any = await detectExporterServices({ serviceTypes })
    detectResults.value = res?.data?.services || []
    detectPhase.value = 'results'

    if (detectResultsFiltered.value.length === 0) {
      ElMessage.info('未发现任何运行中的服务')
      return
    }

    // Default select all non-registered
    await nextTick()
    if (detectTableRef.value) {
      detectResultsFiltered.value.forEach((row: DetectedService) => {
        if (!row.alreadyRegistered) {
          detectTableRef.value.toggleRowSelection(row, true)
        }
      })
    }
  } catch (e) {
    ElMessage.error('探测失败，请稍后重试')
  } finally {
    detecting.value = false
  }
}

const handleDetectSelectionChange = (selection: DetectedService[]) => {
  selectedDetectServices.value = selection
}

const handleDetectRegister = async () => {
  detectRegistering.value = true
  try {
    const res: any = await batchCreateExporters({
      instanceId: detectInstanceId.value || '',
      exporters: selectedDetectServices.value.map((s: DetectedService) => ({
        type: s.exporterType,
        name: `${s.serviceType}@${s.machineIp}`,
        host: s.machineIp,
        port: s.port,
        interval: '15s',
        metricsPath: s.serviceType === 'prometheus' ? '/metrics' : '/metrics',
        labels: {}
      }))
    })

    const created = res?.data?.created ?? 0
    const skipped = res?.data?.skipped ?? 0
    if (created > 0) {
      ElMessage.success(`成功注册 ${created} 个 Exporter` + (skipped > 0 ? `，跳过 ${skipped} 个重复` : ''))
    } else {
      ElMessage.warning('所有选中项已存在，未注册新记录')
    }

    detectDrawerVisible.value = false
    await loadExporters()
  } catch (e) {
    ElMessage.error('注册失败')
  } finally {
    detectRegistering.value = false
  }
}
</script>
