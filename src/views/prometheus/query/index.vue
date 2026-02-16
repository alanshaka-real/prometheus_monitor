<template>
  <div class="page-container p-4">
    <!-- Prometheus 实例选择 -->
    <el-card shadow="never" class="mb-4">
      <div class="instance-bar">
        <div class="instance-bar__selector">
          <span class="instance-bar__label">Prometheus 实例</span>
          <el-select
            v-model="selectedInstanceId"
            placeholder="选择 Prometheus 实例"
            style="width: 240px"
            :loading="instancesLoading"
            @change="handleInstanceChange"
          >
            <el-option
              v-for="inst in instanceList"
              :key="inst.id"
              :label="inst.name"
              :value="inst.id"
            >
              <div class="flex items-center justify-between w-full">
                <span>{{ inst.name }}</span>
                <div class="flex items-center gap-1 ml-2">
                  <span class="text-xs text-gray-400">{{ inst.url }}</span>
                  <el-tag :type="inst.status === 'online' ? 'success' : 'danger'" size="small" style="margin-left: 4px">
                    {{ inst.status === 'online' ? '在线' : '离线' }}
                  </el-tag>
                </div>
              </div>
            </el-option>
          </el-select>
        </div>
        <div v-if="selectedInstance" class="instance-bar__info">
          <span class="instance-bar__name">{{ selectedInstance.name }}</span>
          <span class="instance-bar__url">{{ selectedInstance.url }}</span>
          <StatusIndicator :status="selectedInstance.status" />
          <el-tag v-if="selectedInstance.version" size="small" type="info">
            v{{ selectedInstance.version }}
          </el-tag>
          <el-tag v-if="selectedInstance.scrapeInterval" size="small">
            {{ selectedInstance.scrapeInterval }}
          </el-tag>
        </div>
        <div v-else class="instance-bar__empty">
          暂无可用实例，请先在数据源管理中添加
        </div>
      </div>
    </el-card>

    <!-- Query Editor Section -->
    <el-card shadow="never" class="mb-4">
      <template #header>
        <span class="font-medium">指标查询</span>
      </template>
      <PromQLEditor
        v-model="currentQuery"
        :executing="isExecuting"
        :history="queryStore.recentQueries"
        @execute="handleExecute"
        @template-apply="handleTemplateApply"
      />
      <div class="mt-3">
        <TimeRangeSelector v-model="timeRange" :auto-refresh="refreshInterval" @refresh="handleRefresh" />
      </div>
    </el-card>

    <!-- Results Section -->
    <el-card v-if="queryResult" shadow="never" class="mb-4">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-medium">查询结果</span>
          <div class="flex items-center gap-2">
            <el-radio-group v-model="resultView" size="small">
              <el-radio-button value="chart">图表</el-radio-button>
              <el-radio-button value="table">表格</el-radio-button>
            </el-radio-group>
            <el-tag size="small" type="info">{{ queryResult.data.result.length }} 条结果</el-tag>
            <el-tag size="small" type="success">{{ queryDuration }}ms</el-tag>
            <el-button size="small" @click="handleExportCSV">
              <el-icon><Download /></el-icon>导出 CSV
            </el-button>
          </div>
        </div>
      </template>

      <!-- Chart View -->
      <MetricChart
        v-if="resultView === 'chart'"
        :type="'line'"
        :data="queryResult"
        :height="350"
        :unit-format="currentUnitFormat"
        :show-legend="true"
      />

      <!-- Table View -->
      <el-table v-else :data="tableData" stripe border max-height="400">
        <el-table-column prop="metric" label="指标" min-width="300">
          <template #default="{ row }">
            <span class="font-mono text-sm">{{ row.metric }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="value" label="值" width="180" />
        <el-table-column prop="timestamp" label="时间" width="200" />
      </el-table>
    </el-card>

    <!-- Empty state -->
    <el-card v-if="!queryResult && !isExecuting" shadow="never">
      <el-empty description="输入 PromQL 表达式并点击执行查询">
        <el-button type="primary" @click="handleExecute(currentQuery || 'up')">执行示例查询</el-button>
      </el-empty>
    </el-card>

    <!-- Query History / Favorites Section -->
    <el-card shadow="never" class="mt-4">
      <template #header>
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <el-radio-group v-model="historyTab" size="small">
              <el-radio-button value="history">查询历史</el-radio-button>
              <el-radio-button value="favorites">收藏夹</el-radio-button>
            </el-radio-group>
          </div>
          <el-button v-if="historyTab === 'history'" size="small" type="danger" link @click="queryStore.clearHistory()">清空</el-button>
        </div>
      </template>

      <!-- History Tab -->
      <template v-if="historyTab === 'history'">
        <div v-if="queryStore.queryHistory.length === 0" class="text-center text-gray-400 py-4">暂无查询历史</div>
        <div
          v-for="item in queryStore.queryHistory"
          :key="item.id"
          class="flex items-center justify-between py-2 border-b border-gray-100 last:border-0 cursor-pointer hover:bg-gray-50 px-2 rounded"
          @click="applyHistoryQuery(item.query)"
        >
          <div>
            <div class="font-mono text-sm truncate" style="max-width: 500px">{{ item.query }}</div>
            <div class="text-xs text-gray-400 mt-1">{{ item.executedAt }} · {{ item.duration }}ms · {{ item.resultCount }} 条</div>
          </div>
          <el-icon
            :color="item.favorite ? '#faad14' : '#ddd'"
            style="cursor: pointer"
            @click.stop="queryStore.toggleFavorite(item.id)"
          >
            <StarFilled />
          </el-icon>
        </div>
      </template>

      <!-- Favorites Tab -->
      <template v-else>
        <div v-if="queryStore.favorites.length === 0" class="text-center text-gray-400 py-4">暂无收藏的查询</div>
        <div
          v-for="item in queryStore.favorites"
          :key="item.id"
          class="flex items-center justify-between py-2 border-b border-gray-100 last:border-0 cursor-pointer hover:bg-gray-50 px-2 rounded"
          @click="applyHistoryQuery(item.query)"
        >
          <div>
            <div class="font-mono text-sm truncate" style="max-width: 500px">{{ item.query }}</div>
            <div class="text-xs text-gray-400 mt-1">{{ item.executedAt }} · {{ item.duration }}ms · {{ item.resultCount }} 条</div>
          </div>
          <el-icon
            color="#faad14"
            style="cursor: pointer"
            @click.stop="queryStore.toggleFavorite(item.id)"
          >
            <StarFilled />
          </el-icon>
        </div>
      </template>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { StarFilled, Download } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PromQLEditor from '@/components/prometheus/PromQLEditor/index.vue'
import MetricChart from '@/components/prometheus/MetricChart/index.vue'
import TimeRangeSelector from '@/components/prometheus/TimeRangeSelector/index.vue'
import StatusIndicator from '@/components/prometheus/StatusIndicator/index.vue'
import { useQueryStore } from '@/store/modules/prometheus/query'
import { rangeQuery } from '@/api/prometheus/query'
import { fetchInstances } from '@/api/prometheus/datasource'
import { formatValue } from '@/utils/unitFormat'
import type { QueryResult, UnitFormat, PrometheusInstance } from '@/types/prometheus'

const STORAGE_KEY = 'prom_query_default_instance'

const queryStore = useQueryStore()

const currentQuery = ref('')
const isExecuting = ref(false)
const queryResult = ref<QueryResult | null>(null)
const queryDuration = ref(0)
const resultView = ref<'chart' | 'table'>('chart')
const refreshInterval = ref(0)
const timeRange = ref({ from: 'now-1h', to: 'now', label: '最近1小时' })
const historyTab = ref<'history' | 'favorites'>('history')
const currentUnitFormat = ref<UnitFormat>('none')
const currentUnit = ref('')

const instanceList = ref<PrometheusInstance[]>([])
const selectedInstanceId = ref('')
const instancesLoading = ref(false)

const selectedInstance = computed(() =>
  instanceList.value.find(i => i.id === selectedInstanceId.value) || null
)

const loadInstances = async () => {
  instancesLoading.value = true
  try {
    const res = await fetchInstances()
    instanceList.value = (res as any)?.data?.list || []
    // Restore from localStorage or auto-select first online instance
    const savedId = localStorage.getItem(STORAGE_KEY)
    if (savedId && instanceList.value.some(i => i.id === savedId)) {
      selectedInstanceId.value = savedId
    } else {
      const onlineInst = instanceList.value.find(i => i.status === 'online')
      if (onlineInst) {
        selectedInstanceId.value = onlineInst.id
        localStorage.setItem(STORAGE_KEY, onlineInst.id)
      }
    }
  } catch (e) {
    // ignore
  } finally {
    instancesLoading.value = false
  }
}

const handleInstanceChange = (id: string) => {
  localStorage.setItem(STORAGE_KEY, id)
  const inst = instanceList.value.find(i => i.id === id)
  if (inst) {
    ElMessage.success(`已切换到: ${inst.name}`)
  }
}

onMounted(() => {
  loadInstances()
})

const tableData = computed(() => {
  if (!queryResult.value) return []
  const result = queryResult.value.data.result
  return result.map((item: any) => {
    const metric = Object.entries(item.metric).map(([k, v]) => `${k}="${v}"`).join(', ')
    if (item.values) {
      const last = item.values[item.values.length - 1]
      const rawVal = parseFloat(last[1])
      return {
        metric: `{${metric}}`,
        value: currentUnitFormat.value !== 'none' ? formatValue(rawVal, currentUnitFormat.value).text : rawVal.toFixed(4),
        timestamp: new Date(last[0] * 1000).toLocaleString()
      }
    }
    const rawVal = parseFloat(item.value[1])
    return {
      metric: `{${metric}}`,
      value: currentUnitFormat.value !== 'none' ? formatValue(rawVal, currentUnitFormat.value).text : rawVal.toFixed(4),
      timestamp: new Date(item.value[0] * 1000).toLocaleString()
    }
  })
})

const parseTimeToUnix = (timeStr: string): number => {
  if (timeStr === 'now') return Math.floor(Date.now() / 1000)
  const match = timeStr.match(/^now-(\d+)([smhd])$/)
  if (match) {
    const val = parseInt(match[1])
    const unit = match[2]
    const seconds = { s: 1, m: 60, h: 3600, d: 86400 }[unit] || 60
    return Math.floor(Date.now() / 1000) - val * seconds
  }
  return Math.floor(Date.now() / 1000)
}

const handleExecute = async (query: string) => {
  if (!query.trim()) return
  currentQuery.value = query
  isExecuting.value = true
  const startTime = Date.now()

  try {
    const start = parseTimeToUnix(timeRange.value.from)
    const end = parseTimeToUnix(timeRange.value.to)
    const duration = end - start
    const step = Math.max(Math.floor(duration / 240), 15) + 's'

    const res = await rangeQuery({ query, start, end, step, instanceId: selectedInstanceId.value || undefined })
    queryResult.value = (res as any)?.data || null
    queryDuration.value = Date.now() - startTime

    queryStore.addToHistory({
      id: `qh-${Date.now()}`,
      query,
      executedAt: new Date().toLocaleString(),
      duration: queryDuration.value,
      resultCount: queryResult.value?.data?.result?.length || 0,
      favorite: false
    })
  } catch (e) {
    queryResult.value = null
    queryDuration.value = Date.now() - startTime
  } finally {
    isExecuting.value = false
  }
}

const handleTemplateApply = (payload: { query: string; unit: string; unitFormat: UnitFormat }) => {
  currentUnitFormat.value = payload.unitFormat
  currentUnit.value = payload.unit
}

const handleRefresh = () => {
  if (currentQuery.value) handleExecute(currentQuery.value)
}

const applyHistoryQuery = (query: string) => {
  currentQuery.value = query
  currentUnitFormat.value = 'none'
  currentUnit.value = ''
  handleExecute(query)
}

const handleExportCSV = () => {
  const rows = tableData.value
  if (rows.length === 0) return
  const headers = ['指标', '值', '时间']
  const csvContent = [
    headers.join(','),
    ...rows.map(row => [
      `"${row.metric}"`,
      `"${row.value}"`,
      `"${row.timestamp}"`
    ].join(','))
  ].join('\n')

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `promql-result-${Date.now()}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
</script>

<style scoped>
.instance-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.instance-bar__selector {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}
.instance-bar__label {
  font-weight: 500;
  font-size: 14px;
  white-space: nowrap;
  color: var(--el-text-color-primary);
}
.instance-bar__info {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.instance-bar__name {
  font-weight: 600;
  font-size: 15px;
  color: var(--el-color-primary);
}
.instance-bar__url {
  font-size: 13px;
  color: var(--el-text-color-secondary);
  font-family: monospace;
}
.instance-bar__empty {
  color: var(--el-text-color-placeholder);
  font-size: 13px;
}
</style>
