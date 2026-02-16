<template>
  <div ref="chartRef" class="cluster-topology" :style="{ height: height + 'px' }"></div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import type { TopologyData } from '@/types/prometheus'

const props = withDefaults(defineProps<{
  data?: TopologyData | null
  height?: number
}>(), {
  height: 500
})

const emit = defineEmits<{ 'node-click': [node: any] }>()

const chartRef = ref<HTMLElement>()
let chart: echarts.ECharts | null = null

const nodeColors: Record<string, string> = {
  prometheus: '#e6522c',
  alertmanager: '#f59e0b',
  cluster: '#3b82f6',
  node: '#10b981',
  service: '#8b5cf6'
}

const nodeIcons: Record<string, string> = {
  prometheus: 'diamond',
  alertmanager: 'triangle',
  cluster: 'roundRect',
  node: 'circle',
  service: 'rect'
}

const renderChart = () => {
  if (!chartRef.value || !props.data) return
  if (!chart) chart = echarts.init(chartRef.value)

  const nodes = props.data.nodes.map(n => ({
    id: n.id,
    name: n.name,
    symbol: nodeIcons[n.type] || 'circle',
    symbolSize: n.type === 'prometheus' ? 50 : n.type === 'cluster' ? 40 : 30,
    itemStyle: {
      color: n.status === 'offline' ? '#ef4444' : nodeColors[n.type] || '#6b7280',
      borderColor: n.status === 'offline' ? '#dc2626' : 'transparent',
      borderWidth: n.status === 'offline' ? 3 : 0
    },
    label: { show: true, position: 'bottom', fontSize: 11, color: 'var(--el-text-color-regular)' },
    category: n.type
  }))

  const edges = props.data.edges.map(e => ({
    source: e.source,
    target: e.target,
    lineStyle: {
      color: e.status === 'error' ? '#ef4444' : '#c0c4cc',
      width: 1.5,
      type: (e.status === 'error' ? 'dashed' : 'solid') as 'dashed' | 'solid',
      curveness: 0.1
    },
    label: e.label ? { show: true, formatter: e.label, fontSize: 10 } : undefined
  }))

  const categories = ['prometheus', 'alertmanager', 'cluster', 'node', 'service'].map(t => ({
    name: t, itemStyle: { color: nodeColors[t] }
  }))

  chart.setOption({
    tooltip: { formatter: (params: any) => params.data?.name || '' },
    legend: { data: categories.map(c => c.name), bottom: 0, textStyle: { fontSize: 11 } },
    series: [{
      type: 'graph',
      layout: 'force',
      data: nodes,
      links: edges,
      categories,
      roam: true,
      draggable: true,
      force: { repulsion: 300, gravity: 0.1, edgeLength: [80, 200], layoutAnimation: true },
      emphasis: { focus: 'adjacency', lineStyle: { width: 3 } }
    }]
  }, true)

  chart.on('click', (params: any) => {
    if (params.dataType === 'node') emit('node-click', params.data)
  })
}

const handleResize = () => { chart?.resize() }

onMounted(() => {
  nextTick(renderChart)
  window.addEventListener('resize', handleResize)
})
onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chart?.dispose()
})
watch(() => props.data, () => nextTick(renderChart), { deep: true })
</script>

<style scoped>
.cluster-topology { width: 100%; }
</style>
