<template>
  <div class="page-container p-4">
    <!-- Alert Stats Bar -->
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center gap-4 flex-wrap">
        <div class="flex items-center gap-1">
          <span class="text-sm text-gray-500">总计</span>
          <el-tag type="info" size="large" effect="dark" round>{{ filteredHistory.length }}</el-tag>
        </div>
        <div class="flex items-center gap-1">
          <span class="text-sm text-gray-500">严重</span>
          <el-tag type="danger" size="small" effect="dark" round>{{ severityStats.critical }}</el-tag>
        </div>
        <div class="flex items-center gap-1">
          <span class="text-sm text-gray-500">错误</span>
          <el-tag type="warning" size="small" effect="dark" round>{{ severityStats.error }}</el-tag>
        </div>
        <div class="flex items-center gap-1">
          <span class="text-sm text-gray-500">警告</span>
          <el-tag size="small" effect="dark" round style="background-color: #e6a23c; border-color: #e6a23c;">{{ severityStats.warning }}</el-tag>
        </div>
        <div class="flex items-center gap-1">
          <span class="text-sm text-gray-500">信息</span>
          <el-tag size="small" effect="plain" round>{{ severityStats.info }}</el-tag>
        </div>
        <el-divider direction="vertical" />
        <div class="flex items-center gap-1">
          <span class="text-sm text-gray-500">告警中</span>
          <el-tag type="danger" size="small" round>{{ statusStats.firing }}</el-tag>
        </div>
        <div class="flex items-center gap-1">
          <span class="text-sm text-gray-500">已恢复</span>
          <el-tag type="success" size="small" round>{{ statusStats.resolved }}</el-tag>
        </div>
        <el-divider direction="vertical" />
        <div class="flex items-center gap-1">
          <span class="text-sm text-gray-500">聚合组</span>
          <el-tag type="info" size="small" round>{{ groupedAlerts.length }}</el-tag>
        </div>
      </div>
    </el-card>

    <!-- Filter Bar -->
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center gap-2 flex-wrap">
        <el-input v-model="searchKeyword" placeholder="搜索告警名称" clearable style="width: 200px" prefix-icon="Search" />
        <el-select v-model="filterSeverity" placeholder="级别" clearable style="width: 120px">
          <el-option label="信息" value="info" /><el-option label="警告" value="warning" />
          <el-option label="错误" value="error" /><el-option label="严重" value="critical" />
        </el-select>
        <el-select v-model="filterStatus" placeholder="状态" clearable style="width: 120px">
          <el-option label="告警中" value="firing" /><el-option label="已恢复" value="resolved" />
        </el-select>
        <el-date-picker v-model="dateRange" type="daterange" range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 280px" value-format="YYYY-MM-DD" />
        <el-divider direction="vertical" />
        <el-switch v-model="groupMode" active-text="聚合视图" inactive-text="平铺视图" />
        <div class="flex-1" />
        <el-button type="success" plain @click="handleExportCSV">
          <el-icon class="mr-1"><Download /></el-icon>导出CSV
        </el-button>
      </div>
    </el-card>

    <!-- Grouped / Convergence View -->
    <el-card v-if="groupMode" shadow="never" class="mb-4">
      <el-collapse v-model="expandedGroups">
        <el-collapse-item
          v-for="group in paginatedGroups"
          :key="group.alertName"
          :name="group.alertName"
        >
          <template #title>
            <div class="flex items-center gap-3 w-full pr-4">
              <span class="font-medium">{{ group.alertName }}</span>
              <el-badge :value="group.alerts.length" type="primary" />
              <AlertBadge :severity="group.highestSeverity" />
              <span class="text-xs text-gray-400 ml-auto">
                告警中: {{ group.firingCount }} / 已恢复: {{ group.resolvedCount }}
              </span>
            </div>
          </template>
          <el-table :data="group.alerts" stripe border size="small">
            <el-table-column prop="severity" label="级别" width="80" align="center">
              <template #default="{ row }"><AlertBadge :severity="row.severity" /></template>
            </el-table-column>
            <el-table-column prop="status" label="状态" width="80" align="center">
              <template #default="{ row }"><AlertBadge :status="row.status" :severity="row.severity" /></template>
            </el-table-column>
            <el-table-column prop="instance" label="实例" width="160" show-overflow-tooltip />
            <el-table-column prop="value" label="触发值" width="100" />
            <el-table-column prop="startsAt" label="开始时间" width="170" />
            <el-table-column prop="duration" label="持续时间" width="120" />
            <el-table-column prop="handledBy" label="处理人" width="100" />
            <el-table-column label="操作" width="140" fixed="right">
              <template #default="{ row }">
                <el-button size="small" type="primary" link @click="showDetail(row)">详情</el-button>
                <el-button v-if="row.status === 'firing'" size="small" type="warning" link @click="handleAcknowledge(row)">确认</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-collapse-item>
      </el-collapse>

      <!-- Pagination for grouped view -->
      <div class="flex justify-end mt-4">
        <el-pagination
          v-model:current-page="groupCurrentPage"
          :page-size="pageSize"
          :total="groupedAlerts.length"
          layout="total, prev, pager, next"
          background
          small
        />
      </div>
    </el-card>

    <!-- Flat Table View -->
    <el-card v-else shadow="never">
      <el-table v-loading="loading" :data="paginatedHistory" stripe border>
        <el-table-column prop="alertName" label="告警名称" min-width="180" />
        <el-table-column prop="severity" label="级别" width="90" align="center">
          <template #default="{ row }"><AlertBadge :severity="row.severity" /></template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="90" align="center">
          <template #default="{ row }"><AlertBadge :status="row.status" :severity="row.severity" /></template>
        </el-table-column>
        <el-table-column prop="instance" label="实例" width="160" show-overflow-tooltip />
        <el-table-column prop="value" label="触发值" width="100" />
        <el-table-column prop="startsAt" label="开始时间" width="170" />
        <el-table-column prop="duration" label="持续时间" width="120" />
        <el-table-column prop="handledBy" label="处理人" width="100" />
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" link @click="showDetail(row)">详情</el-button>
            <el-button v-if="row.status === 'firing'" size="small" type="warning" link @click="handleAcknowledge(row)">确认</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- Pagination for flat view -->
      <div class="flex justify-end mt-4">
        <el-pagination
          v-model:current-page="currentPage"
          :page-size="pageSize"
          :total="filteredHistory.length"
          layout="total, prev, pager, next"
          background
          small
        />
      </div>
    </el-card>

    <!-- Alert Detail Drawer -->
    <el-drawer v-model="drawerVisible" title="告警详情" size="500px">
      <template v-if="selectedAlert">
        <el-descriptions :column="1" border>
          <el-descriptions-item label="告警名称">{{ selectedAlert.alertName }}</el-descriptions-item>
          <el-descriptions-item label="级别"><AlertBadge :severity="selectedAlert.severity" /></el-descriptions-item>
          <el-descriptions-item label="状态"><AlertBadge :status="selectedAlert.status" :severity="selectedAlert.severity" /></el-descriptions-item>
          <el-descriptions-item label="实例">{{ selectedAlert.instance || '—' }}</el-descriptions-item>
          <el-descriptions-item label="触发值">{{ selectedAlert.value }}</el-descriptions-item>
          <el-descriptions-item label="开始时间">{{ selectedAlert.startsAt }}</el-descriptions-item>
          <el-descriptions-item label="结束时间">{{ selectedAlert.endsAt || '持续中' }}</el-descriptions-item>
          <el-descriptions-item label="持续时间">{{ selectedAlert.duration }}</el-descriptions-item>
          <el-descriptions-item label="处理人">{{ selectedAlert.handledBy || '—' }}</el-descriptions-item>
          <el-descriptions-item label="处理时间">{{ selectedAlert.handledAt || '—' }}</el-descriptions-item>
          <el-descriptions-item label="备注">{{ selectedAlert.remark || '—' }}</el-descriptions-item>
        </el-descriptions>

        <!-- Root Cause Correlation: Related alerts from same instance -->
        <template v-if="relatedAlerts.length > 0">
          <el-divider content-position="left">
            <span class="text-sm font-medium">关联告警（同实例）</span>
          </el-divider>
          <div class="text-xs text-gray-400 mb-2">
            以下告警来自同一实例 <el-tag size="small" type="info">{{ selectedAlert.instance }}</el-tag>，可能存在根因关联
          </div>
          <el-timeline>
            <el-timeline-item
              v-for="related in relatedAlerts"
              :key="related.id"
              :type="related.status === 'firing' ? 'danger' : 'success'"
              :timestamp="related.startsAt"
              placement="top"
            >
              <div class="flex items-center gap-2">
                <span class="font-medium text-sm">{{ related.alertName }}</span>
                <AlertBadge :severity="related.severity" />
                <AlertBadge :status="related.status" :severity="related.severity" />
              </div>
              <div class="text-xs text-gray-400 mt-1">
                触发值: {{ related.value }} | 持续: {{ related.duration }}
                <span v-if="related.remark"> | {{ related.remark }}</span>
              </div>
            </el-timeline-item>
          </el-timeline>
        </template>
        <template v-else-if="selectedAlert.instance">
          <el-divider content-position="left">
            <span class="text-sm font-medium">关联告警（同实例）</span>
          </el-divider>
          <el-empty description="该实例无其他关联告警" :image-size="60" />
        </template>
      </template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Download } from '@element-plus/icons-vue'
import AlertBadge from '@/components/prometheus/AlertBadge/index.vue'
import { fetchAlertHistory, acknowledgeAlert } from '@/api/prometheus/alert'
import type { AlertHistory, AlertSeverity } from '@/types/prometheus'

// --- State ---
const history = ref<AlertHistory[]>([])
const loading = ref(false)
const searchKeyword = ref('')

const loadHistory = async () => {
  loading.value = true
  try {
    const res = await fetchAlertHistory()
    history.value = (res as any)?.data?.list || []
  } catch (e) {
    // ignore
  } finally {
    loading.value = false
  }
}
const filterSeverity = ref('')
const filterStatus = ref('')
const dateRange = ref<[string, string] | null>(null)
const drawerVisible = ref(false)
const selectedAlert = ref<AlertHistory | null>(null)
const groupMode = ref(false)
const expandedGroups = ref<string[]>([])
const currentPage = ref(1)
const groupCurrentPage = ref(1)
const pageSize = 10

onMounted(() => { loadHistory() })

// --- Severity priority for determining highest severity in a group ---
const severityPriority: Record<string, number> = {
  critical: 4,
  error: 3,
  warning: 2,
  info: 1
}

// --- Filtered data ---
const filteredHistory = computed(() => {
  return history.value.filter(h => {
    if (searchKeyword.value && !h.alertName.includes(searchKeyword.value)) return false
    if (filterSeverity.value && h.severity !== filterSeverity.value) return false
    if (filterStatus.value && h.status !== filterStatus.value) return false
    if (dateRange.value) {
      const start = dateRange.value[0]
      const end = dateRange.value[1]
      const alertDate = h.startsAt.slice(0, 10)
      if (alertDate < start || alertDate > end) return false
    }
    return true
  })
})

// --- Severity stats ---
const severityStats = computed(() => {
  const stats = { info: 0, warning: 0, error: 0, critical: 0 }
  filteredHistory.value.forEach(h => {
    if (h.severity in stats) {
      stats[h.severity as keyof typeof stats]++
    }
  })
  return stats
})

// --- Status stats ---
const statusStats = computed(() => {
  const stats = { firing: 0, resolved: 0 }
  filteredHistory.value.forEach(h => {
    if (h.status === 'firing') stats.firing++
    else if (h.status === 'resolved') stats.resolved++
  })
  return stats
})

// --- Grouped alerts by alertName (convergence) ---
interface AlertGroup {
  alertName: string
  alerts: AlertHistory[]
  highestSeverity: AlertSeverity
  firingCount: number
  resolvedCount: number
}

const groupedAlerts = computed<AlertGroup[]>(() => {
  const map = new Map<string, AlertHistory[]>()
  filteredHistory.value.forEach(h => {
    if (!map.has(h.alertName)) map.set(h.alertName, [])
    map.get(h.alertName)!.push(h)
  })
  const groups: AlertGroup[] = []
  map.forEach((alerts, alertName) => {
    let highestSeverity: AlertSeverity = 'info'
    let firingCount = 0
    let resolvedCount = 0
    alerts.forEach(a => {
      if ((severityPriority[a.severity] || 0) > (severityPriority[highestSeverity] || 0)) {
        highestSeverity = a.severity
      }
      if (a.status === 'firing') firingCount++
      else if (a.status === 'resolved') resolvedCount++
    })
    groups.push({ alertName, alerts, highestSeverity, firingCount, resolvedCount })
  })
  // Sort by highest severity descending, then by firing count
  groups.sort((a, b) => {
    const sevDiff = (severityPriority[b.highestSeverity] || 0) - (severityPriority[a.highestSeverity] || 0)
    if (sevDiff !== 0) return sevDiff
    return b.firingCount - a.firingCount
  })
  return groups
})

// --- Pagination for flat view ---
const paginatedHistory = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredHistory.value.slice(start, start + pageSize)
})

// --- Pagination for grouped view ---
const paginatedGroups = computed(() => {
  const start = (groupCurrentPage.value - 1) * pageSize
  return groupedAlerts.value.slice(start, start + pageSize)
})

// --- Root cause correlation: related alerts from same instance ---
const relatedAlerts = computed(() => {
  if (!selectedAlert.value || !selectedAlert.value.instance) return []
  return history.value.filter(h =>
    h.id !== selectedAlert.value!.id &&
    h.instance === selectedAlert.value!.instance
  ).sort((a, b) => {
    // Sort by startsAt descending (most recent first)
    return b.startsAt.localeCompare(a.startsAt)
  })
})

// --- Actions ---
const showDetail = (item: AlertHistory) => {
  selectedAlert.value = item
  drawerVisible.value = true
}

const handleAcknowledge = async (item: AlertHistory) => {
  try {
    await acknowledgeAlert(item.id, 'admin确认')
    ElMessage.success('告警已确认')
    await loadHistory()
  } catch (e) {
    ElMessage.error('确认失败')
  }
}

// --- Export CSV ---
const handleExportCSV = () => {
  const headers = ['ID', '告警名称', '级别', '状态', '实例', '触发值', '开始时间', '结束时间', '持续时间', '处理人', '处理时间', '备注']
  const rows = filteredHistory.value.map(h => [
    h.id,
    h.alertName,
    h.severity,
    h.status,
    h.instance || '',
    h.value,
    h.startsAt,
    h.endsAt || '',
    h.duration,
    h.handledBy || '',
    h.handledAt || '',
    h.remark || ''
  ])

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
  ].join('\n')

  // Use BOM for Excel compatibility with Chinese characters
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `alert_history_${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
  ElMessage.success('已导出CSV文件')
}
</script>
