import request from '@/utils/http'
import { withCache } from '@/utils/cache'

const CACHE_TTL_10MIN = 10 * 60 * 1000

export function instantQuery(params: { query: string; time?: number; instanceId?: string }) {
  return request.get<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/query',
    params
  })
}

export function rangeQuery(params: { query: string; start: number; end: number; step: string; instanceId?: string }) {
  return request.get<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/query_range',
    params
  })
}

export function fetchQueryHistory() {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/query/history'
  })
}

export function saveQueryHistory(data: Record<string, any>) {
  return request.post<Api.Prometheus.BaseResponse>({
    url: '/api/prometheus/query/history',
    params: data
  })
}

export function fetchPromQLTemplates() {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/query/templates'
  })
}

export function fetchTemplateTree() {
  return withCache('promql-template-tree', () =>
    request.get<Api.Prometheus.DetailResponse>({
      url: '/api/prometheus/query/templates/tree'
    }),
    CACHE_TTL_10MIN
  )
}

export function fetchExporterInstances(exporterType: string) {
  return request.get<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/query/exporter-instances',
    params: { exporterType }
  })
}

export function fetchMetricNames(instanceId?: string) {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/labels/__name__/values',
    params: instanceId ? { instanceId } : undefined
  })
}

export function fetchLabelValues(label: string, instanceId?: string) {
  return request.get<Api.Prometheus.ListResponse>({
    url: `/api/prometheus/labels/${label}/values`,
    params: instanceId ? { instanceId } : undefined
  })
}
