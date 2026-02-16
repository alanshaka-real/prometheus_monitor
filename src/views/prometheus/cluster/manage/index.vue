<template>
  <div class="page-container p-4">
    <!-- Header -->
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center justify-between">
        <span class="font-medium text-lg">集群管理</span>
        <el-button type="primary" @click="handleCreate">
          <el-icon class="mr-1"><Plus /></el-icon>新建集群
        </el-button>
      </div>
    </el-card>

    <!-- Cluster Table -->
    <el-card shadow="never">
      <el-table v-loading="loading" :data="clusters" stripe border>
        <el-table-column prop="name" label="集群名称" min-width="150" />
        <el-table-column prop="region" label="区域" width="130" />
        <el-table-column label="关联实例" width="200">
          <template #default="{ row }">
            <span v-if="row.instanceId">{{ getInstanceName(row.instanceId) }}</span>
            <span v-else class="text-gray-400">未关联</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag
              :type="row.status === 'healthy' ? 'success' : row.status === 'warning' ? 'warning' : row.status === 'critical' ? 'danger' : 'info'"
              size="small"
            >
              {{ statusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="描述" min-width="180">
          <template #default="{ row }">
            <span class="text-gray-500 text-sm">{{ row.description || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="320" align="center">
          <template #default="{ row }">
            <el-button size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button size="small" type="success" @click="handleDiscover(row)">发现节点</el-button>
            <el-button size="small" type="warning" @click="handleSync(row)">同步节点</el-button>
            <el-button size="small" type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- Create/Edit Dialog -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑集群' : '新建集群'"
      width="500px"
      @close="resetForm"
    >
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="100px">
        <el-form-item label="集群名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入集群名称" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="2" placeholder="集群描述" />
        </el-form-item>
        <el-form-item label="区域">
          <el-input v-model="form.region" placeholder="如：华北-北京" />
        </el-form-item>
        <el-form-item label="Prometheus 实例" prop="instanceId">
          <el-select v-model="form.instanceId" placeholder="选择 Prometheus 实例" clearable style="width: 100%">
            <el-option
              v-for="inst in instances"
              :key="inst.id"
              :label="`${inst.name} (${inst.url})`"
              :value="inst.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

    <!-- Node Discovery Drawer -->
    <el-drawer
      v-model="discoverDrawerVisible"
      :title="`节点发现 - ${discoverCluster?.name || ''}`"
      size="600px"
    >
      <div v-loading="discovering">
        <div class="mb-4 flex items-center justify-between">
          <span class="text-sm text-gray-500">
            发现 {{ discoveredNodes.length }} 个节点，其中 {{ newNodeCount }} 个未注册
          </span>
          <el-button
            v-if="newNodeCount > 0"
            type="primary"
            size="small"
            :loading="syncing"
            @click="handleSyncFromDrawer"
          >
            一键注册新节点
          </el-button>
        </div>

        <el-table :data="discoveredNodes" stripe border size="small">
          <el-table-column prop="ip" label="IP" width="130" />
          <el-table-column prop="hostname" label="实例" min-width="150" />
          <el-table-column prop="job" label="Job" width="100" />
          <el-table-column label="Prometheus 状态" width="120" align="center">
            <template #default="{ row }">
              <el-tag :type="row.status === 'up' ? 'success' : 'danger'" size="small">
                {{ row.status }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="注册状态" width="100" align="center">
            <template #default="{ row }">
              <el-tag :type="row.alreadyRegistered ? 'info' : 'warning'" size="small">
                {{ row.alreadyRegistered ? '已注册' : '未注册' }}
              </el-tag>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import {
  fetchClusters,
  createCluster,
  updateCluster,
  deleteCluster,
  discoverNodes,
  syncNodes
} from '@/api/prometheus/cluster'
import { fetchInstances } from '@/api/prometheus/datasource'
import type { Cluster, ClusterForm, DiscoveredNode } from '@/types/prometheus/cluster'

const loading = ref(false)
const clusters = ref<Cluster[]>([])
const instances = ref<any[]>([])
const dialogVisible = ref(false)
const isEdit = ref(false)
const editingId = ref('')
const submitting = ref(false)
const formRef = ref<FormInstance>()

const form = ref<ClusterForm>({
  name: '',
  description: '',
  region: '',
  instanceId: ''
})

const formRules: FormRules = {
  name: [{ required: true, message: '请输入集群名称', trigger: 'blur' }]
}

// Discovery state
const discoverDrawerVisible = ref(false)
const discoverCluster = ref<Cluster | null>(null)
const discoveredNodes = ref<DiscoveredNode[]>([])
const discovering = ref(false)
const syncing = ref(false)

const newNodeCount = computed(() =>
  discoveredNodes.value.filter(n => !n.alreadyRegistered).length
)

const loadData = async () => {
  loading.value = true
  try {
    const [clustersRes, instancesRes] = await Promise.all([
      fetchClusters(),
      fetchInstances()
    ])
    clusters.value = (clustersRes as any)?.data?.list || []
    instances.value = (instancesRes as any)?.data?.list || []
  } catch (e) {
    // ignore
  } finally {
    loading.value = false
  }
}

onMounted(() => { loadData() })

const getInstanceName = (instanceId: string) => {
  const inst = instances.value.find((i: any) => i.id === instanceId)
  return inst ? inst.name : instanceId
}

const statusLabel = (status: string) => {
  const map: Record<string, string> = {
    healthy: '健康',
    warning: '告警',
    critical: '严重',
    offline: '离线'
  }
  return map[status] || status
}

const handleCreate = () => {
  isEdit.value = false
  editingId.value = ''
  form.value = { name: '', description: '', region: '', instanceId: '' }
  dialogVisible.value = true
}

const handleEdit = (row: Cluster) => {
  isEdit.value = true
  editingId.value = row.id
  form.value = {
    name: row.name,
    description: row.description || '',
    region: row.region || '',
    instanceId: row.instanceId || ''
  }
  dialogVisible.value = true
}

const resetForm = () => {
  formRef.value?.resetFields()
}

const handleSubmit = async () => {
  await formRef.value?.validate()
  submitting.value = true
  try {
    if (isEdit.value) {
      await updateCluster(editingId.value, form.value)
      ElMessage.success('集群已更新')
    } else {
      await createCluster(form.value)
      ElMessage.success('集群已创建')
    }
    dialogVisible.value = false
    await loadData()
  } catch (e) {
    ElMessage.error('操作失败')
  } finally {
    submitting.value = false
  }
}

const handleDelete = async (row: Cluster) => {
  try {
    await ElMessageBox.confirm(`确定要删除集群「${row.name}」吗？删除后将同时移除所有关联节点。`, '确认删除', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消'
    })
    await deleteCluster(row.id)
    ElMessage.success('集群已删除')
    await loadData()
  } catch (e) {
    // cancelled or error
  }
}

const handleDiscover = async (row: Cluster) => {
  discoverCluster.value = row
  discoverDrawerVisible.value = true
  discovering.value = true
  try {
    const res = await discoverNodes(row.id)
    discoveredNodes.value = (res as any)?.data?.list || []
  } catch (e) {
    ElMessage.error('节点发现失败，请检查 Prometheus 连接')
    discoveredNodes.value = []
  } finally {
    discovering.value = false
  }
}

const handleSync = async (row: Cluster) => {
  try {
    await ElMessageBox.confirm(`将从 Prometheus 自动发现并注册「${row.name}」的新节点，是否继续？`, '同步节点', {
      type: 'info',
      confirmButtonText: '同步',
      cancelButtonText: '取消'
    })
    const res = await syncNodes(row.id)
    const data = (res as any)?.data
    ElMessage.success(`同步完成：发现 ${data?.discovered || 0} 个节点，新增 ${data?.added || 0} 个`)
    await loadData()
  } catch (e) {
    // cancelled or error
  }
}

const handleSyncFromDrawer = async () => {
  if (!discoverCluster.value) return
  syncing.value = true
  try {
    const res = await syncNodes(discoverCluster.value.id)
    const data = (res as any)?.data
    ElMessage.success(`同步完成：新增 ${data?.added || 0} 个节点`)
    // Refresh discovery
    const discoverRes = await discoverNodes(discoverCluster.value.id)
    discoveredNodes.value = (discoverRes as any)?.data?.list || []
    await loadData()
  } catch (e) {
    ElMessage.error('同步失败')
  } finally {
    syncing.value = false
  }
}
</script>
