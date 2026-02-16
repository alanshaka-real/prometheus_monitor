export interface Workspace {
  id: string
  name: string
  description: string
  icon: string
  coverImage: string
  owner: string
  status: 'active' | 'archived'
  createdAt: string
  updatedAt: string
  dashboardCount?: number
}

export interface WorkspaceDashboard {
  id: string
  name: string
  description: string
  tags: string[]
  panelCount: number
  sortOrder: number
  publishedAt: string
  publishedBy: string
}

export interface WorkspaceDetail {
  workspace: Workspace
  dashboards: WorkspaceDashboard[]
  dashboardCount: number
}
