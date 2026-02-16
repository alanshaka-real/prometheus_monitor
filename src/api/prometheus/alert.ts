import request from '@/utils/http'

export function fetchAlertRules(params?: { status?: string; severity?: string }) {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/alert/rules',
    params
  })
}

export function createAlertRule(data: Record<string, any>) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/alert/rules',
    params: data
  })
}

export function updateAlertRule(id: string, data: Record<string, any>) {
  return request.put<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/alert/rules/${id}`,
    params: data
  })
}

export function deleteAlertRule(id: string) {
  return request.delete<Api.Prometheus.BaseResponse>({
    url: `/api/prometheus/alert/rules/${id}`
  })
}

export function toggleAlertRule(id: string, status: 'enabled' | 'disabled') {
  return request.post<Api.Prometheus.BaseResponse>({
    url: `/api/prometheus/alert/rules/${id}/toggle`,
    params: { status }
  })
}

export function fetchAlertHistory(params?: { severity?: string; startTime?: string; endTime?: string }) {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/alert/history',
    params
  })
}

export function acknowledgeAlert(id: string, remark: string) {
  return request.post<Api.Prometheus.BaseResponse>({
    url: `/api/prometheus/alert/history/${id}/acknowledge`,
    params: { remark }
  })
}

export function fetchSilences() {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/alert/silences'
  })
}

export function createSilence(data: Record<string, any>) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/alert/silences',
    params: data
  })
}

export function deleteSilence(id: string) {
  return request.delete<Api.Prometheus.BaseResponse>({
    url: `/api/prometheus/alert/silences/${id}`
  })
}

export function fetchNotificationChannels() {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/alert/notifications'
  })
}

export function createNotificationChannel(data: Record<string, any>) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/alert/notifications',
    params: data
  })
}

export function updateNotificationChannel(id: string, data: Record<string, any>) {
  return request.put<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/alert/notifications/${id}`,
    params: data
  })
}

export function deleteNotificationChannel(id: string) {
  return request.delete<Api.Prometheus.BaseResponse>({
    url: `/api/prometheus/alert/notifications/${id}`
  })
}

export function testNotificationChannel(id: string) {
  return request.post<Api.Prometheus.BaseResponse>({
    url: `/api/prometheus/alert/notifications/${id}/test`
  })
}
