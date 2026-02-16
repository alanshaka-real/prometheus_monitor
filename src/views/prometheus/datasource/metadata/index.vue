<template>
  <div class="page-container p-4">
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center gap-2 mb-4 flex-wrap">
        <el-input v-model="searchKeyword" placeholder="搜索指标名称" clearable style="width: 300px" prefix-icon="Search" />
        <el-select v-model="filterType" placeholder="指标类型" clearable style="width: 140px">
          <el-option label="Counter" value="counter" />
          <el-option label="Gauge" value="gauge" />
          <el-option label="Histogram" value="histogram" />
          <el-option label="Summary" value="summary" />
        </el-select>
        <el-select v-model="filterExporter" placeholder="Exporter" clearable style="width: 140px">
          <el-option v-for="exp in exporterList" :key="exp" :label="exp" :value="exp" />
        </el-select>
        <el-checkbox v-model="showFavoritesOnly">仅收藏</el-checkbox>
      </div>

      <el-table :data="filteredMetrics" stripe border max-height="600" v-loading="loading">
        <el-table-column width="50" align="center">
          <template #default="{ row }">
            <el-icon :color="row.favorite ? '#faad14' : '#ddd'" style="cursor: pointer" @click="toggleFavorite(row)">
              <StarFilled />
            </el-icon>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="指标名称" min-width="280">
          <template #default="{ row }">
            <span class="font-mono text-sm font-medium" style="color: var(--el-color-primary)">{{ row.name }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="type" label="类型" width="120">
          <template #default="{ row }">
            <el-tag size="small" :type="typeTagMap[row.type] || 'info'">{{ row.type }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="exporter" label="Exporter" width="120" />
        <el-table-column prop="help" label="说明" min-width="250" show-overflow-tooltip />
        <el-table-column label="标签" min-width="200">
          <template #default="{ row }">
            <el-tag v-for="label in row.labels.slice(0, 3)" :key="label" size="small" class="mr-1 mb-1">{{ label }}</el-tag>
            <el-tag v-if="row.labels.length > 3" size="small" type="info">+{{ row.labels.length - 3 }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" link @click="showDetail(row)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-drawer v-model="drawerVisible" title="指标详情" size="400px">
      <template v-if="selectedMetric">
        <el-descriptions :column="1" border>
          <el-descriptions-item label="指标名称">
            <span class="font-mono">{{ selectedMetric.name }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="类型">
            <el-tag size="small">{{ selectedMetric.type }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="Exporter">{{ selectedMetric.exporter }}</el-descriptions-item>
          <el-descriptions-item label="单位">{{ selectedMetric.unit || '无' }}</el-descriptions-item>
          <el-descriptions-item label="说明">{{ selectedMetric.help }}</el-descriptions-item>
          <el-descriptions-item label="标签">
            <el-tag v-for="label in selectedMetric.labels" :key="label" size="small" class="mr-1 mb-1">{{ label }}</el-tag>
          </el-descriptions-item>
        </el-descriptions>
      </template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { StarFilled } from '@element-plus/icons-vue'
import { fetchMetricsMeta, toggleMetricFavorite } from '@/api/prometheus/datasource'
import type { MetricMeta } from '@/types/prometheus'

const metrics = ref<MetricMeta[]>([])
const loading = ref(false)
const searchKeyword = ref('')
const filterType = ref('')
const filterExporter = ref('')
const showFavoritesOnly = ref(false)
const drawerVisible = ref(false)
const selectedMetric = ref<MetricMeta | null>(null)

const typeTagMap: Record<string, string> = { counter: 'success', gauge: 'primary', histogram: 'warning', summary: 'danger' }
const exporterList = computed(() => [...new Set(metrics.value.map(m => m.exporter))])

const loadMetrics = async () => {
  loading.value = true
  try {
    const res = await fetchMetricsMeta()
    metrics.value = (res as any)?.data?.list || []
  } finally {
    loading.value = false
  }
}

onMounted(() => { loadMetrics() })

const filteredMetrics = computed(() => {
  return metrics.value.filter(m => {
    if (searchKeyword.value && !m.name.toLowerCase().includes(searchKeyword.value.toLowerCase())) return false
    if (filterType.value && m.type !== filterType.value) return false
    if (filterExporter.value && m.exporter !== filterExporter.value) return false
    if (showFavoritesOnly.value && !m.favorite) return false
    return true
  })
})

const toggleFavorite = async (metric: MetricMeta) => {
  await toggleMetricFavorite(metric.id)
  await loadMetrics()
}
const showDetail = (metric: MetricMeta) => { selectedMetric.value = metric; drawerVisible.value = true }
</script>
