<template>
  <div class="page-container p-4">
    <!-- Stats cards -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
      <el-card shadow="never" v-for="stat in stats" :key="stat.label">
        <div class="flex items-center justify-between">
          <div>
            <div class="text-sm text-gray-500">{{ stat.label }}</div>
            <div class="text-2xl font-bold mt-1" :style="{ color: stat.color }">{{ stat.value }}</div>
          </div>
          <el-icon :size="32" :color="stat.color"><component :is="stat.icon" /></el-icon>
        </div>
      </el-card>
    </div>

    <!-- Toolbar -->
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center justify-between flex-wrap gap-2">
        <div class="flex items-center gap-2">
          <el-input v-model="searchKeyword" placeholder="搜索实例名称/URL" clearable style="width: 250px" prefix-icon="Search" />
          <el-select v-model="filterGroup" placeholder="选择分组" clearable style="width: 150px">
            <el-option v-for="g in groups" :key="g" :label="g" :value="g" />
          </el-select>
          <el-select v-model="filterStatus" placeholder="状态" clearable style="width: 120px">
            <el-option label="在线" value="online" />
            <el-option label="离线" value="offline" />
          </el-select>
        </div>
        <div class="flex gap-2">
          <el-button type="primary" @click="handleAdd">
            <el-icon class="mr-1"><Plus /></el-icon>新增实例
          </el-button>
          <el-button @click="handleRefresh">
            <el-icon class="mr-1"><Refresh /></el-icon>刷新
          </el-button>
        </div>
      </div>
    </el-card>

    <!-- Table -->
    <el-card shadow="never">
      <el-table :data="filteredInstances" v-loading="loading" stripe border style="width: 100%">
        <el-table-column prop="name" label="实例名称" min-width="180">
          <template #default="{ row }">
            <div class="font-medium">{{ row.name }}</div>
            <div class="text-xs text-gray-400">{{ row.url }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100" align="center">
          <template #default="{ row }">
            <StatusIndicator :status="row.status" />
          </template>
        </el-table-column>
        <el-table-column prop="group" label="分组" width="120" />
        <el-table-column prop="version" label="版本" width="100" />
        <el-table-column prop="scrapeInterval" label="采集间隔" width="100" />
        <el-table-column prop="retentionTime" label="保留时间" width="100" />
        <el-table-column prop="updatedAt" label="更新时间" width="170" />
        <el-table-column label="操作" width="320" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" link @click="handleTestConnection(row)">测试连接</el-button>
            <el-button size="small" type="primary" link @click="handleConfig(row)">配置</el-button>
            <el-button size="small" type="primary" link @click="handleEdit(row)">编辑</el-button>
            <el-popconfirm title="确认删除该实例?" @confirm="handleDelete(row.id)">
              <template #reference>
                <el-button size="small" type="danger" link>删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- Add/Edit Dialog -->
    <el-dialog v-model="dialogVisible" :title="editingInstance ? '编辑实例' : '新增实例'" width="560px" destroy-on-close>
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="100px">
        <el-form-item label="实例名称" prop="name">
          <el-input v-model="formData.name" placeholder="请输入实例名称" />
        </el-form-item>
        <el-form-item label="URL" prop="url">
          <el-input v-model="formData.url" placeholder="http://prometheus:9090" />
        </el-form-item>
        <el-form-item label="分组" prop="group">
          <el-select v-model="formData.group" placeholder="选择分组" allow-create filterable style="width: 100%">
            <el-option v-for="g in groups" :key="g" :label="g" :value="g" />
          </el-select>
        </el-form-item>
        <el-form-item label="采集间隔" prop="scrapeInterval">
          <el-select v-model="formData.scrapeInterval" style="width: 100%">
            <el-option label="15秒" value="15s" />
            <el-option label="30秒" value="30s" />
            <el-option label="1分钟" value="60s" />
          </el-select>
        </el-form-item>
        <el-form-item label="保留时间" prop="retentionTime">
          <el-select v-model="formData.retentionTime" style="width: 100%">
            <el-option label="3天" value="3d" />
            <el-option label="7天" value="7d" />
            <el-option label="15天" value="15d" />
            <el-option label="30天" value="30d" />
            <el-option label="90天" value="90d" />
          </el-select>
        </el-form-item>
        <el-form-item label="关联机器">
          <el-select v-model="formData.machineId" placeholder="选择已添加的机器（可选）"
                     clearable filterable style="width: 100%">
            <el-option v-for="m in machines" :key="m.id"
                       :label="`${m.name} (${m.ip})`" :value="m.id" />
          </el-select>
          <div class="text-xs text-gray-400 mt-1">
            关联后可 SSH 推送配置文件到该机器
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

    <!-- Config Dialog -->
    <el-dialog
      v-model="configDialogVisible"
      :title="`Prometheus 配置 — ${configInstance?.name || ''}`"
      width="900px"
      top="5vh"
      destroy-on-close
    >
      <div v-loading="configLoading">
        <!-- Top info bar -->
        <el-descriptions :column="3" border size="small" class="mb-4">
          <el-descriptions-item label="关联机器">
            <template v-if="configInstance?.machineId">
              <span>{{ getLinkedMachineName(configInstance.machineId) }}</span>
              <el-button size="small" type="danger" link class="ml-2" @click="handleUnlinkMachine">解绑</el-button>
            </template>
            <template v-else>
              <span class="text-gray-400">未关联</span>
            </template>
          </el-descriptions-item>
          <el-descriptions-item label="热加载状态">
            <el-tag v-if="configInstance?.lifecycleEnabled" type="success" size="small">已启用</el-tag>
            <el-tag v-else type="info" size="small">未启用</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="操作">
            <el-button size="small" type="primary" link @click="handleReloadInstance">手动热加载</el-button>
          </el-descriptions-item>
        </el-descriptions>

        <!-- Detected components alert -->
        <el-alert
          v-if="detectedComponents.length > 0"
          type="info"
          :closable="true"
          class="mb-4"
        >
          <template #title>
            <div class="flex items-center flex-wrap gap-2">
              <span>检测到已安装组件:</span>
              <el-tag v-for="comp in detectedComponents" :key="comp.name" size="small" type="success">
                {{ comp.displayName }} (:{{ comp.port }})
              </el-tag>
              <el-button size="small" type="primary" @click="handleAutoAddScrapeTargets">一键添加为监控目标</el-button>
            </div>
          </template>
        </el-alert>

        <!-- PrometheusConfigEditor -->
        <PrometheusConfigEditor v-model="configData" />
      </div>

      <template #footer>
        <div class="flex items-center justify-between w-full">
          <div class="flex gap-2">
            <el-upload
              :auto-upload="false"
              accept=".yml,.yaml"
              :show-file-list="false"
              :on-change="handleUploadYamlFile"
            >
              <el-button>上传 YAML</el-button>
            </el-upload>
            <el-button @click="handleReadRemoteConfig" :loading="readingRemote">读取远程配置</el-button>
          </div>
          <el-button type="primary" @click="handlePushConfig" :loading="pushing">保存并推送</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Plus, Refresh, Search, Connection, Monitor } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import StatusIndicator from '@/components/prometheus/StatusIndicator/index.vue'
import PrometheusConfigEditor from '@/views/prometheus/distribute/deploy/components/PrometheusConfigEditor.vue'
import type { PrometheusConfig } from '@/types/prometheus/distribute'
import {
  fetchInstances,
  createInstance,
  updateInstance,
  deleteInstance,
  testConnection,
  getInstanceConfig,
  pushInstanceConfig,
  uploadInstanceConfig,
  reloadInstance,
  linkMachine,
  unlinkMachine
} from '@/api/prometheus/datasource'
import { fetchDistributeMachines, detectDistributeMachine } from '@/api/prometheus/distribute'
import type { PrometheusInstance, ConfigPushResult } from '@/types/prometheus'
import type { DistributeMachine, ComponentDetectResult } from '@/types/prometheus/distribute'

const instances = ref<PrometheusInstance[]>([])
const loading = ref(false)
const searchKeyword = ref('')
const filterGroup = ref('')
const filterStatus = ref('')
const dialogVisible = ref(false)
const editingInstance = ref<PrometheusInstance | null>(null)
const machines = ref<DistributeMachine[]>([])

const groups = computed(() => [...new Set(instances.value.map(i => i.group).filter(Boolean))])

const stats = computed(() => [
  { label: '实例总数', value: instances.value.length, color: '#409eff', icon: Monitor },
  { label: '在线', value: instances.value.filter(i => i.status === 'online').length, color: '#52c41a', icon: Connection },
  { label: '离线', value: instances.value.filter(i => i.status === 'offline').length, color: '#f5222d', icon: Connection },
  { label: '分组', value: groups.value.length, color: '#722ed1', icon: Monitor }
])

const filteredInstances = computed(() => {
  return instances.value.filter(i => {
    if (searchKeyword.value && !i.name.includes(searchKeyword.value) && !i.url.includes(searchKeyword.value)) return false
    if (filterGroup.value && i.group !== filterGroup.value) return false
    if (filterStatus.value && i.status !== filterStatus.value) return false
    return true
  })
})

const loadInstances = async () => {
  loading.value = true
  try {
    const res: any = await fetchInstances()
    instances.value = res?.data?.list || []
  } catch (e) {
    // ignore
  } finally {
    loading.value = false
  }
}

const loadMachines = async () => {
  try {
    const res: any = await fetchDistributeMachines()
    machines.value = res?.data?.list || []
  } catch (e) {
    // ignore
  }
}

onMounted(() => {
  loadInstances()
  loadMachines()
})

const formRef = ref()
const formData = ref({
  name: '', url: '', group: '', scrapeInterval: '15s', retentionTime: '30d', machineId: '' as string | undefined
})
const formRules = {
  name: [{ required: true, message: '请输入实例名称', trigger: 'blur' }],
  url: [{ required: true, message: '请输入URL', trigger: 'blur' }, { pattern: /^https?:\/\//, message: 'URL格式不正确', trigger: 'blur' }],
  group: [{ required: true, message: '请选择分组', trigger: 'change' }]
}

const handleAdd = () => {
  editingInstance.value = null
  formData.value = { name: '', url: '', group: '', scrapeInterval: '15s', retentionTime: '30d', machineId: undefined }
  dialogVisible.value = true
}

const handleEdit = (row: PrometheusInstance) => {
  editingInstance.value = row
  formData.value = {
    name: row.name,
    url: row.url,
    group: row.group,
    scrapeInterval: row.scrapeInterval,
    retentionTime: row.retentionTime,
    machineId: row.machineId
  }
  dialogVisible.value = true
}

const handleSubmit = async () => {
  if (!formRef.value) return
  await formRef.value.validate()
  try {
    const submitData: any = { ...formData.value }
    if (editingInstance.value) {
      // Handle machine link/unlink change
      const oldMachineId = editingInstance.value.machineId
      const newMachineId = submitData.machineId
      delete submitData.machineId

      await updateInstance(editingInstance.value.id, submitData)

      if (oldMachineId !== newMachineId) {
        if (newMachineId) {
          await linkMachine(editingInstance.value.id, newMachineId)
        } else if (oldMachineId) {
          await unlinkMachine(editingInstance.value.id)
        }
      }
      ElMessage.success('修改成功')
    } else {
      const machineId = submitData.machineId
      delete submitData.machineId
      const created: any = await createInstance(submitData)
      if (machineId && created?.data?.id) {
        await linkMachine(created.data.id, machineId)
      }
      ElMessage.success('新增成功')
    }
    dialogVisible.value = false
    await loadInstances()
  } catch (e) {
    // ignore
  }
}

const handleDelete = async (id: string) => {
  try {
    await deleteInstance(id)
    ElMessage.success('删除成功')
    await loadInstances()
  } catch (e) {
    // ignore
  }
}

const handleTestConnection = async (row: PrometheusInstance) => {
  ElMessage.info(`正在测试连接: ${row.url}`)
  try {
    const res: any = await testConnection(row.id)
    const result = res?.data
    if (result?.success) {
      ElMessage.success(`连接成功: ${row.name}` + (result.version ? ` (v${result.version})` : '') + ` 延迟: ${result.latency}ms`)
    } else {
      ElMessage.error(`连接失败: ${row.name}` + (result?.message ? ` - ${result.message}` : ''))
    }
    await loadInstances()
  } catch (e) {
    ElMessage.error(`测试连接异常: ${row.name}`)
  }
}

const handleRefresh = () => {
  loadInstances()
}

// ==================== Config Management ====================

const configDialogVisible = ref(false)
const configInstance = ref<PrometheusInstance | null>(null)
const configLoading = ref(false)
const pushing = ref(false)
const readingRemote = ref(false)
const detectedComponents = ref<ComponentDetectResult[]>([])

const defaultConfig = (): PrometheusConfig => ({
  installDir: '~/prometheus',
  dataDir: '',
  global: {
    scrapeInterval: '15s',
    scrapeTimeout: '10s',
    evaluationInterval: '15s',
    externalLabels: {}
  },
  scrapeConfigs: [],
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

const configData = ref<PrometheusConfig>(defaultConfig())

function getLinkedMachineName(machineId: string): string {
  const machine = machines.value.find(m => m.id === machineId)
  return machine ? `${machine.name} (${machine.ip})` : machineId
}

async function handleConfig(row: PrometheusInstance) {
  configInstance.value = row
  configLoading.value = true
  detectedComponents.value = []

  // Load config data BEFORE opening dialog, so PrometheusConfigEditor
  // receives correct props.modelValue at initialization time.
  // (The editor uses reactive({ ...props.modelValue }) once at creation,
  //  so data must be ready before the dialog renders the component.)
  try {
    const configRes: any = await getInstanceConfig(row.id)
    const config = configRes?.data
    if (config && (config.global || config.rawYaml || config.scrapeConfigs)) {
      configData.value = {
        ...defaultConfig(),
        ...config,
        rawYaml: undefined,
        global: { ...defaultConfig().global, ...(config.global || {}) },
        cliFlags: { ...defaultConfig().cliFlags, ...(config.cliFlags || {}) },
        scrapeConfigs: config.scrapeConfigs || []
      }
    } else {
      configData.value = defaultConfig()
    }
  } catch {
    configData.value = defaultConfig()
  }

  // Open dialog after data is ready
  configDialogVisible.value = true

  // Detect components if machine is linked (non-blocking)
  if (row.machineId) {
    try {
      const detectRes: any = await detectDistributeMachine(row.machineId)
      const detectData = detectRes?.data
      if (detectData?.components) {
        detectedComponents.value = detectData.components.filter(
          (c: ComponentDetectResult) => c.installed && c.runningStatus === 'running'
        )
      }
    } catch (e) {
      // ignore
    }
  }

  configLoading.value = false
}

async function handlePushConfig() {
  if (!configInstance.value?.machineId) {
    ElMessage.warning('请先关联一台机器后再推送配置')
    return
  }
  pushing.value = true
  try {
    // Strip rawYaml to ensure structured config is used for YAML generation
    const { rawYaml, ...configToSend } = configData.value
    const rawRes: any = await pushInstanceConfig(configInstance.value.id, configToSend)
    const res = rawRes?.data as ConfigPushResult
    if (res?.success) {
      ElMessage.success('配置已推送成功')
      if (res.reloaded) {
        ElMessage.success('Prometheus 已热加载')
      } else if (res.reloadMessage) {
        ElMessageBox.alert(
          '配置文件已写入服务器，但热加载未执行：' + res.reloadMessage +
          '\n请手动重启 Prometheus 服务使配置生效。',
          '提示', { type: 'warning' }
        )
      }
    } else {
      ElMessage.error('推送失败: ' + (res?.message || ''))
    }
    await loadInstances()
  } catch {
    ElMessage.error('推送配置异常')
  } finally {
    pushing.value = false
  }
}

function handleUploadYamlFile(file: any) {
  const reader = new FileReader()
  reader.onload = async (e) => {
    const yamlContent = e.target?.result as string
    if (!configInstance.value) return

    if (!configInstance.value.machineId) {
      ElMessage.warning('请先关联一台机器后再上传配置')
      return
    }

    try {
      const rawRes: any = await uploadInstanceConfig(configInstance.value.id, yamlContent)
      const res = rawRes?.data as ConfigPushResult
      if (res?.success) {
        ElMessage.success('YAML 配置已上传并推送成功')
        if (res.reloaded) {
          ElMessage.success('Prometheus 已热加载')
        } else if (res.reloadMessage) {
          ElMessageBox.alert(
            '配置文件已写入服务器，但热加载未执行：' + res.reloadMessage,
            '提示', { type: 'warning' }
          )
        }
      } else {
        ElMessage.error('上传失败: ' + (res?.message || ''))
      }
    } catch {
      ElMessage.error('上传配置异常')
    }
  }
  reader.readAsText(file.raw)
}

async function handleReadRemoteConfig() {
  if (!configInstance.value) return
  readingRemote.value = true
  try {
    const configRes: any = await getInstanceConfig(configInstance.value.id)
    const config = configRes?.data
    if (config && (config.global || config.rawYaml || config.scrapeConfigs)) {
      configData.value = {
        ...defaultConfig(),
        ...config,
        rawYaml: undefined, // Clear rawYaml to prevent it overriding structured edits
        global: { ...defaultConfig().global, ...(config.global || {}) },
        cliFlags: { ...defaultConfig().cliFlags, ...(config.cliFlags || {}) },
        scrapeConfigs: config.scrapeConfigs || []
      }
    }
    ElMessage.success('已从远程服务器读取当前配置')
  } catch {
    ElMessage.error('读取远程配置失败')
  } finally {
    readingRemote.value = false
  }
}

async function handleReloadInstance() {
  if (!configInstance.value) return
  try {
    const res: any = await reloadInstance(configInstance.value.id)
    if (res?.data?.success) {
      ElMessage.success('Prometheus 热加载成功')
    } else {
      ElMessage.error(res?.data?.message || '热加载失败')
    }
  } catch {
    ElMessage.error('热加载请求异常')
  }
}

async function handleUnlinkMachine() {
  if (!configInstance.value) return
  try {
    await unlinkMachine(configInstance.value.id)
    ElMessage.success('已解绑机器')
    configInstance.value = { ...configInstance.value, machineId: undefined, lifecycleEnabled: false }
    detectedComponents.value = []
    await loadInstances()
  } catch {
    ElMessage.error('解绑失败')
  }
}

function handleAutoAddScrapeTargets() {
  if (!configInstance.value) return
  const machineIp = machines.value.find(m => m.id === configInstance.value?.machineId)?.ip || 'localhost'

  let added = 0
  for (const comp of detectedComponents.value) {
    if (!comp.port) continue
    const jobExists = configData.value.scrapeConfigs.some(j => j.jobName === comp.name)
    if (!jobExists) {
      configData.value.scrapeConfigs.push({
        jobName: comp.name,
        metricsPath: '/metrics',
        scheme: 'http',
        staticConfigs: [{ targets: [`${machineIp}:${comp.port}`], labels: {} }]
      })
      added++
    }
  }

  if (added > 0) {
    ElMessage.success(`已添加 ${added} 个监控目标`)
  } else {
    ElMessage.info('所有已检测组件的采集任务已存在')
  }
}
</script>
