export interface PromQLQuery {
  query: string
  time?: number
  start?: number
  end?: number
  step?: string
  instanceId?: string
}

/** Prometheus instant query result (vector/scalar) */
export interface PrometheusInstantResult {
  status: 'success' | 'error'
  data: {
    resultType: 'vector' | 'scalar' | 'string'
    result: PrometheusVectorItem[]
  }
  errorType?: string
  error?: string
}

/** Prometheus range query result (matrix) */
export interface PrometheusRangeResult {
  status: 'success' | 'error'
  data: {
    resultType: 'matrix'
    result: PrometheusMatrixItem[]
  }
  errorType?: string
  error?: string
}

/** Vector result item (instant query) */
export interface PrometheusVectorItem {
  metric: Record<string, string>
  value: [number, string]
}

/** Matrix result item (range query) */
export interface PrometheusMatrixItem {
  metric: Record<string, string>
  values: [number, string][]
}

/** Union of instant and range query results */
export type PrometheusQueryResult = PrometheusInstantResult | PrometheusRangeResult

/** Legacy alias for backward compatibility */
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

/** Prometheus metadata for a metric */
export interface PrometheusMetricMetadata {
  type: 'counter' | 'gauge' | 'histogram' | 'summary' | 'untyped'
  help: string
  unit: string
}

/** Prometheus series labels */
export interface PrometheusSeriesLabels {
  [key: string]: string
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
