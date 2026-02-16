import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { PrometheusInstance, ExporterConfig, MetricMeta } from '@/types/prometheus'

export const useDatasourceStore = defineStore('prometheusDatasource', () => {
  const instances = ref<PrometheusInstance[]>([])
  const exporters = ref<ExporterConfig[]>([])
  const metricsMeta = ref<MetricMeta[]>([])
  const currentInstance = ref<PrometheusInstance | null>(null)
  const loading = ref(false)

  const onlineInstances = computed(() => instances.value.filter(i => i.status === 'online'))
  const instanceGroups = computed(() => {
    const groups = new Map<string, PrometheusInstance[]>()
    instances.value.forEach(i => {
      const list = groups.get(i.group) || []
      list.push(i)
      groups.set(i.group, list)
    })
    return groups
  })
  const exporterTypes = computed(() => [...new Set(exporters.value.map(e => e.type))])

  const setInstances = (data: PrometheusInstance[]) => { instances.value = data }
  const setExporters = (data: ExporterConfig[]) => { exporters.value = data }
  const setMetricsMeta = (data: MetricMeta[]) => { metricsMeta.value = data }
  const setCurrentInstance = (instance: PrometheusInstance | null) => { currentInstance.value = instance }
  const setLoading = (val: boolean) => { loading.value = val }

  const addInstance = (instance: PrometheusInstance) => { instances.value.push(instance) }
  const updateInstance = (id: string, data: Partial<PrometheusInstance>) => {
    const idx = instances.value.findIndex(i => i.id === id)
    if (idx !== -1) instances.value[idx] = { ...instances.value[idx], ...data }
  }
  const removeInstance = (id: string) => {
    instances.value = instances.value.filter(i => i.id !== id)
  }

  const addExporter = (exporter: ExporterConfig) => { exporters.value.push(exporter) }
  const updateExporter = (id: string, data: Partial<ExporterConfig>) => {
    const idx = exporters.value.findIndex(e => e.id === id)
    if (idx !== -1) exporters.value[idx] = { ...exporters.value[idx], ...data }
  }
  const removeExporter = (id: string) => {
    exporters.value = exporters.value.filter(e => e.id !== id)
  }

  const toggleMetricFavorite = (name: string) => {
    const metric = metricsMeta.value.find(m => m.name === name)
    if (metric) metric.favorite = !metric.favorite
  }

  return {
    instances, exporters, metricsMeta, currentInstance, loading,
    onlineInstances, instanceGroups, exporterTypes,
    setInstances, setExporters, setMetricsMeta, setCurrentInstance, setLoading,
    addInstance, updateInstance, removeInstance,
    addExporter, updateExporter, removeExporter,
    toggleMetricFavorite
  }
})
