import request from '@/utils/http'

export function fetchInstances(params?: { group?: string; status?: string }) {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/instances',
    params
  })
}

export function fetchInstanceById(id: string) {
  return request.get<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/instances/${id}`
  })
}

export function createInstance(data: Record<string, any>) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/instances',
    params: data
  })
}

export function updateInstance(id: string, data: Record<string, any>) {
  return request.put<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/instances/${id}`,
    params: data
  })
}

export function deleteInstance(id: string) {
  return request.del({
    url: `/api/prometheus/instances/${id}`
  })
}

export function testConnection(id: string) {
  return request.post<Api.Prometheus.ConnectionTestResponse>({
    url: `/api/prometheus/instances/${id}/test`
  })
}

export function fetchExporters(params?: { type?: string; instanceId?: string }) {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/exporters',
    params
  })
}

export function createExporter(data: Record<string, any>) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/exporters',
    params: data
  })
}

export function updateExporter(id: string, data: Record<string, any>) {
  return request.put<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/exporters/${id}`,
    params: data
  })
}

export function deleteExporter(id: string) {
  return request.del({
    url: `/api/prometheus/exporters/${id}`
  })
}

export function toggleExporter(id: string, action: 'start' | 'stop') {
  return request.post<Api.Prometheus.BaseResponse>({
    url: `/api/prometheus/exporters/${id}/${action}`
  })
}

export function batchCreateExporters(data: {
  instanceId: string
  exporters: Array<{
    type: string; name: string; host: string; port: number;
    interval: string; metricsPath: string; labels: Record<string, string>
  }>
}) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/exporters/batch',
    params: data
  })
}

export function detectExporterServices(data: {
  serviceTypes: Record<string, number>
  machineIds?: string[]
}) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/exporters/detect',
    params: data,
    timeout: 120000
  })
}

export function fetchMetricsMeta(params?: { name?: string; type?: string; exporter?: string }) {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/metrics/metadata',
    params
  })
}

export function toggleMetricFavorite(id: string) {
  return request.post<Api.Prometheus.BaseResponse>({
    url: `/api/prometheus/metrics/metadata/${id}/favorite`
  })
}

// ==================== Instance Config Management ====================

export function getInstanceConfig(id: string) {
  return request.get<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/instances/${id}/config`,
    timeout: 60000
  })
}

export function pushInstanceConfig(id: string, config: any) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/instances/${id}/config/push`,
    params: config,
    timeout: 120000
  })
}

export function uploadInstanceConfig(id: string, yamlContent: string) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/instances/${id}/config/upload`,
    params: { yamlContent },
    timeout: 120000
  })
}

export function reloadInstance(id: string) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/instances/${id}/reload`,
    timeout: 30000
  })
}

export function linkMachine(id: string, machineId: string) {
  return request.post<Api.Prometheus.BaseResponse>({
    url: `/api/prometheus/instances/${id}/link-machine`,
    params: { machineId }
  })
}

export function unlinkMachine(id: string) {
  return request.post<Api.Prometheus.BaseResponse>({
    url: `/api/prometheus/instances/${id}/unlink-machine`
  })
}

// ==================== Exporter Machine & Remote Operations ====================

export function linkExporterMachine(id: string, data: { machineId: string; serviceName?: string }) {
  return request.post<Api.Prometheus.BaseResponse>({
    url: `/api/prometheus/exporters/${id}/link-machine`,
    params: data
  })
}

export function unlinkExporterMachine(id: string) {
  return request.post<Api.Prometheus.BaseResponse>({
    url: `/api/prometheus/exporters/${id}/unlink-machine`
  })
}

export function restartExporter(id: string) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/exporters/${id}/restart`,
    timeout: 30000
  })
}

export function checkExporterStatus(id: string) {
  return request.get<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/exporters/${id}/status`,
    timeout: 30000
  })
}

export function batchCheckExporterStatus(exporterIds: string[]) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/exporters/batch-status',
    params: exporterIds,
    timeout: 120000
  })
}

export function getExporterConfig(id: string) {
  return request.get<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/exporters/${id}/config`,
    timeout: 30000
  })
}

export function updateExporterConfig(id: string, data: { cliFlags?: string; serviceFileContent?: string; restartAfterUpdate?: boolean }) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/exporters/${id}/config`,
    params: data,
    timeout: 60000
  })
}

export function getExporterLogs(id: string, params?: { lines?: number; since?: string }) {
  return request.get<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/exporters/${id}/logs`,
    params,
    timeout: 30000
  })
}

export function getExporterOperationLogs(id: string) {
  return request.get<Api.Prometheus.ListResponse>({
    url: `/api/prometheus/exporters/${id}/operations`
  })
}
