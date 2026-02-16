export interface Cluster {
  id: string
  name: string
  description: string
  region: string
  nodes: ClusterNode[]
  prometheusUrl: string
  instanceId?: string
  status: 'healthy' | 'warning' | 'critical' | 'offline'
  createdAt: string
}

export interface ClusterNode {
  id: string
  hostname: string
  ip: string
  role: 'master' | 'worker' | 'edge'
  cpu: ResourceUsage
  memory: ResourceUsage
  disk: ResourceUsage
  network: NetworkUsage
  status: 'online' | 'offline' | 'maintenance'
  os: string
  kernel: string
  uptime: string
  labels: Record<string, string>
  clusterId: string
}

export interface ResourceUsage {
  total: number
  used: number
  percent: number
  unit: string
}

export interface NetworkUsage {
  rxBytes: number
  txBytes: number
  rxRate: number
  txRate: number
}

export interface TopologyData {
  nodes: TopologyNode[]
  edges: TopologyEdge[]
}

export interface TopologyNode {
  id: string
  name: string
  type: 'cluster' | 'node' | 'service' | 'prometheus' | 'alertmanager'
  status: string
  x?: number
  y?: number
  metrics?: Record<string, number>
}

export interface TopologyEdge {
  source: string
  target: string
  label?: string
  status?: string
}

export interface HealthScore {
  total: number
  categories: HealthCategory[]
  trend: { time: string; score: number }[]
}

export interface HealthCategory {
  name: string
  score: number
  weight: number
  items: { name: string; score: number; status: string }[]
}

export interface ClusterForm {
  name: string
  description: string
  region: string
  instanceId: string
}

export interface DiscoveredNode {
  instance: string
  ip: string
  hostname: string
  job: string
  status: string
  labels: Record<string, string>
  alreadyRegistered: boolean
}
