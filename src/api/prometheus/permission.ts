import request from '@/utils/http'

export function fetchRoles() {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/roles'
  })
}

export function createRole(data: Record<string, any>) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/roles',
    params: data
  })
}

export function updateRole(id: string, data: Record<string, any>) {
  return request.put<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/roles/${id}`,
    params: data
  })
}

export function deleteRole(id: string) {
  return request.delete<Api.Prometheus.BaseResponse>({
    url: `/api/prometheus/roles/${id}`
  })
}

export function fetchPermissions() {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/permissions'
  })
}

export function createPermission(data: Record<string, any>) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/permissions',
    params: data
  })
}

export function updatePermission(id: string, data: Record<string, any>) {
  return request.put<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/permissions/${id}`,
    params: data
  })
}

export function deletePermission(id: string) {
  return request.delete<Api.Prometheus.BaseResponse>({
    url: `/api/prometheus/permissions/${id}`
  })
}

export function fetchAuditLogs(params?: { userId?: string; action?: string; startTime?: string; endTime?: string }) {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/audit-logs',
    params
  })
}
