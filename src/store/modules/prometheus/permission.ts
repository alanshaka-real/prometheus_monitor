import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User, Role, AuditLog } from '@/types/prometheus'

export const usePermissionStore = defineStore('prometheusPermission', () => {
  const users = ref<User[]>([])
  const roles = ref<Role[]>([])
  const auditLogs = ref<AuditLog[]>([])
  const loading = ref(false)

  const activeUsers = computed(() => users.value.filter(u => u.status === 'active'))
  const builtInRoles = computed(() => roles.value.filter(r => r.builtIn))

  const setUsers = (data: User[]) => { users.value = data }
  const setRoles = (data: Role[]) => { roles.value = data }
  const setAuditLogs = (data: AuditLog[]) => { auditLogs.value = data }
  const setLoading = (val: boolean) => { loading.value = val }

  const addUser = (user: User) => { users.value.push(user) }
  const updateUser = (id: string, data: Partial<User>) => {
    const idx = users.value.findIndex(u => u.id === id)
    if (idx !== -1) users.value[idx] = { ...users.value[idx], ...data }
  }
  const removeUser = (id: string) => { users.value = users.value.filter(u => u.id !== id) }

  const addRole = (role: Role) => { roles.value.push(role) }
  const updateRole = (id: string, data: Partial<Role>) => {
    const idx = roles.value.findIndex(r => r.id === id)
    if (idx !== -1) roles.value[idx] = { ...roles.value[idx], ...data }
  }
  const removeRole = (id: string) => { roles.value = roles.value.filter(r => r.id !== id) }

  return {
    users, roles, auditLogs, loading,
    activeUsers, builtInRoles,
    setUsers, setRoles, setAuditLogs, setLoading,
    addUser, updateUser, removeUser,
    addRole, updateRole, removeRole
  }
})
