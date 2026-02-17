import request from '@/utils/http'
import { withCache } from '@/utils/cache'

const CACHE_TTL_5MIN = 5 * 60 * 1000

export function fetchRoles(params?: { current?: number; size?: number }) {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/roles',
    params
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

export function fetchPermissions(params?: { current?: number; size?: number }) {
  return withCache('permissions-tree', () =>
    request.get<Api.Prometheus.ListResponse>({
      url: '/api/prometheus/permissions',
      params
    }),
    CACHE_TTL_5MIN
  )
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

export function fetchAuditLogs(params?: { userId?: string; action?: string; startTime?: string; endTime?: string; current?: number; size?: number }) {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/audit-logs',
    params
  })
}
