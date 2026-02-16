export interface Dashboard {
  id: string
  name: string
  description: string
  panels: Panel[]
  timeRange: TimeRange
  refreshInterval: number
  tags: string[]
  folderId: string
  createdBy: string
  createdAt: string
  updatedAt: string
  favorite: boolean
}

export interface Panel {
  id: string
  title: string
  type: 'line' | 'bar' | 'gauge' | 'stat' | 'table' | 'pie' | 'heatmap' | 'text'
  promql: string
  position: { x: number; y: number }
  size: { w: number; h: number }
  thresholds: Threshold[]
  options: PanelOptions
  legendFormat: string
}

export interface PanelOptions {
  unit: string
  decimals: number
  colorMode: 'fixed' | 'thresholds'
  fillOpacity: number
  showLegend: boolean
  stackMode: 'none' | 'normal' | 'percent'
}

export interface Threshold {
  value: number
  color: string
  label: string
}

export interface TimeRange {
  from: string
  to: string
  label: string
}

export interface DashboardTemplate {
  id: string
  name: string
  category: string
  subCategory: string
  exporterType: string
  description: string
  panels: Panel[]
  thumbnail: string
  tags: string[]
  version: string
  panelCount: number
  panelTemplateIds: string[]
}

export interface TemplateCategoryTreeNode {
  label: string
  count: number
  children?: TemplateCategoryTreeNode[]
}
