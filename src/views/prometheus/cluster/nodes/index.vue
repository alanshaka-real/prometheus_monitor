<template>
  <div class="page-container p-4">
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center justify-between flex-wrap gap-2">
        <div class="flex items-center gap-2">
          <el-select v-model="selectedCluster" placeholder="选择集群" clearable style="width: 200px" @change="handleClusterChange">
            <el-option v-for="c in clusters" :key="c.id" :label="c.name" :value="c.id" />
          </el-select>
          <el-input v-model="searchKeyword" placeholder="搜索节点" clearable style="width: 250px" prefix-icon="Search" />
          <el-select v-model="filterRole" placeholder="角色" clearable style="width: 120px">
            <el-option label="Master" value="master" />
            <el-option label="Worker" value="worker" />
            <el-option label="Edge" value="edge" />
          </el-select>
          <el-select v-model="filterStatus" placeholder="状态" clearable style="width: 120px">
            <el-option label="在线" value="online" />
            <el-option label="离线" value="offline" />
          </el-select>
          <el-select v-model="sortBy" placeholder="排序" style="width: 140px">
            <el-option label="CPU使用率" value="cpu" />
            <el-option label="内存使用率" value="memory" />
            <el-option label="磁盘使用率" value="disk" />
            <el-option label="主机名" value="hostname" />
          </el-select>
        </div>
        <div class="flex gap-2">
          <el-radio-group v-model="viewMode" size="small">
            <el-radio-button value="card">卡片</el-radio-button>
            <el-radio-button value="table">表格</el-radio-button>
          </el-radio-group>
        </div>
      </div>
    </el-card>

    <!-- Card View -->
    <div v-if="viewMode === 'card'" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      <el-card v-for="node in filteredNodes" :key="node.id" shadow="hover" :class="{ 'border-red-300': node.status === 'offline' }">
        <div class="flex items-center justify-between mb-3">
          <div>
            <div class="font-medium">{{ node.hostname }}</div>
            <div class="text-xs text-gray-400">{{ node.ip }}</div>
          </div>
          <div class="flex items-center gap-2">
            <el-tag size="small" :type="node.role === 'master' ? 'warning' : node.role === 'edge' ? 'info' : ''">{{ node.role }}</el-tag>
            <StatusIndicator :status="node.status" :show-label="false" />
          </div>
        </div>

        <div class="space-y-3">
          <div>
            <div class="flex justify-between text-xs text-gray-500 mb-1">
              <span>CPU</span><span>{{ node.cpu.percent }}%</span>
            </div>
            <el-progress :percentage="node.cpu.percent" :stroke-width="8" :color="getProgressColor(node.cpu.percent)" :show-text="false" />
          </div>
          <div>
            <div class="flex justify-between text-xs text-gray-500 mb-1">
              <span>内存</span><span>{{ node.memory.percent }}%</span>
            </div>
            <el-progress :percentage="node.memory.percent" :stroke-width="8" :color="getProgressColor(node.memory.percent)" :show-text="false" />
          </div>
          <div>
            <div class="flex justify-between text-xs text-gray-500 mb-1">
              <span>磁盘</span><span>{{ node.disk.percent }}%</span>
            </div>
            <el-progress :percentage="node.disk.percent" :stroke-width="8" :color="getProgressColor(node.disk.percent)" :show-text="false" />
          </div>
        </div>

        <div class="flex justify-between mt-3 text-xs text-gray-400">
          <span>{{ node.os }}</span>
          <span>运行 {{ node.uptime }}</span>
        </div>
      </el-card>
    </div>

    <!-- Table View -->
    <el-card v-else shadow="never">
      <el-table v-loading="loading" :data="filteredNodes" stripe border>
        <el-table-column prop="hostname" label="主机名" min-width="150" />
        <el-table-column prop="ip" label="IP" width="140" />
        <el-table-column prop="role" label="角色" width="90" align="center">
          <template #default="{ row }">
            <el-tag size="small" :type="row.role === 'master' ? 'warning' : ''">{{ row.role }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="90" align="center">
          <template #default="{ row }"><StatusIndicator :status="row.status" /></template>
        </el-table-column>
        <el-table-column label="CPU" width="120">
          <template #default="{ row }">
            <el-progress :percentage="row.cpu.percent" :stroke-width="6" :color="getProgressColor(row.cpu.percent)" />
          </template>
        </el-table-column>
        <el-table-column label="内存" width="120">
          <template #default="{ row }">
            <el-progress :percentage="row.memory.percent" :stroke-width="6" :color="getProgressColor(row.memory.percent)" />
          </template>
        </el-table-column>
        <el-table-column label="磁盘" width="120">
          <template #default="{ row }">
            <el-progress :percentage="row.disk.percent" :stroke-width="6" :color="getProgressColor(row.disk.percent)" />
          </template>
        </el-table-column>
        <el-table-column prop="os" label="操作系统" width="130" />
        <el-table-column prop="uptime" label="运行时间" width="100" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import StatusIndicator from '@/components/prometheus/StatusIndicator/index.vue'
import { fetchClusters, fetchClusterNodes } from '@/api/prometheus/cluster'
import type { ClusterNode } from '@/types/prometheus'

const clusters = ref<any[]>([])
const selectedCluster = ref('')
const nodes = ref<ClusterNode[]>([])
const loading = ref(false)
const searchKeyword = ref('')
const filterRole = ref('')
const filterStatus = ref('')
const sortBy = ref('cpu')
const viewMode = ref<'card' | 'table'>('card')

const loadClusters = async () => {
  try {
    const res = await fetchClusters()
    clusters.value = (res as any)?.data?.list || []
    // Auto-select first cluster
    if (clusters.value.length > 0 && !selectedCluster.value) {
      selectedCluster.value = clusters.value[0].id
      await loadNodes()
    }
  } catch (e) {
    // ignore
  }
}

const loadNodes = async () => {
  if (!selectedCluster.value) {
    // If no cluster selected, load all
    loading.value = true
    try {
      const allNodes: ClusterNode[] = []
      for (const cluster of clusters.value) {
        try {
          const nodesRes = await fetchClusterNodes(cluster.id)
          const nodeList = (nodesRes as any)?.data?.list || []
          if (nodeList.length) allNodes.push(...nodeList)
        } catch (e) { /* skip failed cluster */ }
      }
      nodes.value = allNodes
    } finally {
      loading.value = false
    }
    return
  }

  loading.value = true
  try {
    const nodesRes = await fetchClusterNodes(selectedCluster.value)
    nodes.value = (nodesRes as any)?.data?.list || []
  } catch (e) {
    nodes.value = []
  } finally {
    loading.value = false
  }
}

const handleClusterChange = () => {
  loadNodes()
}

onMounted(async () => {
  await loadClusters()
})

const filteredNodes = computed(() => {
  let result = nodes.value.filter(n => {
    if (searchKeyword.value && !n.hostname.includes(searchKeyword.value) && !n.ip.includes(searchKeyword.value)) return false
    if (filterRole.value && n.role !== filterRole.value) return false
    if (filterStatus.value && n.status !== filterStatus.value) return false
    return true
  })
  result.sort((a, b) => {
    if (sortBy.value === 'cpu') return b.cpu.percent - a.cpu.percent
    if (sortBy.value === 'memory') return b.memory.percent - a.memory.percent
    if (sortBy.value === 'disk') return b.disk.percent - a.disk.percent
    return a.hostname.localeCompare(b.hostname)
  })
  return result
})

const getProgressColor = (percent: number) => {
  if (percent >= 90) return '#f5222d'
  if (percent >= 70) return '#faad14'
  return '#52c41a'
}
</script>
