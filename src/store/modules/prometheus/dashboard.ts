import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Dashboard, DashboardTemplate, Panel } from '@/types/prometheus'

export const useDashboardStore = defineStore('prometheusDashboard', () => {
  const dashboards = ref<Dashboard[]>([])
  const templates = ref<DashboardTemplate[]>([])
  const currentDashboard = ref<Dashboard | null>(null)
  const editingPanels = ref<Panel[]>([])
  const loading = ref(false)

  const favoriteDashboards = computed(() => dashboards.value.filter(d => d.favorite))
  const dashboardTags = computed(() => [...new Set(dashboards.value.flatMap(d => d.tags))])
  const templateCategories = computed(() => [...new Set(templates.value.map(t => t.category))])

  const setDashboards = (data: Dashboard[]) => { dashboards.value = data }
  const setTemplates = (data: DashboardTemplate[]) => { templates.value = data }
  const setCurrentDashboard = (dashboard: Dashboard | null) => {
    currentDashboard.value = dashboard
    editingPanels.value = dashboard ? [...dashboard.panels] : []
  }
  const setLoading = (val: boolean) => { loading.value = val }

  const addDashboard = (dashboard: Dashboard) => { dashboards.value.push(dashboard) }
  const updateDashboard = (id: string, data: Partial<Dashboard>) => {
    const idx = dashboards.value.findIndex(d => d.id === id)
    if (idx !== -1) dashboards.value[idx] = { ...dashboards.value[idx], ...data }
  }
  const removeDashboard = (id: string) => {
    dashboards.value = dashboards.value.filter(d => d.id !== id)
  }
  const toggleFavorite = (id: string) => {
    const d = dashboards.value.find(d => d.id === id)
    if (d) d.favorite = !d.favorite
  }

  const addPanel = (panel: Panel) => { editingPanels.value.push(panel) }
  const updatePanel = (id: string, data: Partial<Panel>) => {
    const idx = editingPanels.value.findIndex(p => p.id === id)
    if (idx !== -1) editingPanels.value[idx] = { ...editingPanels.value[idx], ...data }
  }
  const removePanel = (id: string) => {
    editingPanels.value = editingPanels.value.filter(p => p.id !== id)
  }
  const savePanelLayout = () => {
    if (currentDashboard.value) {
      currentDashboard.value.panels = [...editingPanels.value]
    }
  }

  return {
    dashboards, templates, currentDashboard, editingPanels, loading,
    favoriteDashboards, dashboardTags, templateCategories,
    setDashboards, setTemplates, setCurrentDashboard, setLoading,
    addDashboard, updateDashboard, removeDashboard, toggleFavorite,
    addPanel, updatePanel, removePanel, savePanelLayout
  }
})
