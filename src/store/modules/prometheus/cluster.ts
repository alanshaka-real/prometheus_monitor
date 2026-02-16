import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Cluster, ClusterNode, TopologyData, HealthScore } from '@/types/prometheus'

export const useClusterStore = defineStore('prometheusCluster', () => {
  const clusters = ref<Cluster[]>([])
  const nodes = ref<ClusterNode[]>([])
  const topology = ref<TopologyData | null>(null)
  const healthScore = ref<HealthScore | null>(null)
  const currentCluster = ref<Cluster | null>(null)
  const loading = ref(false)

  const healthyClusters = computed(() => clusters.value.filter(c => c.status === 'healthy'))
  const onlineNodes = computed(() => nodes.value.filter(n => n.status === 'online'))
  const nodesByRole = computed(() => {
    const map = new Map<string, ClusterNode[]>()
    nodes.value.forEach(n => {
      const list = map.get(n.role) || []
      list.push(n)
      map.set(n.role, list)
    })
    return map
  })

  const setClusters = (data: Cluster[]) => { clusters.value = data }
  const setNodes = (data: ClusterNode[]) => { nodes.value = data }
  const setTopology = (data: TopologyData | null) => { topology.value = data }
  const setHealthScore = (data: HealthScore | null) => { healthScore.value = data }
  const setCurrentCluster = (cluster: Cluster | null) => { currentCluster.value = cluster }
  const setLoading = (val: boolean) => { loading.value = val }

  return {
    clusters, nodes, topology, healthScore, currentCluster, loading,
    healthyClusters, onlineNodes, nodesByRole,
    setClusters, setNodes, setTopology, setHealthScore, setCurrentCluster, setLoading
  }
})
