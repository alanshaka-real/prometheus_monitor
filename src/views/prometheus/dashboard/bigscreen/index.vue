<template>
  <div ref="bigscreenRef" class="bigscreen" :class="{ 'bigscreen-fullscreen': isFullscreen }">
    <div class="bigscreen-header">
      <div class="flex items-center gap-3">
        <el-button v-if="!isFullscreen" size="small" @click="$router.back()">
          <el-icon><ArrowLeft /></el-icon>
        </el-button>
        <span class="text-xl font-bold text-white">Prometheus 监控大屏</span>
      </div>
      <div class="flex items-center gap-3">
        <span class="text-sm text-gray-300">{{ currentTime }}</span>
        <el-button size="small" @click="toggleFullscreen">
          {{ isFullscreen ? '退出全屏' : '全屏' }}
        </el-button>
      </div>
    </div>

    <div class="bigscreen-content">
      <!-- Top stats row 1 -->
      <div class="grid grid-cols-5 gap-3 mb-3">
        <div v-for="stat in topStats" :key="stat.label" class="stat-card">
          <div class="stat-value" :style="{ color: stat.color }">{{ stat.value }}</div>
          <div class="stat-label">{{ stat.label }}</div>
        </div>
      </div>

      <!-- Top stats row 2 -->
      <div class="grid grid-cols-5 gap-3 mb-3">
        <div v-for="stat in bottomStats" :key="stat.label" class="stat-card">
          <div class="stat-value" :style="{ color: stat.color }">{{ stat.value }}</div>
          <div class="stat-label">{{ stat.label }}</div>
        </div>
      </div>

      <!-- Charts grid -->
      <div class="grid grid-cols-2 gap-3" style="flex: 1">
        <div class="chart-card">
          <div class="chart-title">CPU 使用率趋势</div>
          <MetricChart type="line" :data="cpuData" :height="240" unit="%" :fill-opacity="30" />
        </div>
        <div class="chart-card">
          <div class="chart-title">内存使用率趋势</div>
          <MetricChart type="line" :data="memData" :height="240" unit="%" :fill-opacity="30" />
        </div>
        <div class="chart-card">
          <div class="chart-title">HTTP 请求率</div>
          <MetricChart type="line" :data="httpData" :height="240" unit="req/s" stack-mode="normal" />
        </div>
        <div class="chart-card">
          <div class="chart-title">网络流量</div>
          <MetricChart type="line" :data="networkData" :height="240" unit="bps" />
        </div>
      </div>

      <!-- Alerts ticker -->
      <div class="alerts-ticker">
        <div class="ticker-label">
          <el-icon class="ticker-icon"><Warning /></el-icon>
          <span>告警</span>
        </div>
        <div class="ticker-track">
          <div class="ticker-content" :style="{ animationDuration: tickerDuration }">
            <span
              v-for="alert in tickerAlerts"
              :key="alert.id"
              class="ticker-item"
              :class="severityClass(alert.severity)"
            >
              <span class="ticker-badge">{{ alert.severity.toUpperCase() }}</span>
              {{ alert.alertName }} - {{ alert.instance || 'N/A' }} ({{ alert.value }})
              <span class="ticker-time">{{ alert.startsAt }}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { ArrowLeft, Warning } from '@element-plus/icons-vue'
import MetricChart from '@/components/prometheus/MetricChart/index.vue'
import { rangeQuery, instantQuery } from '@/api/prometheus/query'
import { fetchAlertHistory } from '@/api/prometheus/alert'

// ---- Adaptive rem layout ----
const bigscreenRef = ref<HTMLElement>()
let resizeObserver: ResizeObserver | null = null
const BASE_WIDTH = 1920
const BASE_FONT_SIZE = 16

function updateRem(width: number) {
  const fontSize = (width / BASE_WIDTH) * BASE_FONT_SIZE
  // Clamp between 12px and 24px to keep things readable
  const clamped = Math.max(12, Math.min(24, fontSize))
  document.documentElement.style.fontSize = `${clamped}px`
}

// ---- State ----
const isFullscreen = ref(false)
const currentTime = ref('')
let timer: ReturnType<typeof setInterval>

const cpuData = ref<any>(null)
const memData = ref<any>(null)
const httpData = ref<any>(null)
const networkData = ref<any>(null)

const topStats = ref([
  { label: '在线节点', value: '-', color: '#52c41a' },
  { label: '活跃告警', value: '-', color: '#f5222d' },
  { label: '平均CPU', value: '-', color: '#1890ff' },
  { label: '平均内存', value: '-', color: '#722ed1' },
  { label: '健康分', value: '-', color: '#faad14' },
])

const bottomStats = ref([
  { label: '磁盘使用率', value: '-', color: '#fa8c16' },
  { label: '网络吞吐', value: '-', color: '#13c2c2' },
  { label: '负载均值(1m)', value: '-', color: '#2f54eb' },
  { label: 'IOPS', value: '-', color: '#eb2f96' },
  { label: '连接数', value: '-', color: '#a0d911' },
])

// ---- Load stats from Prometheus instant queries ----
const loadStats = async () => {
  const queries = [
    // Top row
    { query: 'count(up == 1)', label: '在线节点', idx: [0, 0], suffix: '', totalQuery: 'count(up)' },
    { query: 'count(ALERTS{alertstate="firing"})', label: '活跃告警', idx: [0, 1] },
    { query: 'avg(100 - (avg by(instance)(irate(node_cpu_seconds_total{mode="idle"}[5m])) * 100))', label: '平均CPU', idx: [0, 2], suffix: '%' },
    { query: 'avg((1 - node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes) * 100)', label: '平均内存', idx: [0, 3], suffix: '%' },
    // Bottom row
    { query: 'avg((1 - node_filesystem_avail_bytes{mountpoint="/"} / node_filesystem_size_bytes{mountpoint="/"}) * 100)', label: '磁盘使用率', idx: [1, 0], suffix: '%' },
    { query: 'avg(irate(node_network_receive_bytes_total[5m]))', label: '网络吞吐', idx: [1, 1], format: 'bytes' },
    { query: 'avg(node_load1)', label: '负载均值(1m)', idx: [1, 2] },
    { query: 'avg(irate(node_disk_reads_completed_total[5m]) + irate(node_disk_writes_completed_total[5m]))', label: 'IOPS', idx: [1, 3] },
  ]

  const promises = queries.map(async (q) => {
    try {
      const res = await instantQuery({ query: q.query })
      const val = parseFloat(res?.data?.data?.result?.[0]?.value?.[1] || '0')
      let display = ''

      if (q.format === 'bytes') {
        if (val > 1073741824) display = (val / 1073741824).toFixed(1) + ' GB/s'
        else if (val > 1048576) display = (val / 1048576).toFixed(1) + ' MB/s'
        else if (val > 1024) display = (val / 1024).toFixed(1) + ' KB/s'
        else display = val.toFixed(0) + ' B/s'
      } else if (q.suffix) {
        display = val.toFixed(1) + q.suffix
      } else {
        display = val >= 1000 ? (val / 1000).toFixed(1) + 'k' : val.toFixed(val < 10 ? 1 : 0)
      }

      // Handle online nodes with total count
      if (q.totalQuery) {
        try {
          const totalRes = await instantQuery({ query: q.totalQuery })
          const total = parseFloat(totalRes?.data?.data?.result?.[0]?.value?.[1] || '0')
          display = `${Math.round(val)}/${Math.round(total)}`
        } catch { /* use value only */ }
      }

      const [group, index] = q.idx
      if (group === 0) topStats.value[index].value = display
      else bottomStats.value[index].value = display
    } catch (e) {
      // Keep dash '-' for failed queries
    }
  })

  // Health score calculation (simple: 100 - alertCount * 10 - avgCPU/10)
  try {
    const [alertRes, cpuRes] = await Promise.all([
      instantQuery({ query: 'count(ALERTS{alertstate="firing"}) or vector(0)' }),
      instantQuery({ query: 'avg(100 - (avg by(instance)(irate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)) or vector(0)' })
    ])
    const alerts = parseFloat(alertRes?.data?.data?.result?.[0]?.value?.[1] || '0')
    const cpu = parseFloat(cpuRes?.data?.data?.result?.[0]?.value?.[1] || '0')
    const score = Math.max(0, Math.min(100, Math.round(100 - alerts * 10 - cpu / 5)))
    topStats.value[4].value = String(score)
  } catch { /* keep dash */ }

  // Connection count
  try {
    const res = await instantQuery({ query: 'sum(node_netstat_Tcp_CurrEstab) or vector(0)' })
    const val = parseFloat(res?.data?.data?.result?.[0]?.value?.[1] || '0')
    bottomStats.value[4].value = val >= 1000 ? (val / 1000).toFixed(1) + 'k' : String(Math.round(val))
  } catch { /* keep dash */ }

  await Promise.all(promises)
}

// ---- Alerts ticker ----
const tickerAlerts = ref<any[]>([])

const tickerDuration = computed(() => {
  return `${Math.max(tickerAlerts.value.length, 1) * 4}s`
})

function severityClass(severity: string) {
  const map: Record<string, string> = {
    critical: 'ticker-critical',
    error: 'ticker-error',
    warning: 'ticker-warning',
    info: 'ticker-info',
  }
  return map[severity] || 'ticker-info'
}

// ---- Fullscreen ----
const toggleFullscreen = () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.()
    isFullscreen.value = true
  } else {
    document.exitFullscreen?.()
    isFullscreen.value = false
  }
}

function onFullscreenChange() {
  isFullscreen.value = !!document.fullscreenElement
}

// ---- Data loading ----
const loadChartData = async () => {
  const end = Math.floor(Date.now() / 1000)
  const start = end - 3600
  const step = '15s'
  try {
    const [cpuRes, memRes, httpRes, netRes] = await Promise.all([
      rangeQuery({ query: '100 - (avg by(instance)(irate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)', start, end, step }),
      rangeQuery({ query: '(1 - node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes) * 100', start, end, step }),
      rangeQuery({ query: 'rate(http_requests_total[5m])', start, end, step }),
      rangeQuery({ query: 'irate(node_network_receive_bytes_total{device="eth0"}[5m]) * 8', start, end, step })
    ])
    if (cpuRes.data) cpuData.value = cpuRes.data
    if (memRes.data) memData.value = memRes.data
    if (httpRes.data) httpData.value = httpRes.data
    if (netRes.data) networkData.value = netRes.data
  } catch (e) {
    // ignore
  }
}

const loadAlerts = async () => {
  try {
    const res = await fetchAlertHistory()
    tickerAlerts.value = ((res as any)?.data?.list || []).slice(0, 8)
  } catch (e) {
    // ignore
  }
}

// ---- Lifecycle ----
onMounted(() => {
  // Initial data load
  loadChartData()
  loadAlerts()
  loadStats()
  currentTime.value = new Date().toLocaleString()

  // Start data refresh timer - refresh all data including alerts and stats
  timer = setInterval(() => {
    currentTime.value = new Date().toLocaleString()
    loadChartData()
    loadAlerts()
    loadStats()
  }, 10000)

  // Adaptive rem via ResizeObserver
  resizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
      updateRem(entry.contentRect.width)
    }
  })
  if (bigscreenRef.value) {
    resizeObserver.observe(bigscreenRef.value)
  }
  // Initial sizing
  updateRem(window.innerWidth)

  // Sync fullscreen state with browser events
  document.addEventListener('fullscreenchange', onFullscreenChange)
})

onUnmounted(() => {
  clearInterval(timer)

  // Cleanup resize observer
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }

  // Reset root font-size so other pages are not affected
  document.documentElement.style.fontSize = ''

  // Remove fullscreen listener
  document.removeEventListener('fullscreenchange', onFullscreenChange)
})
</script>

<style scoped>
.bigscreen {
  background: #1a1a2e;
  min-height: 100vh;
  padding: 1rem;
  display: flex;
  flex-direction: column;
}
.bigscreen-fullscreen {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  z-index: 9999;
}
.bigscreen-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}
.bigscreen-content {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.stat-card {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 0.5rem;
  padding: 1rem;
  text-align: center;
}
.stat-value { font-size: 2rem; font-weight: bold; }
.stat-label { font-size: 0.8125rem; color: #999; margin-top: 0.25rem; }
.chart-card {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 0.5rem;
  padding: 0.75rem;
}
.chart-title {
  font-size: 0.875rem;
  font-weight: 500;
  color: #ccc;
  margin-bottom: 0.5rem;
}

/* ---- Alerts ticker ---- */
.alerts-ticker {
  margin-top: 0.75rem;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 0.5rem;
  display: flex;
  align-items: center;
  overflow: hidden;
  height: 2.5rem;
  flex-shrink: 0;
}
.ticker-label {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0 0.75rem;
  color: #f5222d;
  font-weight: 600;
  font-size: 0.8125rem;
  white-space: nowrap;
  border-right: 1px solid rgba(255, 255, 255, 0.1);
  height: 100%;
}
.ticker-icon {
  font-size: 1rem;
}
.ticker-track {
  flex: 1;
  overflow: hidden;
  position: relative;
}
.ticker-content {
  display: inline-flex;
  gap: 2.5rem;
  white-space: nowrap;
  animation: ticker-scroll linear infinite;
  padding-left: 100%;
}
.ticker-item {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.8125rem;
  color: #d9d9d9;
}
.ticker-badge {
  font-size: 0.625rem;
  padding: 0.0625rem 0.375rem;
  border-radius: 0.1875rem;
  font-weight: 700;
  letter-spacing: 0.5px;
}
.ticker-time {
  color: #666;
  font-size: 0.75rem;
}

/* Severity colour coding */
.ticker-critical .ticker-badge { background: #f5222d; color: #fff; }
.ticker-error .ticker-badge    { background: #fa541c; color: #fff; }
.ticker-warning .ticker-badge  { background: #faad14; color: #000; }
.ticker-info .ticker-badge     { background: #1890ff; color: #fff; }

@keyframes ticker-scroll {
  0%   { transform: translateX(0); }
  100% { transform: translateX(-100%); }
}
</style>
