import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { QueryHistory, QueryResult, PromQLTemplate } from '@/types/prometheus'

export const useQueryStore = defineStore('prometheusQuery', () => {
  const queryHistory = ref<QueryHistory[]>([])
  const favorites = ref<QueryHistory[]>([])
  const currentResult = ref<QueryResult | null>(null)
  const promqlTemplates = ref<PromQLTemplate[]>([])
  const currentQuery = ref('')
  const isExecuting = ref(false)

  const recentQueries = computed(() => queryHistory.value.slice(0, 20))
  const templateCategories = computed(() => [...new Set(promqlTemplates.value.map(t => t.category))])

  const setQueryHistory = (data: QueryHistory[]) => { queryHistory.value = data }
  const setFavorites = (data: QueryHistory[]) => { favorites.value = data }
  const setCurrentResult = (result: QueryResult | null) => { currentResult.value = result }
  const setPromQLTemplates = (data: PromQLTemplate[]) => { promqlTemplates.value = data }
  const setCurrentQuery = (query: string) => { currentQuery.value = query }
  const setIsExecuting = (val: boolean) => { isExecuting.value = val }

  const addToHistory = (entry: QueryHistory) => {
    queryHistory.value.unshift(entry)
    if (queryHistory.value.length > 100) queryHistory.value.pop()
  }
  const toggleFavorite = (id: string) => {
    const item = queryHistory.value.find(q => q.id === id)
    if (item) {
      item.favorite = !item.favorite
      if (item.favorite) {
        favorites.value.push(item)
      } else {
        favorites.value = favorites.value.filter(f => f.id !== id)
      }
    }
  }
  const clearHistory = () => { queryHistory.value = [] }

  return {
    queryHistory, favorites, currentResult, promqlTemplates, currentQuery, isExecuting,
    recentQueries, templateCategories,
    setQueryHistory, setFavorites, setCurrentResult, setPromQLTemplates, setCurrentQuery, setIsExecuting,
    addToHistory, toggleFavorite, clearHistory
  }
}, {
  persist: {
    key: 'prometheus-query',
    pick: ['queryHistory', 'favorites']
  }
})
