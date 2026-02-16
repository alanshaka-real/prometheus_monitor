import request from '@/utils/http'

export function fetchGlobalSettings() {
  return request.get<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/settings/global'
  })
}

export function updateGlobalSettings(data: Record<string, any>) {
  return request.put<Api.Prometheus.BaseResponse>({
    url: '/api/prometheus/settings/global',
    params: data
  })
}

export function fetchSystemLogs(params?: { level?: string; startTime?: string; endTime?: string; page?: number; pageSize?: number }) {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/settings/logs',
    params
  })
}

export function exportSystemLogs(params?: { level?: string; startTime?: string; endTime?: string }) {
  return request.get<Blob>({
    url: '/api/prometheus/settings/logs/export',
    params
  })
}

export function clearSystemLogs(params?: { before?: string }) {
  return request.delete<Api.Prometheus.BaseResponse>({
    url: '/api/prometheus/settings/logs',
    params
  })
}
