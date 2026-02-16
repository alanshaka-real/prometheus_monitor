import request from '@/utils/http'

export function fetchWorkspaces(params?: { keyword?: string; status?: string }) {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/workspaces',
    params
  })
}

export function fetchWorkspaceDetail(id: string) {
  return request.get<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/workspaces/${id}`
  })
}

export function createWorkspace(data: Record<string, any>) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/workspaces',
    params: data
  })
}

export function updateWorkspace(id: string, data: Record<string, any>) {
  return request.put<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/workspaces/${id}`,
    params: data
  })
}

export function deleteWorkspace(id: string) {
  return request.delete<Api.Prometheus.BaseResponse>({
    url: `/api/prometheus/workspaces/${id}`
  })
}

export function publishDashboardToWorkspace(workspaceId: string, dashboardId: string) {
  return request.post<Api.Prometheus.BaseResponse>({
    url: `/api/prometheus/workspaces/${workspaceId}/dashboards`,
    params: { dashboardId }
  })
}

export function removeDashboardFromWorkspace(workspaceId: string, dashboardId: string) {
  return request.delete<Api.Prometheus.BaseResponse>({
    url: `/api/prometheus/workspaces/${workspaceId}/dashboards/${dashboardId}`
  })
}

export function updateWorkspaceDashboardSort(workspaceId: string, sortList: { dashboardId: string; sortOrder: number }[]) {
  return request.put<Api.Prometheus.BaseResponse>({
    url: `/api/prometheus/workspaces/${workspaceId}/dashboards/sort`,
    params: sortList
  })
}
