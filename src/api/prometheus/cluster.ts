import request from '@/utils/http'
import type { ClusterForm } from '@/types/prometheus/cluster'

export function fetchClusters() {
  return request.get<Api.Prometheus.ListResponse>({
    url: '/api/prometheus/clusters'
  })
}

export function fetchClusterById(id: string) {
  return request.get<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/clusters/${id}`
  })
}

export function fetchClusterNodes(clusterId: string) {
  return request.get<Api.Prometheus.ListResponse>({
    url: `/api/prometheus/clusters/${clusterId}/nodes`
  })
}

export function fetchNodeDetail(nodeId: string) {
  return request.get<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/nodes/${nodeId}`
  })
}

export function fetchTopology(clusterId?: string) {
  return request.get<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/clusters/topology',
    params: clusterId ? { clusterId } : undefined
  })
}

export function fetchHealthScore(clusterId?: string) {
  return request.get<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/clusters/health',
    params: clusterId ? { clusterId } : undefined
  })
}

export function createCluster(data: ClusterForm) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: '/api/prometheus/clusters',
    params: data
  })
}

export function updateCluster(id: string, data: ClusterForm) {
  return request.put<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/clusters/${id}`,
    params: data
  })
}

export function deleteCluster(id: string) {
  return request.del({
    url: `/api/prometheus/clusters/${id}`
  })
}

export function addNode(clusterId: string, data: Record<string, any>) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/clusters/${clusterId}/nodes`,
    params: data
  })
}

export function deleteNode(clusterId: string, nodeId: string) {
  return request.del({
    url: `/api/prometheus/clusters/${clusterId}/nodes/${nodeId}`
  })
}

export function discoverNodes(clusterId: string) {
  return request.get<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/clusters/${clusterId}/discover`
  })
}

export function syncNodes(clusterId: string) {
  return request.post<Api.Prometheus.DetailResponse>({
    url: `/api/prometheus/clusters/${clusterId}/sync`
  })
}
