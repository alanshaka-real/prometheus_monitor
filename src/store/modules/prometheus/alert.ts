import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { AlertRule, Alert, Silence, NotificationChannel, AlertHistory } from '@/types/prometheus'

export const useAlertStore = defineStore('prometheusAlert', () => {
  const rules = ref<AlertRule[]>([])
  const activeAlerts = ref<Alert[]>([])
  const alertHistory = ref<AlertHistory[]>([])
  const silences = ref<Silence[]>([])
  const notificationChannels = ref<NotificationChannel[]>([])
  const loading = ref(false)

  const firingAlerts = computed(() => activeAlerts.value.filter(a => a.status === 'firing'))
  const alertsByServerity = computed(() => {
    const map = { info: 0, warning: 0, error: 0, critical: 0 }
    firingAlerts.value.forEach(a => { map[a.severity]++ })
    return map
  })
  const enabledRules = computed(() => rules.value.filter(r => r.status === 'enabled'))
  const activeSilences = computed(() => silences.value.filter(s => s.status === 'active'))

  const setRules = (data: AlertRule[]) => { rules.value = data }
  const setActiveAlerts = (data: Alert[]) => { activeAlerts.value = data }
  const setAlertHistory = (data: AlertHistory[]) => { alertHistory.value = data }
  const setSilences = (data: Silence[]) => { silences.value = data }
  const setNotificationChannels = (data: NotificationChannel[]) => { notificationChannels.value = data }
  const setLoading = (val: boolean) => { loading.value = val }

  const addRule = (rule: AlertRule) => { rules.value.push(rule) }
  const updateRule = (id: string, data: Partial<AlertRule>) => {
    const idx = rules.value.findIndex(r => r.id === id)
    if (idx !== -1) rules.value[idx] = { ...rules.value[idx], ...data }
  }
  const removeRule = (id: string) => { rules.value = rules.value.filter(r => r.id !== id) }
  const toggleRule = (id: string) => {
    const rule = rules.value.find(r => r.id === id)
    if (rule) rule.status = rule.status === 'enabled' ? 'disabled' : 'enabled'
  }

  const addSilence = (silence: Silence) => { silences.value.push(silence) }
  const removeSilence = (id: string) => { silences.value = silences.value.filter(s => s.id !== id) }

  const addNotificationChannel = (channel: NotificationChannel) => { notificationChannels.value.push(channel) }
  const updateNotificationChannel = (id: string, data: Partial<NotificationChannel>) => {
    const idx = notificationChannels.value.findIndex(c => c.id === id)
    if (idx !== -1) notificationChannels.value[idx] = { ...notificationChannels.value[idx], ...data }
  }
  const removeNotificationChannel = (id: string) => {
    notificationChannels.value = notificationChannels.value.filter(c => c.id !== id)
  }

  return {
    rules, activeAlerts, alertHistory, silences, notificationChannels, loading,
    firingAlerts, alertsByServerity, enabledRules, activeSilences,
    setRules, setActiveAlerts, setAlertHistory, setSilences, setNotificationChannels, setLoading,
    addRule, updateRule, removeRule, toggleRule,
    addSilence, removeSilence,
    addNotificationChannel, updateNotificationChannel, removeNotificationChannel
  }
})
