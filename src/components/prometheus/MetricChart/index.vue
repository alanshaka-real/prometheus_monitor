<template>
  <div ref="chartRef" class="metric-chart" :style="{ height: height + 'px' }">
    <!-- Text type: rendered as HTML instead of ECharts -->
    <div v-if="type === 'text'" class="text-panel">
      <div class="text-content">
        <div style="text-align:center;padding:20px;">
          <span class="text-value" :style="{ color: textContent.color }">{{ textContent.value }}</span>
        </div>
      </div>
    </div>
    <!-- Table type: rendered as HTML table -->
    <div v-else-if="type === 'table'" class="table-panel">
      <table class="metric-table" v-if="tableData.rows.length > 0">
        <thead>
          <tr>
            <th v-for="col in tableData.columns" :key="col">{{ col }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, idx) in tableData.rows" :key="idx">
            <td v-for="col in tableData.columns" :key="col">{{ row[col] }}</td>
          </tr>
        </tbody>
      </table>
      <div v-else class="no-data">暂无数据</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import { formatValue, getAxisFormatter } from '@/utils/unitFormat'
import type { UnitFormat } from '@/types/prometheus/query'

const props = withDefaults(defineProps<{
  type?: 'line' | 'bar' | 'gauge' | 'stat' | 'pie' | 'heatmap' | 'table' | 'text'
  data?: any
  height?: number
  title?: string
  unit?: string
  unitFormat?: UnitFormat
  thresholds?: { value: number; color: string; label: string }[]
  showLegend?: boolean
  fillOpacity?: number
  stackMode?: 'none' | 'normal' | 'percent'
}>(), {
  type: 'line',
  height: 300,
  unit: '',
  unitFormat: 'none',
  showLegend: true,
  fillOpacity: 20,
  stackMode: 'none'
})

const chartRef = ref<HTMLElement>()
let chart: echarts.ECharts | null = null

// SECURITY: Escape HTML special characters in tooltip content to prevent XSS
const escapeHtml = (s: string): string =>
  s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c))

const fmt = (val: number): string => {
  if (props.unitFormat && props.unitFormat !== 'none') {
    return formatValue(val, props.unitFormat).text
  }
  return val.toFixed(2) + (props.unit || '')
}

// ---- Helper: get latest value from Prometheus result ----
const getLatestValue = () => {
  const result = props.data?.data?.result?.[0]
  if (!result) return 0
  const raw = result.value?.[1] || result.values?.slice(-1)?.[0]?.[1] || 0
  return parseFloat(String(raw))
}

// ---- Helper: get threshold color ----
const getThresholdColor = (val: number, defaultColor: string) => {
  let color = defaultColor
  if (props.thresholds) {
    for (const t of props.thresholds) {
      if (val >= t.value) color = t.color
    }
  }
  return color
}

// ---- Helper: build markLine config for series ----
const buildMarkLine = () => {
  const markLines = (props.thresholds || []).map(t => ({
    yAxis: t.value,
    lineStyle: { color: t.color, type: 'dashed' as const, width: 1 },
    label: { formatter: t.label || String(t.value), color: t.color, fontSize: 10 }
  }))
  return markLines.length ? { data: markLines, silent: true, symbol: 'none' } : undefined
}

// ===================== Chart Option Builders =====================

const getLineOrBarOption = () => {
  if (!props.data?.data?.result?.length) {
    return { title: { text: props.title || '暂无数据', left: 'center', top: 'center', textStyle: { color: '#999', fontSize: 14 } } }
  }
  const isMatrix = props.data.data.resultType === 'matrix'
  const series: any[] = []
  const legendData: string[] = []
  const markLine = buildMarkLine()

  if (isMatrix) {
    props.data.data.result.forEach((item: any, idx: number) => {
      const name = Object.entries(item.metric).map(([k, v]) => `${k}=${v}`).join(', ') || 'value'
      legendData.push(name)
      series.push({
        name,
        type: props.type === 'bar' ? 'bar' : 'line',
        smooth: true,
        data: item.values.map((v: [number, string]) => [v[0] * 1000, parseFloat(v[1])]),
        areaStyle: props.fillOpacity > 0 ? { opacity: props.fillOpacity / 100 } : undefined,
        stack: props.stackMode !== 'none' ? 'total' : undefined,
        showSymbol: false,
        lineStyle: { width: 1.5 },
        // Attach markLine to first series only
        ...(idx === 0 && markLine ? { markLine } : {})
      })
    })
  } else {
    const name = 'Current'
    legendData.push(name)
    series.push({
      name,
      type: props.type === 'bar' ? 'bar' : 'line',
      data: props.data.data.result.map((item: any) => ({
        name: Object.values(item.metric).join(' '),
        value: parseFloat(item.value[1])
      })),
      ...(markLine ? { markLine } : {})
    })
  }

  const axisFormatter = (props.unitFormat && props.unitFormat !== 'none')
    ? getAxisFormatter(props.unitFormat)
    : (v: number) => v + (props.unit || '')

  return {
    tooltip: { trigger: 'axis', formatter: (params: any) => {
      if (!Array.isArray(params)) return ''
      const time = isMatrix ? escapeHtml(new Date(params[0]?.data?.[0]).toLocaleString()) : ''
      let html = time ? `<div style="margin-bottom:4px">${time}</div>` : ''
      params.forEach((p: any) => {
        const val = isMatrix ? p.data[1] : p.value
        const formatted = typeof val === 'number' ? escapeHtml(fmt(val)) : escapeHtml(String(val))
        html += `<div>${p.marker} ${escapeHtml(p.seriesName)}: <b>${formatted}</b></div>`
      })
      return html
    }},
    legend: props.showLegend ? { data: legendData, bottom: 0, type: 'scroll', textStyle: { fontSize: 11 } } : undefined,
    grid: { top: 10, right: 16, bottom: props.showLegend ? 30 : 10, left: 10, containLabel: true },
    xAxis: isMatrix ? { type: 'time', axisLabel: { fontSize: 11 }, splitLine: { show: false } } : { type: 'category', data: props.data.data.result.map((item: any) => Object.values(item.metric).join(' ')), axisLabel: { fontSize: 11, rotate: 30 } },
    yAxis: { type: 'value', axisLabel: { fontSize: 11, formatter: axisFormatter }, splitLine: { lineStyle: { type: 'dashed' as const, opacity: 0.5 } } },
    series
  }
}

const getGaugeOption = () => {
  const numVal = getLatestValue()
  const color = getThresholdColor(numVal, '#52c41a')
  return {
    series: [{
      type: 'gauge', startAngle: 200, endAngle: -20, min: 0, max: 100,
      progress: { show: true, width: 16, itemStyle: { color } },
      axisLine: { lineStyle: { width: 16, color: [[1, '#e6e6e6']] } },
      axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false },
      pointer: { show: false },
      detail: { valueAnimation: true, fontSize: 28, fontWeight: 'bold', formatter: () => fmt(numVal), offsetCenter: [0, '0%'], color },
      data: [{ value: numVal.toFixed(1) }]
    }]
  }
}

const getStatOption = () => {
  const numVal = getLatestValue()
  const color = getThresholdColor(numVal, '#303133')
  return {
    graphic: [{
      type: 'text',
      left: 'center', top: 'center',
      style: { text: fmt(numVal), fontSize: 36, fontWeight: 'bold', fill: color, textAlign: 'center' }
    }]
  }
}

const getPieOption = () => {
  if (!props.data?.data?.result?.length) {
    return { title: { text: props.title || '暂无数据', left: 'center', top: 'center', textStyle: { color: '#999', fontSize: 14 } } }
  }

  const pieData = props.data.data.result.map((item: any) => {
    const name = Object.entries(item.metric).map(([k, v]) => `${k}=${v}`).join(', ') || 'value'
    const raw = item.value?.[1] || item.values?.slice(-1)?.[0]?.[1] || 0
    return { name, value: parseFloat(String(raw)) }
  })

  return {
    tooltip: {
      trigger: 'item',
      formatter: (p: any) => `${escapeHtml(p.name)}: <b>${escapeHtml(fmt(p.value))}</b> (${p.percent}%)`
    },
    legend: props.showLegend ? { bottom: 0, type: 'scroll', textStyle: { fontSize: 11 } } : undefined,
    series: [{
      type: 'pie',
      radius: ['35%', '65%'],
      center: ['50%', '45%'],
      avoidLabelOverlap: true,
      itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
      label: { show: true, fontSize: 11, formatter: '{b}: {d}%' },
      data: pieData
    }]
  }
}

const getHeatmapOption = () => {
  if (!props.data?.data?.result?.length) {
    return { title: { text: props.title || '暂无数据', left: 'center', top: 'center', textStyle: { color: '#999', fontSize: 14 } } }
  }

  // Build heatmap data from matrix results
  const results = props.data.data.result
  const isMatrix = props.data.data.resultType === 'matrix'

  if (!isMatrix || results.length === 0) {
    return getLineOrBarOption() // Fallback to line chart for non-matrix data
  }

  // Collect all unique timestamps and series names
  const yLabels = results.map((item: any) =>
    Object.entries(item.metric).map(([k, v]) => `${k}=${v}`).join(', ') || 'value'
  )

  // Use first series' timestamps as x-axis
  const timestamps = results[0].values.map((v: [number, string]) => v[0] * 1000)

  // Build heatmap data: [xIndex, yIndex, value]
  const heatmapData: [number, number, number][] = []
  let maxVal = 0
  results.forEach((item: any, yIdx: number) => {
    item.values.forEach((v: [number, string], xIdx: number) => {
      const val = parseFloat(v[1])
      heatmapData.push([xIdx, yIdx, val])
      if (val > maxVal) maxVal = val
    })
  })

  return {
    tooltip: {
      position: 'top',
      formatter: (p: any) => {
        const time = escapeHtml(new Date(timestamps[p.data[0]]).toLocaleString())
        return `${time}<br/>${escapeHtml(yLabels[p.data[1]])}: <b>${escapeHtml(fmt(p.data[2]))}</b>`
      }
    },
    grid: { top: 10, right: 50, bottom: props.showLegend ? 40 : 20, left: 10, containLabel: true },
    xAxis: {
      type: 'category',
      data: timestamps.map((t: number) => new Date(t).toLocaleTimeString()),
      axisLabel: { fontSize: 10, rotate: 30 },
      splitArea: { show: true }
    },
    yAxis: {
      type: 'category',
      data: yLabels,
      axisLabel: { fontSize: 10 },
      splitArea: { show: true }
    },
    visualMap: {
      min: 0, max: maxVal || 100,
      calculable: true,
      orient: 'vertical',
      right: 0, top: 'center',
      itemHeight: 120,
      textStyle: { fontSize: 10 },
      inRange: { color: ['#313695', '#4575b4', '#74add1', '#abd9e9', '#fee090', '#fdae61', '#f46d43', '#d73027'] }
    },
    series: [{
      type: 'heatmap',
      data: heatmapData,
      emphasis: { itemStyle: { shadowBlur: 6, shadowColor: 'rgba(0, 0, 0, 0.3)' } }
    }]
  }
}

// ---- Table type: computed data (rendered as HTML, not ECharts) ----
const tableData = computed(() => {
  const result = props.data?.data?.result
  if (!result?.length) return { columns: [], rows: [] }

  // Build columns from metric labels + value
  const allLabels = new Set<string>()
  result.forEach((item: any) => {
    Object.keys(item.metric || {}).forEach(k => allLabels.add(k))
  })
  const columns = [...allLabels, 'value']

  const rows = result.map((item: any) => {
    const row: Record<string, string> = {}
    allLabels.forEach(k => { row[k] = item.metric?.[k] || '' })
    const raw = item.value?.[1] || item.values?.slice(-1)?.[0]?.[1] || 0
    row['value'] = fmt(parseFloat(String(raw)))
    return row
  })

  return { columns, rows }
})

// ---- Text type: computed content ----
const textContent = computed(() => {
  if (!props.data?.data?.result?.length) return { value: '暂无数据', color: '#999' }
  const numVal = getLatestValue()
  const color = getThresholdColor(numVal, '#303133')
  return { value: fmt(numVal), color }
})

// ===================== Build & Render =====================

const buildOption = () => {
  switch (props.type) {
    case 'gauge': return getGaugeOption()
    case 'stat': return getStatOption()
    case 'pie': return getPieOption()
    case 'heatmap': return getHeatmapOption()
    case 'table':
    case 'text':
      return null // Rendered as HTML, not ECharts
    default: return getLineOrBarOption()
  }
}

const renderChart = () => {
  if (!chartRef.value) return
  // Table and text types don't use ECharts
  if (props.type === 'table' || props.type === 'text') {
    if (chart) {
      chart.dispose()
      chart = null
    }
    return
  }
  if (!chart) {
    chart = echarts.init(chartRef.value)
  }
  const option = buildOption()
  if (option) {
    chart.setOption(option, true)
  }
}

onMounted(() => {
  nextTick(renderChart)
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chart?.dispose()
})

const handleResize = () => { chart?.resize() }

watch(() => [props.data, props.type, props.unitFormat], () => { nextTick(renderChart) }, { deep: true })
</script>

<style scoped>
.metric-chart {
  width: 100%;
  min-height: 200px;
  position: relative;
}
.text-panel, .table-panel {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.text-content {
  width: 100%;
}
.metric-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}
.metric-table th {
  background: var(--el-fill-color-light, #f5f7fa);
  padding: 8px 12px;
  text-align: left;
  font-weight: 500;
  border-bottom: 1px solid var(--el-border-color-lighter, #ebeef5);
  white-space: nowrap;
}
.metric-table td {
  padding: 6px 12px;
  border-bottom: 1px solid var(--el-border-color-extra-light, #f0f0f0);
  font-family: monospace;
}
.metric-table tbody tr:hover {
  background: var(--el-fill-color-lighter, #fafafa);
}
.text-value {
  font-size: 32px;
  font-weight: bold;
}
.no-data {
  color: #999;
  font-size: 14px;
}
</style>
