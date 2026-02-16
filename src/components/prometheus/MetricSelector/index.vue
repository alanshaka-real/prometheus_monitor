<template>
  <div class="metric-selector">
    <el-select v-model="selectedMetric" filterable clearable placeholder="选择指标" size="small" style="width: 280px" @change="handleMetricChange">
      <el-option-group v-for="group in metricGroups" :key="group.label" :label="group.label">
        <el-option v-for="m in group.options" :key="m.name" :label="m.name" :value="m.name">
          <div style="display: flex; justify-content: space-between; align-items: center">
            <span>{{ m.name }}</span>
            <el-tag size="small" type="info">{{ m.type }}</el-tag>
          </div>
        </el-option>
      </el-option-group>
    </el-select>
    <el-select v-if="availableLabels.length" v-model="selectedLabel" placeholder="标签筛选" size="small" clearable style="width: 140px; margin-left: 8px" @change="buildQuery">
      <el-option v-for="label in availableLabels" :key="label" :label="label" :value="label" />
    </el-select>
    <el-input v-if="selectedLabel" v-model="labelValue" placeholder="标签值" size="small" style="width: 140px; margin-left: 8px" clearable @change="buildQuery" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { fetchMetricsMeta } from '@/api/prometheus/datasource'
import type { MetricMeta } from '@/types/prometheus'

const emit = defineEmits<{
  'select': [query: string]
}>()

const metricsData = ref<MetricMeta[]>([])
const selectedMetric = ref('')
const selectedLabel = ref('')
const labelValue = ref('')

onMounted(async () => {
  try {
    const res = await fetchMetricsMeta()
    metricsData.value = (res as any)?.data?.list || []
  } catch {
    // ignore
  }
})

const metricGroups = computed(() => {
  const groups = new Map<string, MetricMeta[]>()
  metricsData.value.forEach(m => {
    const list = groups.get(m.exporter) || []
    list.push(m)
    groups.set(m.exporter, list)
  })
  return Array.from(groups.entries()).map(([label, options]) => ({ label, options }))
})

const availableLabels = computed(() => {
  const metric = metricsData.value.find(m => m.name === selectedMetric.value)
  return metric?.labels || []
})

const handleMetricChange = () => {
  selectedLabel.value = ''
  labelValue.value = ''
  buildQuery()
}

const buildQuery = () => {
  if (!selectedMetric.value) return
  let query = selectedMetric.value
  if (selectedLabel.value && labelValue.value) {
    query += `{${selectedLabel.value}="${labelValue.value}"}`
  }
  emit('select', query)
}
</script>

<style scoped>
.metric-selector {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}
</style>
