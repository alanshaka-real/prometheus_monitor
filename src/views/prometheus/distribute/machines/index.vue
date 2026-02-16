<template>
  <div class="page-container p-4">
    <!-- Header Stats -->
    <div class="grid grid-cols-4 gap-4 mb-4">
      <el-card shadow="never" v-for="stat in machineStats" :key="stat.label">
        <div class="text-center">
          <div class="text-2xl font-bold" :class="stat.color">{{ stat.value }}</div>
          <div class="text-sm text-gray-500 mt-1">{{ stat.label }}</div>
        </div>
      </el-card>
    </div>

    <!-- Toolbar -->
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-3">
          <el-input v-model="searchKeyword" placeholder="搜索名称/IP" clearable style="width: 220px" @clear="loadMachines" @keyup.enter="loadMachines">
            <template #prefix><el-icon><Search /></el-icon></template>
          </el-input>
          <el-select v-model="filterStatus" placeholder="状态" clearable style="width: 140px" @change="loadMachines">
            <el-option label="在线" value="online" />
            <el-option label="离线" value="offline" />
            <el-option label="未知" value="unknown" />
          </el-select>
          <el-button @click="loadMachines"><el-icon><Refresh /></el-icon>刷新</el-button>
        </div>
        <div class="flex items-center gap-2">
          <el-button type="primary" @click="showAddDialog">
            <el-icon><Plus /></el-icon>添加机器
          </el-button>
          <el-button @click="handleBatchDetect" :disabled="selectedIds.length === 0" :loading="batchDetecting">
            <el-icon><Monitor /></el-icon>批量检测
          </el-button>
        </div>
      </div>
    </el-card>

    <!-- Machine Table -->
    <el-card shadow="never">
      <el-table :data="machines" stripe border @selection-change="handleSelectionChange" v-loading="loading">
        <el-table-column type="selection" width="50" />
        <el-table-column prop="name" label="名称" min-width="140" />
        <el-table-column prop="ip" label="IP 地址" width="150">
          <template #default="{ row }">
            <span class="font-mono">{{ row.ip }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="sshPort" label="SSH 端口" width="90" align="center" />
        <el-table-column prop="sshUsername" label="用户名" width="110" />
        <el-table-column label="操作系统" min-width="160">
          <template #default="{ row }">
            <template v-if="row.osDistribution">
              <el-tag size="small" type="info">{{ row.osDistribution }}</el-tag>
            </template>
            <template v-else>
              <span class="text-gray-400">未检测</span>
            </template>
          </template>
        </el-table-column>
        <el-table-column label="架构" width="90" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.osArch" size="small">{{ row.osArch }}</el-tag>
            <span v-else class="text-gray-400">-</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)" size="small">
              {{ statusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="240" align="center" fixed="right">
          <template #default="{ row }">
            <el-button size="small" link type="primary" @click="handleDetect(row)" :loading="detectingId === row.id">检测</el-button>
            <el-button size="small" link type="primary" @click="handleTestConnection(row)" :loading="testingId === row.id">测试</el-button>
            <el-button size="small" link type="primary" @click="showEditDialog(row)">编辑</el-button>
            <el-popconfirm title="确认删除该机器？" @confirm="handleDelete(row.id)">
              <template #reference>
                <el-button size="small" link type="danger">删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- Add/Edit Dialog -->
    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑机器' : '添加机器'" width="520px" destroy-on-close>
      <el-form :model="machineForm" label-width="90px">
        <el-form-item label="名称" required>
          <el-input v-model="machineForm.name" placeholder="例如: Web Server 01" />
        </el-form-item>
        <el-form-item label="IP 地址" required>
          <el-input v-model="machineForm.ip" placeholder="例如: 192.168.1.100" />
        </el-form-item>
        <el-form-item label="SSH 端口">
          <el-input-number v-model="machineForm.sshPort" :min="1" :max="65535" />
        </el-form-item>
        <el-form-item label="用户名" required>
          <el-input v-model="machineForm.sshUsername" placeholder="root" />
        </el-form-item>
        <el-form-item label="密码" required>
          <el-input v-model="machineForm.sshPassword" type="password" show-password placeholder="SSH 密码" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSave" :loading="saving">保存</el-button>
      </template>
    </el-dialog>

    <!-- Detect Report Dialog -->
    <el-dialog v-model="detectDialogVisible" title="检测报告" width="700px" destroy-on-close>
      <template v-if="detectResults.length === 0">
        <el-empty description="无检测结果" />
      </template>

      <!-- Single machine: no collapse wrapper -->
      <template v-else-if="detectResults.length === 1">
        <div v-for="result in detectResults" :key="result.machineId || '0'">
          <el-result v-if="!result.success" icon="error" title="检测失败" :sub-title="result.message" />
          <template v-else>
            <el-descriptions :column="2" border size="small" class="mb-4">
              <el-descriptions-item label="主机名">{{ result.hostname || '-' }}</el-descriptions-item>
              <el-descriptions-item label="操作系统">{{ result.osDistribution || '-' }}</el-descriptions-item>
              <el-descriptions-item label="系统类型">{{ result.osType || '-' }}</el-descriptions-item>
              <el-descriptions-item label="架构">
                <el-tag size="small">{{ result.osArch || '-' }}</el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="内核版本">{{ result.kernelVersion || '-' }}</el-descriptions-item>
              <el-descriptions-item label="运行时间">{{ result.uptime || '-' }}</el-descriptions-item>
              <el-descriptions-item label="CPU 核心数">{{ result.cpuCores || '-' }}</el-descriptions-item>
              <el-descriptions-item label="CPU 型号" :span="2">{{ result.cpuModel || '-' }}</el-descriptions-item>
              <el-descriptions-item label="内存总量">{{ result.memoryTotal || '-' }}</el-descriptions-item>
              <el-descriptions-item label="磁盘总量">{{ result.diskTotal || '-' }}</el-descriptions-item>
              <el-descriptions-item label="磁盘已用">{{ result.diskUsed || '-' }}</el-descriptions-item>
              <el-descriptions-item label="磁盘可用">{{ result.diskAvail || '-' }}</el-descriptions-item>
            </el-descriptions>

            <div v-if="result.components && result.components.length > 0">
              <div class="text-sm font-bold mb-2">组件检测</div>
              <el-table :data="result.components" size="small" stripe border>
                <el-table-column prop="displayName" label="组件名称" min-width="140" />
                <el-table-column label="安装状态" width="90" align="center">
                  <template #default="{ row }">
                    <el-tag :type="row.installed ? 'success' : 'info'" size="small">
                      {{ row.installed ? '已安装' : '未安装' }}
                    </el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="运行状态" width="90" align="center">
                  <template #default="{ row }">
                    <el-tag v-if="row.installed" :type="runningStatusType(row.runningStatus)" size="small">
                      {{ runningStatusLabel(row.runningStatus) }}
                    </el-tag>
                    <span v-else class="text-gray-400">-</span>
                  </template>
                </el-table-column>
                <el-table-column label="版本" width="80" align="center">
                  <template #default="{ row }">{{ row.version || '-' }}</template>
                </el-table-column>
                <el-table-column label="路径" min-width="140">
                  <template #default="{ row }">
                    <span v-if="row.installPath" class="font-mono text-xs">{{ row.installPath }}</span>
                    <span v-else class="text-gray-400">-</span>
                  </template>
                </el-table-column>
                <el-table-column label="端口" width="70" align="center">
                  <template #default="{ row }">{{ row.port || '-' }}</template>
                </el-table-column>
              </el-table>
            </div>
          </template>
        </div>
      </template>

      <!-- Multiple machines: use collapse -->
      <template v-else>
        <el-collapse v-model="activeCollapseItems">
          <el-collapse-item
            v-for="(result, index) in detectResults"
            :key="result.machineId || index"
            :name="result.machineId || String(index)"
          >
            <template #title>
              <div class="flex items-center gap-2">
                <el-icon v-if="result.success" color="#67c23a"><SuccessFilled /></el-icon>
                <el-icon v-else color="#f56c6c"><CircleCloseFilled /></el-icon>
                <span>{{ result.machineName || '未知机器' }} ({{ result.machineIp || '-' }})</span>
              </div>
            </template>

            <el-result v-if="!result.success" icon="error" title="检测失败" :sub-title="result.message" />
            <template v-else>
              <el-descriptions :column="2" border size="small" class="mb-4">
                <el-descriptions-item label="主机名">{{ result.hostname || '-' }}</el-descriptions-item>
                <el-descriptions-item label="操作系统">{{ result.osDistribution || '-' }}</el-descriptions-item>
                <el-descriptions-item label="系统类型">{{ result.osType || '-' }}</el-descriptions-item>
                <el-descriptions-item label="架构">
                  <el-tag size="small">{{ result.osArch || '-' }}</el-tag>
                </el-descriptions-item>
                <el-descriptions-item label="内核版本">{{ result.kernelVersion || '-' }}</el-descriptions-item>
                <el-descriptions-item label="运行时间">{{ result.uptime || '-' }}</el-descriptions-item>
                <el-descriptions-item label="CPU 核心数">{{ result.cpuCores || '-' }}</el-descriptions-item>
                <el-descriptions-item label="CPU 型号" :span="2">{{ result.cpuModel || '-' }}</el-descriptions-item>
                <el-descriptions-item label="内存总量">{{ result.memoryTotal || '-' }}</el-descriptions-item>
                <el-descriptions-item label="磁盘总量">{{ result.diskTotal || '-' }}</el-descriptions-item>
                <el-descriptions-item label="磁盘已用">{{ result.diskUsed || '-' }}</el-descriptions-item>
                <el-descriptions-item label="磁盘可用">{{ result.diskAvail || '-' }}</el-descriptions-item>
              </el-descriptions>

              <div v-if="result.components && result.components.length > 0">
                <div class="text-sm font-bold mb-2">组件检测</div>
                <el-table :data="result.components" size="small" stripe border>
                  <el-table-column prop="displayName" label="组件名称" min-width="140" />
                  <el-table-column label="安装状态" width="90" align="center">
                    <template #default="{ row }">
                      <el-tag :type="row.installed ? 'success' : 'info'" size="small">
                        {{ row.installed ? '已安装' : '未安装' }}
                      </el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column label="运行状态" width="90" align="center">
                    <template #default="{ row }">
                      <el-tag v-if="row.installed" :type="runningStatusType(row.runningStatus)" size="small">
                        {{ runningStatusLabel(row.runningStatus) }}
                      </el-tag>
                      <span v-else class="text-gray-400">-</span>
                    </template>
                  </el-table-column>
                  <el-table-column label="版本" width="80" align="center">
                    <template #default="{ row }">{{ row.version || '-' }}</template>
                  </el-table-column>
                  <el-table-column label="路径" min-width="140">
                    <template #default="{ row }">
                      <span v-if="row.installPath" class="font-mono text-xs">{{ row.installPath }}</span>
                      <span v-else class="text-gray-400">-</span>
                    </template>
                  </el-table-column>
                  <el-table-column label="端口" width="70" align="center">
                    <template #default="{ row }">{{ row.port || '-' }}</template>
                  </el-table-column>
                </el-table>
              </div>
            </template>
          </el-collapse-item>
        </el-collapse>
      </template>

      <template #footer>
        <el-button @click="detectDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Search, Refresh, Plus, Monitor, SuccessFilled, CircleCloseFilled } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import {
  fetchDistributeMachines,
  createDistributeMachine,
  updateDistributeMachine,
  deleteDistributeMachine,
  detectDistributeMachine,
  testMachineConnection,
  batchDetectMachines
} from '@/api/prometheus/distribute'
import type { DistributeMachine, MachineDetectResult } from '@/types/prometheus/distribute'

const loading = ref(false)
const saving = ref(false)
const machines = ref<DistributeMachine[]>([])
const searchKeyword = ref('')
const filterStatus = ref('')
const selectedIds = ref<string[]>([])
const dialogVisible = ref(false)
const isEdit = ref(false)
const editId = ref('')
const detectingId = ref('')
const testingId = ref('')
const detectDialogVisible = ref(false)
const detectResults = ref<MachineDetectResult[]>([])
const batchDetecting = ref(false)
const activeCollapseItems = ref<string[]>([])

const machineForm = ref({
  name: '',
  ip: '',
  sshPort: 22,
  sshUsername: 'root',
  sshPassword: ''
})

const machineStats = computed(() => [
  { label: '总数', value: machines.value.length, color: 'text-blue-600' },
  { label: '在线', value: machines.value.filter(m => m.status === 'online').length, color: 'text-green-600' },
  { label: '离线', value: machines.value.filter(m => m.status === 'offline').length, color: 'text-red-600' },
  { label: '未知', value: machines.value.filter(m => m.status === 'unknown').length, color: 'text-gray-500' }
])

function statusType(status: string) {
  return { online: 'success', offline: 'danger', unknown: 'info' }[status] || 'info'
}

function statusLabel(status: string) {
  return { online: '在线', offline: '离线', unknown: '未知' }[status] || status
}

function runningStatusType(status: string) {
  return { running: 'success', stopped: 'danger', unknown: 'info' }[status] || 'info'
}

function runningStatusLabel(status: string) {
  return { running: '运行中', stopped: '已停止', unknown: '未知' }[status] || status
}

async function loadMachines() {
  loading.value = true
  try {
    const res = await fetchDistributeMachines({
      status: filterStatus.value || undefined,
      keyword: searchKeyword.value || undefined
    })
    machines.value = res?.data?.list || []
  } finally {
    loading.value = false
  }
}

function showAddDialog() {
  isEdit.value = false
  editId.value = ''
  machineForm.value = { name: '', ip: '', sshPort: 22, sshUsername: 'root', sshPassword: '' }
  dialogVisible.value = true
}

function showEditDialog(row: DistributeMachine) {
  isEdit.value = true
  editId.value = row.id
  machineForm.value = {
    name: row.name,
    ip: row.ip,
    sshPort: row.sshPort,
    sshUsername: row.sshUsername,
    sshPassword: ''
  }
  dialogVisible.value = true
}

async function handleSave() {
  saving.value = true
  try {
    if (isEdit.value) {
      await updateDistributeMachine(editId.value, machineForm.value)
      ElMessage.success('更新成功')
    } else {
      await createDistributeMachine(machineForm.value)
      ElMessage.success('添加成功')
    }
    dialogVisible.value = false
    loadMachines()
  } finally {
    saving.value = false
  }
}

async function handleDelete(id: string) {
  await deleteDistributeMachine(id)
  ElMessage.success('删除成功')
  loadMachines()
}

async function handleDetect(row: DistributeMachine) {
  detectingId.value = row.id
  try {
    const res: any = await detectDistributeMachine(row.id)
    detectResults.value = [res?.data]
    activeCollapseItems.value = []
    detectDialogVisible.value = true
    if (res?.data?.success) {
      loadMachines()
    }
  } catch {
    ElMessage.error('检测请求失败')
  } finally {
    detectingId.value = ''
  }
}

async function handleTestConnection(row: DistributeMachine) {
  testingId.value = row.id
  try {
    const res: any = await testMachineConnection(row.id)
    if (res?.data?.success) {
      ElMessage.success('SSH 连接成功')
      loadMachines()
    } else {
      ElMessage.error(res?.data?.message || 'SSH 连接失败')
    }
  } catch {
    ElMessage.error('SSH 连接测试失败')
  } finally {
    testingId.value = ''
  }
}

function handleSelectionChange(selection: DistributeMachine[]) {
  selectedIds.value = selection.map(m => m.id)
}

async function handleBatchDetect() {
  batchDetecting.value = true
  try {
    const res = await batchDetectMachines(selectedIds.value)
    detectResults.value = res?.data?.list || []
    activeCollapseItems.value = detectResults.value.map((r: MachineDetectResult) => r.machineId || '')
    detectDialogVisible.value = true
    loadMachines()
  } catch {
    ElMessage.error('批量检测失败')
  } finally {
    batchDetecting.value = false
  }
}

onMounted(() => {
  loadMachines()
})
</script>
