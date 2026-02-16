export interface PanelTemplate {
  id: string
  name: string
  description: string
  category: string
  subCategory: string
  exporterType: string
  chartType: 'line' | 'bar' | 'gauge' | 'stat' | 'table' | 'pie' | 'heatmap' | 'text'
  promql: string
  unit: string
  unitFormat: string
  defaultWidth: number
  defaultHeight: number
  thresholds: PanelThreshold[]
  options: Record<string, any>
  tags: string[]
  sortOrder: number
  createdAt: string
}

export interface PanelThreshold {
  value: number
  color: string
  label: string
}

export interface PanelCategoryTreeNode {
  label: string
  exporterType: string
  count: number
  children?: PanelSubCategoryNode[]
  panels?: PanelTemplate[]
}

export interface PanelSubCategoryNode {
  label: string
  count: number
  panels: PanelTemplate[]
}
