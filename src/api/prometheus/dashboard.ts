import request from '@/utils/http'
import { withCache } from '@/utils/cache'

const CACHE_TTL_10MIN = 10 * 60 * 1000

export function fetchDashboards(params?: { tag?: string; keyword?: string }) {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/dashboards',
    params
  })
}

export function fetchDashboardById(id: string) {
  return request.get<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/dashboards/${id}`
  })
}

export function createDashboard(data: Record<string, any>) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/dashboards',
    params: data
  })
}

export function updateDashboard(id: string, data: Record<string, any>) {
  return request.put<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/dashboards/${id}`,
    params: data
  })
}

export function deleteDashboard(id: string) {
  return request.delete<Api.Prometheus.BaseResponse>({
    url: `/api/prometheus/dashboards/${id}`
  })
}

export function fetchTemplates(params?: { category?: string; exporterType?: string; keyword?: string }) {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/dashboard/templates',
    params
  })
}

export function fetchTemplateById(id: string) {
  return request.get<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/dashboard/templates/${id}`
  })
}

export function fetchTemplateTree() {
  return withCache('dashboard-template-tree', () =>
    request.get<Api.Prometheus.DetailResponse>({
      url: '/api/prometheus/dashboard/templates/tree'
    }),
    CACHE_TTL_10MIN
  )
}

export function importTemplate(templateId: string) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/dashboard/templates/${templateId}/import`
  })
}

export function exportDashboard(id: string) {
  return request.get<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/dashboards/${id}/export`
  })
}
