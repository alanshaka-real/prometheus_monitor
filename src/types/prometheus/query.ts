export interface PromQLQuery {
  query: string
  time?: number
  start?: number
  end?: number
  step?: string
}

export interface QueryResult {
  status: 'success' | 'error'
  data: {
    resultType: 'vector' | 'matrix' | 'scalar' | 'string'
    result: QueryResultItem[]
  }
  errorType?: string
  error?: string
}

export interface QueryResultItem {
  metric: Record<string, string>
  value?: [number, string]
  values?: [number, string][]
}

export interface QueryHistory {
  id: string
  query: string
  executedAt: string
  duration: number
  resultCount: number
  favorite: boolean
}

export interface PromQLTemplate {
  id: string
  name: string
  category: string
  query: string
  description: string
  variables: string[]
  subCategory: string
  exporterType: string
  unit: string
  unitFormat: UnitFormat
  sortOrder: number
}

export type UnitFormat = 'percent' | 'bytes_iec' | 'duration' | 'number' | 'bps' | 'ops' | 'none'

export interface TemplateTreeNode {
  category: string
  exporterType: string
  subCategories: SubCategoryGroup[]
}

export interface SubCategoryGroup {
  subCategory: string
  templates: TemplateItem[]
}

export interface TemplateItem {
  id: string
  name: string
  query: string
  description: string
  variables: string[]
  unit: string
  unitFormat: UnitFormat
}

export interface ExporterInstance {
  id: string
  name: string
  address: string
  status: string
  labels: Record<string, string>
}
