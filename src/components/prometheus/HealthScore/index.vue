<template>
  <div ref="chartRef" class="health-score" :style="{ height: size + 'px', width: size + 'px' }"></div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import * as echarts from 'echarts'

const props = withDefaults(defineProps<{
  score?: number
  size?: number
  title?: string
}>(), {
  score: 0,
  size: 200,
  title: '健康分'
})

const chartRef = ref<HTMLElement>()
let chart: echarts.ECharts | null = null

const getColor = (score: number) => {
  if (score >= 90) return '#52c41a'
  if (score >= 70) return '#faad14'
  if (score >= 50) return '#fa8c16'
  return '#f5222d'
}

const renderChart = () => {
  if (!chartRef.value) return
  if (!chart) chart = echarts.init(chartRef.value)
  const color = getColor(props.score)
  chart.setOption({
    series: [{
      type: 'gauge',
      startAngle: 225, endAngle: -45,
      min: 0, max: 100,
      pointer: { show: false },
      progress: { show: true, width: 14, roundCap: true, itemStyle: { color } },
      axisLine: { lineStyle: { width: 14, color: [[1, '#f0f0f0']] } },
      axisTick: { show: false },
      splitLine: { show: false },
      axisLabel: { show: false },
      title: { show: true, offsetCenter: [0, '70%'], fontSize: 14, color: '#999' },
      detail: {
        valueAnimation: true, fontSize: 32, fontWeight: 'bold',
        offsetCenter: [0, '10%'], color,
        formatter: '{value}'
      },
      data: [{ value: props.score, name: props.title }]
    }]
  }, true)
}

const handleResize = () => { chart?.resize() }

onMounted(() => { nextTick(renderChart); window.addEventListener('resize', handleResize) })
onUnmounted(() => { window.removeEventListener('resize', handleResize); chart?.dispose() })
watch(() => props.score, () => nextTick(renderChart))
</script>

<style scoped>
.health-score { display: inline-block; }
</style>
