<template>
  <div class="page-container p-4">
    <!-- Header with cluster filter, auto-refresh, and manual refresh -->
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center justify-between flex-wrap gap-2">
        <div class="flex items-center gap-2">
          <span class="font-medium">集群拓扑</span>
          <el-select v-model="selectedCluster" placeholder="选择集群" clearable style="width: 200px" @change="handleClusterChange">
            <el-option v-for="c in clusters" :key="c.id" :label="c.name" :value="c.id" />
          </el-select>
        </div>
        <div class="flex items-center gap-3">
          <!-- Auto-refresh controls -->
          <div class="flex items-center gap-2">
            <span class="text-sm text-gray-500">自动刷新</span>
            <el-switch v-model="autoRefreshEnabled" @change="handleAutoRefreshToggle" />
            <el-select
              v-model="autoRefreshInterval"
              :disabled="!autoRefreshEnabled"
              style="width: 100px"
              size="small"
              @change="handleAutoRefreshIntervalChange"
            >
              <el-option label="10秒" :value="10" />
              <el-option label="30秒" :value="30" />
              <el-option label="60秒" :value="60" />
            </el-select>
            <span v-if="autoRefreshEnabled" class="text-xs text-gray-400">
              {{ countdownSeconds }}s 后刷新
            </span>
          </div>
          <el-button @click="handleRefresh">
            <el-icon class="mr-1"><Refresh /></el-icon>刷新
          </el-button>
        </div>
      </div>
    </el-card>

    <!-- Legend / Stats Bar -->
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center gap-6 flex-wrap">
        <div class="flex items-center gap-2">
          <span class="text-sm text-gray-500">节点统计</span>
          <el-tag type="info" size="small" round>共 {{ nodeStats.total }} 个</el-tag>
        </div>
        <div class="flex items-center gap-1">
          <span class="inline-block w-3 h-3 rounded-full bg-green-500" />
          <span class="text-sm">在线</span>
          <el-tag type="success" size="small" round>{{ nodeStats.online }}</el-tag>
        </div>
        <div class="flex items-center gap-1">
          <span class="inline-block w-3 h-3 rounded-full bg-red-500" />
          <span class="text-sm">离线</span>
          <el-tag type="danger" size="small" round>{{ nodeStats.offline }}</el-tag>
        </div>
        <div class="flex items-center gap-1">
          <span class="inline-block w-3 h-3 rounded-full bg-yellow-500" />
          <span class="text-sm">告警</span>
          <el-tag type="warning" size="small" round>{{ nodeStats.warning }}</el-tag>
        </div>
        <el-divider direction="vertical" />
        <div class="flex items-center gap-3 text-xs text-gray-400">
          <span class="flex items-center gap-1">
            <span class="inline-block w-3 h-3 rounded border border-blue-400 bg-blue-50" />
            Prometheus/AlertManager
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-3 h-3 rounded border border-green-400 bg-green-50" />
            集群
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-3 h-3 rounded border border-gray-400 bg-gray-50" />
            节点
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-3 h-3 rounded border border-purple-400 bg-purple-50" />
            服务
          </span>
        </div>
      </div>
    </el-card>

    <!-- Topology Canvas -->
    <el-card shadow="never">
      <ClusterTopology :data="filteredTopology" :height="550" @node-click="handleNodeClick" />
    </el-card>

    <!-- Node Detail Drawer -->
    <el-drawer v-model="drawerVisible" :title="selectedNode?.name || '节点详情'" size="450px">
      <template v-if="selectedNode">
        <el-descriptions :column="1" border>
          <el-descriptions-item label="名称">{{ selectedNode.name }}</el-descriptions-item>
          <el-descriptions-item label="类型">
            <el-tag size="small" :type="nodeTypeTagType(selectedNode.type)">{{ nodeTypeLabel(selectedNode.type) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="状态">
            <StatusIndicator :status="selectedNode.status" />
          </el-descriptions-item>
        </el-descriptions>

        <!-- Extended node info from mockNodes if available -->
        <template v-if="matchedNodeDetail">
          <el-divider content-position="left">
            <span class="text-sm font-medium">资源使用</span>
          </el-divider>

          <el-descriptions :column="1" border size="small">
            <el-descriptions-item label="主机名">{{ matchedNodeDetail.hostname }}</el-descriptions-item>
            <el-descriptions-item label="IP地址">{{ matchedNodeDetail.ip }}</el-descriptions-item>
            <el-descriptions-item label="角色">
              <el-tag size="small">{{ matchedNodeDetail.role }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="操作系统">{{ matchedNodeDetail.os }}</el-descriptions-item>
            <el-descriptions-item label="内核">{{ matchedNodeDetail.kernel }}</el-descriptions-item>
            <el-descriptions-item label="运行时间">{{ matchedNodeDetail.uptime }}</el-descriptions-item>
          </el-descriptions>

          <!-- CPU -->
          <div class="mt-4">
            <div class="flex justify-between text-sm mb-1">
              <span>CPU</span>
              <span>{{ matchedNodeDetail.cpu.used }} / {{ matchedNodeDetail.cpu.total }} {{ matchedNodeDetail.cpu.unit }} ({{ matchedNodeDetail.cpu.percent }}%)</span>
            </div>
            <el-progress
              :percentage="matchedNodeDetail.cpu.percent"
              :color="progressColor(matchedNodeDetail.cpu.percent)"
              :stroke-width="12"
            />
          </div>

          <!-- Memory -->
          <div class="mt-3">
            <div class="flex justify-between text-sm mb-1">
              <span>内存</span>
              <span>{{ formatMemory(matchedNodeDetail.memory.used) }} / {{ formatMemory(matchedNodeDetail.memory.total) }} ({{ matchedNodeDetail.memory.percent }}%)</span>
            </div>
            <el-progress
              :percentage="matchedNodeDetail.memory.percent"
              :color="progressColor(matchedNodeDetail.memory.percent)"
              :stroke-width="12"
            />
          </div>

          <!-- Disk -->
          <div class="mt-3">
            <div class="flex justify-between text-sm mb-1">
              <span>磁盘</span>
              <span>{{ matchedNodeDetail.disk.used }} / {{ matchedNodeDetail.disk.total }} {{ matchedNodeDetail.disk.unit }} ({{ matchedNodeDetail.disk.percent }}%)</span>
            </div>
            <el-progress
              :percentage="matchedNodeDetail.disk.percent"
              :color="progressColor(matchedNodeDetail.disk.percent)"
              :stroke-width="12"
            />
          </div>

          <!-- Network -->
          <el-divider content-position="left">
            <span class="text-sm font-medium">网络</span>
          </el-divider>
          <el-descriptions :column="2" border size="small">
            <el-descriptions-item label="入站速率">{{ formatBytes(matchedNodeDetail.network.rxRate) }}/s</el-descriptions-item>
            <el-descriptions-item label="出站速率">{{ formatBytes(matchedNodeDetail.network.txRate) }}/s</el-descriptions-item>
            <el-descriptions-item label="入站总量">{{ formatBytes(matchedNodeDetail.network.rxBytes) }}</el-descriptions-item>
            <el-descriptions-item label="出站总量">{{ formatBytes(matchedNodeDetail.network.txBytes) }}</el-descriptions-item>
          </el-descriptions>
        </template>
      </template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { Refresh } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import ClusterTopology from '@/components/prometheus/ClusterTopology/index.vue'
import StatusIndicator from '@/components/prometheus/StatusIndicator/index.vue'
import { fetchClusters, fetchTopology, fetchClusterNodes } from '@/api/prometheus/cluster'
import type { TopologyData, TopologyNode, TopologyEdge, ClusterNode } from '@/types/prometheus'

// --- State ---
const clusters = ref<any[]>([])
const selectedCluster = ref('')
const topology = ref<TopologyData>({ nodes: [], edges: [] })
const drawerVisible = ref(false)
const selectedNode = ref<TopologyNode | null>(null)
const nodes = ref<ClusterNode[]>([])
const loading = ref(false)

const loadData = async () => {
  loading.value = true
  try {
    const [clustersRes, topologyRes] = await Promise.all([
      fetchClusters(),
      fetchTopology()
    ])
    clusters.value = (clustersRes as any)?.data?.list || []
    const topoData = topologyRes.data
    if (topoData) {
      topology.value = topoData
    }
    // Load nodes from all clusters
    const allNodes: ClusterNode[] = []
    for (const cluster of clusters.value) {
      try {
        const nodesRes = await fetchClusterNodes(cluster.id)
        const nodeList = (nodesRes as any)?.data?.list || []
        if (nodeList.length) allNodes.push(...nodeList)
      } catch (e) { /* skip failed cluster */ }
    }
    nodes.value = allNodes
  } catch (e) {
    // ignore
  } finally {
    loading.value = false
  }
}

onMounted(() => { loadData() })

// Auto-refresh state
const autoRefreshEnabled = ref(false)
const autoRefreshInterval = ref(30)
const countdownSeconds = ref(30)
let refreshTimer: ReturnType<typeof setInterval> | null = null
let countdownTimer: ReturnType<typeof setInterval> | null = null

// --- Deep copy utility ---
function deepCopyTopology(data: TopologyData): TopologyData {
  return {
    nodes: data.nodes.map(n => ({ ...n })),
    edges: data.edges.map(e => ({ ...e }))
  }
}

// --- Cluster-based topology filtering ---
// Dynamic matching: backend generates cluster node IDs as "cluster-{dbId}"
const filteredTopology = computed<TopologyData>(() => {
  if (!selectedCluster.value) {
    return topology.value
  }

  const topoData = topology.value
  const clusterTopoId = `cluster-${selectedCluster.value}`

  // Verify the cluster node exists in topology
  const clusterExists = topoData.nodes.some(n => n.id === clusterTopoId)
  if (!clusterExists) {
    return topoData
  }

  // BFS to find all downstream nodes from the cluster node
  const relevantNodeIds = new Set<string>()
  relevantNodeIds.add(clusterTopoId)

  // Also include upstream Prometheus/AlertManager nodes that connect to this cluster
  topoData.edges.forEach(e => {
    if (e.target === clusterTopoId) {
      relevantNodeIds.add(e.source)
    }
  })

  // BFS from clusterTopoId to find all downstream nodes
  const queue = [clusterTopoId]
  while (queue.length > 0) {
    const current = queue.shift()!
    topoData.edges.forEach(e => {
      if (e.source === current && !relevantNodeIds.has(e.target)) {
        relevantNodeIds.add(e.target)
        queue.push(e.target)
      }
    })
  }

  const filteredNodes = topoData.nodes.filter(n => relevantNodeIds.has(n.id))
  const filteredEdges = topoData.edges.filter(e =>
    relevantNodeIds.has(e.source) && relevantNodeIds.has(e.target)
  )

  return { nodes: filteredNodes, edges: filteredEdges }
})

// --- Node stats from filtered topology ---
const nodeStats = computed(() => {
  const topoNodes = filteredTopology.value.nodes.filter(n => n.type === 'node')
  return {
    total: topoNodes.length,
    online: topoNodes.filter(n => n.status === 'online').length,
    offline: topoNodes.filter(n => n.status === 'offline').length,
    warning: topoNodes.filter(n => n.status === 'warning' || n.status === 'maintenance').length
  }
})

// --- Match topology node to detailed mockNodes data ---
const matchedNodeDetail = computed<ClusterNode | null>(() => {
  if (!selectedNode.value || selectedNode.value.type !== 'node') return null
  return nodes.value.find(n => n.hostname === selectedNode.value!.name) || null
})

// --- Handlers ---
const handleNodeClick = (node: TopologyNode) => {
  selectedNode.value = node
  drawerVisible.value = true
}

const handleClusterChange = () => {
  // Reset to show fresh data when cluster changes
}

const handleRefresh = async () => {
  await loadData()
  ElMessage.success('拓扑已刷新')
}

// --- Refresh data from API ---
async function refreshData() {
  try {
    const [topologyRes] = await Promise.all([
      fetchTopology(selectedCluster.value || undefined)
    ])
    const topoData = topologyRes.data
    if (topoData) {
      topology.value = topoData
    }
    // Refresh nodes
    const allNodes: ClusterNode[] = []
    for (const cluster of clusters.value) {
      try {
        const nodesRes = await fetchClusterNodes(cluster.id)
        const nodeList = (nodesRes as any)?.data?.list || []
        if (nodeList.length) allNodes.push(...nodeList)
      } catch (e) { /* skip */ }
    }
    nodes.value = allNodes
  } catch (e) {
    // ignore
  }
}

// --- Auto-refresh logic ---
function startAutoRefresh() {
  stopAutoRefresh()
  countdownSeconds.value = autoRefreshInterval.value

  countdownTimer = setInterval(() => {
    countdownSeconds.value--
    if (countdownSeconds.value <= 0) {
      countdownSeconds.value = autoRefreshInterval.value
    }
  }, 1000)

  refreshTimer = setInterval(() => {
    refreshData()
    countdownSeconds.value = autoRefreshInterval.value
  }, autoRefreshInterval.value * 1000)
}

function stopAutoRefresh() {
  if (refreshTimer) {
    clearInterval(refreshTimer)
    refreshTimer = null
  }
  if (countdownTimer) {
    clearInterval(countdownTimer)
    countdownTimer = null
  }
}

const handleAutoRefreshToggle = (val: boolean) => {
  if (val) {
    startAutoRefresh()
    ElMessage.success(`自动刷新已开启，每 ${autoRefreshInterval.value} 秒刷新`)
  } else {
    stopAutoRefresh()
    ElMessage.info('自动刷新已关闭')
  }
}

const handleAutoRefreshIntervalChange = () => {
  if (autoRefreshEnabled.value) {
    startAutoRefresh()
  }
}

// Clean up on unmount
onUnmounted(() => {
  stopAutoRefresh()
})

// --- Utility helpers ---
function nodeTypeLabel(type: string): string {
  const map: Record<string, string> = {
    prometheus: 'Prometheus',
    alertmanager: 'AlertManager',
    cluster: '集群',
    node: '节点',
    service: '服务'
  }
  return map[type] || type
}

function nodeTypeTagType(type: string): '' | 'success' | 'warning' | 'danger' | 'info' {
  const map: Record<string, '' | 'success' | 'warning' | 'danger' | 'info'> = {
    prometheus: '',
    alertmanager: 'warning',
    cluster: 'success',
    node: 'info',
    service: 'danger'
  }
  return map[type] || 'info'
}

function progressColor(percent: number): string {
  if (percent >= 90) return '#f56c6c'
  if (percent >= 70) return '#e6a23c'
  return '#67c23a'
}

function formatMemory(mb: number): string {
  if (mb >= 1024) return (mb / 1024).toFixed(1) + ' GB'
  return mb + ' MB'
}

function formatBytes(bytes: number): string {
  if (bytes >= 1073741824) return (bytes / 1073741824).toFixed(1) + ' GB'
  if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + ' MB'
  if (bytes >= 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return bytes + ' B'
}
</script>
