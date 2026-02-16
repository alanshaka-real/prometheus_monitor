import request from '@/utils/http'

export function fetchPanelTemplates(params?: { category?: string; exporterType?: string; keyword?: string }) {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/panel-templates',
    params
  })
}

export function fetchPanelTemplateTree() {
  return request.get<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/panel-templates/tree'
  })
}

export function fetchPanelTemplateById(id: string) {
  return request.get<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/panel-templates/${id}`
  })
}
