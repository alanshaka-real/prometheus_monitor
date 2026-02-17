<template>
  <div class="page-container p-4">
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
      <!-- Overall Score -->
      <el-card shadow="never" class="flex items-center justify-center">
        <div class="text-center">
          <HealthScore :score="healthData.total" :size="200" title="综合健康分" />
          <div class="mt-2 text-sm text-gray-500">综合评估分数</div>
        </div>
      </el-card>

      <!-- Category Scores -->
      <el-card shadow="never" class="col-span-2">
        <template #header><span class="font-medium">分项评分</span></template>
        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <div v-for="cat in healthData.categories" :key="cat.name" class="text-center">
            <HealthScore :score="cat.score" :size="120" :title="cat.name" />
            <div class="text-xs text-gray-400 mt-1">权重: {{ cat.weight }}%</div>
          </div>
        </div>
      </el-card>
    </div>

    <!-- Radar Chart -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
      <el-card shadow="never">
        <template #header><span class="font-medium">多维度评分雷达图</span></template>
        <div ref="radarRef" style="height: 350px"></div>
      </el-card>

      <el-card shadow="never">
        <template #header><span class="font-medium">健康分趋势</span></template>
        <div ref="trendRef" style="height: 350px"></div>
      </el-card>
    </div>

    <!-- Detail Items -->
    <el-card shadow="never">
      <template #header><span class="font-medium">详细评分项</span></template>
      <el-collapse v-model="activeCollapse">
        <el-collapse-item v-for="cat in healthData.categories" :key="cat.name" :title="`${cat.name} (${cat.score}分)`" :name="cat.name">
          <el-table :data="cat.items" stripe size="small">
            <el-table-column prop="name" label="检查项" min-width="200" />
            <el-table-column prop="score" label="分数" width="100">
              <template #default="{ row }">
                <span :style="{ color: row.score >= 90 ? '#52c41a' : row.score >= 70 ? '#faad14' : '#f5222d', fontWeight: 'bold' }">{{ row.score }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag size="small" :type="row.status === 'good' ? 'success' : 'warning'">{{ row.status === 'good' ? '良好' : '注意' }}</el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-collapse-item>
      </el-collapse>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import HealthScore from '@/components/prometheus/HealthScore/index.vue'
import { fetchHealthScore } from '@/api/prometheus/cluster'

const healthData = ref<any>({ total: 0, categories: [], trend: [] })
const loading = ref(false)
const radarRef = ref<HTMLElement>()
const trendRef = ref<HTMLElement>()
const activeCollapse = ref<string[]>([])

const loadHealthData = async () => {
  loading.value = true
  try {
    const res = await fetchHealthScore()
    if (res.data) {
      healthData.value = res.data
    }
  } catch (e) {
    // ignore
  } finally {
    loading.value = false
  }
}

let radarChart: echarts.ECharts | null = null
let trendChart: echarts.ECharts | null = null

const handleRadarResize = () => { radarChart?.resize() }
const handleTrendResize = () => { trendChart?.resize() }

const renderCharts = () => {
  nextTick(() => {
    // Radar chart
    if (radarRef.value) {
      radarChart = echarts.init(radarRef.value)
      radarChart.setOption({
        radar: {
          indicator: healthData.value.categories.map((c: any) => ({ name: c.name, max: 100 })),
          shape: 'circle'
        },
        series: [{
          type: 'radar',
          data: [{
            value: healthData.value.categories.map((c: any) => c.score),
            name: '健康评分',
            areaStyle: { opacity: 0.3 }
          }]
        }],
        tooltip: {}
      })
      window.addEventListener('resize', handleRadarResize)
    }

    // Trend chart
    if (trendRef.value) {
      trendChart = echarts.init(trendRef.value)
      trendChart.setOption({
        tooltip: { trigger: 'axis' },
        grid: { top: 10, right: 16, bottom: 30, left: 40 },
        xAxis: { type: 'category', data: healthData.value.trend.map((t: any) => t.time) },
        yAxis: { type: 'value', min: 60, max: 100, splitLine: { lineStyle: { type: 'dashed' } } },
        series: [{
          type: 'line', data: healthData.value.trend.map((t: any) => t.score),
          smooth: true, areaStyle: { opacity: 0.2 },
          markLine: { data: [{ yAxis: 80, lineStyle: { color: '#faad14', type: 'dashed' }, label: { formatter: '警戒线' } }] }
        }]
      })
      window.addEventListener('resize', handleTrendResize)
    }
  })
}

onMounted(async () => {
  await loadHealthData()
  renderCharts()
})

onUnmounted(() => {
  window.removeEventListener('resize', handleRadarResize)
  window.removeEventListener('resize', handleTrendResize)
  radarChart?.dispose()
  trendChart?.dispose()
  radarChart = null
  trendChart = null
})
</script>
