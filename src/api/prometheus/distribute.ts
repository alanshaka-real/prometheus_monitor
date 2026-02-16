import request from '@/utils/http'

// ==================== Machine Management ====================

export function fetchDistributeMachines(params?: { status?: string; keyword?: string }) {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/distribute/machines',
    params
  })
}

export function createDistributeMachine(data: Record<string, any>) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/distribute/machines',
    params: data
  })
}

export function updateDistributeMachine(id: string, data: Record<string, any>) {
  return request.put<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/distribute/machines/${id}`,
    params: data
  })
}

export function deleteDistributeMachine(id: string) {
  return request.del<Api.Prometheus.BaseResponse>({
    url: `/api/prometheus/distribute/machines/${id}`
  })
}

export function detectDistributeMachine(id: string) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/distribute/machines/${id}/detect`,
    timeout: 120000
  })
}

export function testMachineConnection(id: string) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/distribute/machines/${id}/test`
  })
}

export function testSshConnection(data: { ip: string; port: number; username: string; password: string }) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/distribute/machines/test',
    params: data
  })
}

export function batchDetectMachines(machineIds: string[]) {
  return request.post<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/distribute/machines/batch-detect',
    params: { machineIds },
    timeout: 300000
  })
}

// ==================== Task Management ====================

export function createDistributeTask(data: Record<string, any>) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/distribute/tasks',
    params: data
  })
}

export function fetchDistributeTasks(params?: { status?: string }) {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/distribute/tasks',
    params
  })
}

export function fetchDistributeTask(id: string) {
  return request.get<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/distribute/tasks/${id}`
  })
}

export function fetchDistributeTaskDetails(taskId: string) {
  return request.get<Api.Prometheus.ListResponse>({
    url: `/api/prometheus/distribute/tasks/${taskId}/details`
  })
}

export function cancelDistributeTask(id: string) {
  return request.post<Api.Prometheus.BaseResponse>({
    url: `/api/prometheus/distribute/tasks/${id}/cancel`
  })
}

export function retryDistributeTaskDetail(taskId: string, detailId: string) {
  return request.post<Api.Prometheus.BaseResponse>({
    url: `/api/prometheus/distribute/tasks/${taskId}/details/${detailId}/retry`
  })
}

// ==================== Software Management ====================

export function fetchDistributeSoftware(params?: { name?: string; osType?: string; osArch?: string }) {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/distribute/software',
    params
  })
}

export function scanDistributeSoftware() {
  return request.post<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/distribute/software/scan'
  })
}

export function downloadLatestSoftware(components?: string[]) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/distribute/software/download',
    params: { components },
    timeout: 600000
  })
}

export function getDownloadStatus(downloadId: string) {
  return request.get<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/distribute/software/download/${downloadId}`
  })
}

export function uploadSoftwarePackage(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return request.post<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/distribute/software/upload',
    data: formData,
    timeout: 600000
  })
}

// ==================== Prometheus Config ====================

export function validatePrometheusConfig(data: Record<string, any>) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/distribute/prometheus/validate-config',
    params: data
  })
}
