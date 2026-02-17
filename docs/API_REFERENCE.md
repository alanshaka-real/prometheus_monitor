# Frontend API Reference / 前端 API 接口参考

> Prometheus 集群监控管理平台 — 前端 API 模块文档

本文档详细记录前端所有 API 模块的函数签名、参数、返回类型和使用示例。

## 目录

- [通用约定](#通用约定)
- [auth — 认证 API](#auth--认证-api)
- [system-manage — 系统管理 API](#system-manage--系统管理-api)
- [prometheus/datasource — 数据源 API](#prometheusdatasource--数据源-api)
- [prometheus/dashboard — 仪表盘 API](#prometheusdashboard--仪表盘-api)
- [prometheus/query — 指标查询 API](#prometheusquery--指标查询-api)
- [prometheus/alert — 告警管理 API](#prometheusalert--告警管理-api)
- [prometheus/cluster — 集群管理 API](#prometheuscluster--集群管理-api)
- [prometheus/distribute — 分发部署 API](#prometheusdistribute--分发部署-api)
- [prometheus/permission — 权限管理 API](#prometheuspermission--权限管理-api)
- [prometheus/settings — 系统设置 API](#prometheussettings--系统设置-api)
- [prometheus/workspace — 工作台 API](#prometheusworkspace--工作台-api)
- [prometheus/notification — 通知中心 API](#prometheusnotification--通知中心-api)
- [prometheus/chat — 即时通讯 API](#prometheuschat--即时通讯-api)
- [prometheus/panel — 面板模板 API](#prometheuspanel--面板模板-api)

---

## 通用约定

### 响应格式

所有 API 均返回统一的 `BaseResponse` 结构：

```typescript
interface BaseResponse<T = any> {
  code: number     // 200=成功, 401=未授权, 403=无权限, 500=服务器错误
  msg: string      // 提示消息
  data: T          // 业务数据
}
```

### 泛型类型

```typescript
// 列表响应
type Api.Prometheus.ListResponse = BaseResponse<{
  list: any[]
  total: number
}>

// 详情响应
type Api.Prometheus.DetailResponse = BaseResponse<any>

// 基础响应 (无 data 或简单 data)
type Api.Prometheus.BaseResponse = BaseResponse<void>
```

### HTTP 工具自动解包

前端 HTTP 工具返回的是 `BaseResponse` 整体对象。组件中可直接访问 `res.data`：

```typescript
const res = await fetchInstances()
// res = { code: 200, msg: 'success', data: { list: [...], total: 10 } }
const list = res.data.list
```

### 认证

所有 API 请求（除 `login`）自动在 `Authorization` header 中携带 JWT Token。

---

## auth -- 认证 API

> **文件**: `src/api/auth.ts`

### fetchLogin

用户登录。

```typescript
function fetchLogin(params: Api.Auth.LoginParams): Promise<Api.Auth.LoginResponse>
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `params.username` | `string` | 是 | 用户名 |
| `params.password` | `string` | 是 | 密码 |

**请求**: `POST /api/auth/login`

**示例**:
```typescript
import { fetchLogin } from '@/api/auth'

const res = await fetchLogin({ username: 'admin', password: '123456' })
// res.data = { token: 'eyJ...', refreshToken: '...', userInfo: {...} }
```

---

### fetchGetUserInfo

获取当前登录用户信息。

```typescript
function fetchGetUserInfo(): Promise<Api.Auth.UserInfo>
```

**请求**: `GET /api/prometheus/user/info`

**返回**: 用户信息对象（`userId`, `username`, `nickname`, `email`, `roles`, `avatar` 等）。

**示例**:
```typescript
import { fetchGetUserInfo } from '@/api/auth'

const userInfo = await fetchGetUserInfo()
// userInfo = { userId: 1, username: 'admin', roles: ['R_SUPER'], ... }
```

---

### updateUserProfile

更新个人资料。

```typescript
function updateUserProfile(data: Record<string, any>): Promise<Api.Auth.UserInfo>
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `data.nickname` | `string` | 否 | 昵称 |
| `data.email` | `string` | 否 | 邮箱 |
| `data.avatar` | `string` | 否 | 头像 URL |

**请求**: `PUT /api/prometheus/user/profile`

---

### changePassword

修改密码。

```typescript
function changePassword(data: {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}): Promise<any>
```

**请求**: `PUT /api/prometheus/user/password`

---

## system-manage -- 系统管理 API

> **文件**: `src/api/system-manage.ts`

### fetchGetUserList

获取用户列表（分页）。

```typescript
function fetchGetUserList(params: Api.SystemManage.UserSearchParams): Promise<Api.SystemManage.UserList>
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `params.current` | `number` | 否 | 当前页码 |
| `params.size` | `number` | 否 | 每页条数 |
| `params.username` | `string` | 否 | 用户名搜索 |
| `params.status` | `string` | 否 | 状态筛选 |

**请求**: `GET /api/prometheus/users`

---

### fetchCreateUser

创建用户。

```typescript
function fetchCreateUser(data: Record<string, any>): Promise<any>
```

**请求**: `POST /api/prometheus/users`

---

### fetchUpdateUser

更新用户。

```typescript
function fetchUpdateUser(id: string, data: Record<string, any>): Promise<any>
```

**请求**: `PUT /api/prometheus/users/{id}`

---

### fetchDeleteUser

删除用户。

```typescript
function fetchDeleteUser(id: string): Promise<any>
```

**请求**: `DELETE /api/prometheus/users/{id}`

---

### fetchGetRoleList

获取角色列表（分页）。

```typescript
function fetchGetRoleList(params: Api.SystemManage.RoleSearchParams): Promise<Api.SystemManage.RoleList>
```

**请求**: `GET /api/prometheus/roles`

---

### fetchGetMenuList

获取菜单列表（权限树），自动将后端 `PermissionVO` 转换为 `AppRouteRecord` 格式。

```typescript
function fetchGetMenuList(): Promise<AppRouteRecord[]>
```

**请求**: `GET /api/prometheus/permissions`

**说明**: 返回值经过 `transformPermissionsToRoutes()` 转换，将后端权限树映射为前端路由结构。

---

## prometheus/datasource -- 数据源 API

> **文件**: `src/api/prometheus/datasource.ts`

### Prometheus 实例管理

#### fetchInstances

获取 Prometheus 实例列表。

```typescript
function fetchInstances(params?: {
  group?: string
  status?: string
}): Promise<Api.Prometheus.ListResponse>
```

**请求**: `GET /api/prometheus/instances`

**示例**:
```typescript
import { fetchInstances } from '@/api/prometheus/datasource'

const res = await fetchInstances({ status: 'online' })
const instances = res.data.list  // PrometheusInstance[]
```

---

#### fetchInstanceById

获取单个实例详情。

```typescript
function fetchInstanceById(id: string): Promise<Api.Prometheus.DetailResponse>
```

**请求**: `GET /api/prometheus/instances/{id}`

---

#### createInstance

创建 Prometheus 实例。

```typescript
function createInstance(data: Record<string, any>): Promise<Api.Prometheus.DetailResponse>
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `data.name` | `string` | 是 | 实例名称 |
| `data.url` | `string` | 是 | Prometheus URL |
| `data.group` | `string` | 否 | 分组名称 |
| `data.scrapeInterval` | `string` | 否 | 采集间隔 |
| `data.retentionTime` | `string` | 否 | 数据保留时间 |
| `data.machineId` | `string` | 否 | 关联的分发机器 ID |

**请求**: `POST /api/prometheus/instances`

---

#### updateInstance

更新 Prometheus 实例。

```typescript
function updateInstance(id: string, data: Record<string, any>): Promise<Api.Prometheus.DetailResponse>
```

**请求**: `PUT /api/prometheus/instances/{id}`

---

#### deleteInstance

删除 Prometheus 实例。

```typescript
function deleteInstance(id: string): Promise<any>
```

**请求**: `DELETE /api/prometheus/instances/{id}`

---

#### testConnection

测试 Prometheus 实例连接。

```typescript
function testConnection(id: string): Promise<Api.Prometheus.ConnectionTestResponse>
```

**请求**: `POST /api/prometheus/instances/{id}/test`

**返回**: `{ success: boolean, latency: number, version: string, message?: string }`

---

### 实例配置管理

#### getInstanceConfig

获取实例的 Prometheus 配置 (通过 SSH 读取远程 `prometheus.yml`)。

```typescript
function getInstanceConfig(id: string): Promise<Api.Prometheus.DetailResponse>
```

**请求**: `GET /api/prometheus/instances/{id}/config`
**超时**: 60 秒

---

#### pushInstanceConfig

推送 Prometheus 配置到远程服务器 (SSH 写入 + 可选热加载)。

```typescript
function pushInstanceConfig(id: string, config: any): Promise<Api.Prometheus.DetailResponse>
```

**请求**: `POST /api/prometheus/instances/{id}/config/push`
**超时**: 120 秒

---

#### uploadInstanceConfig

上传自定义 YAML 配置文件。

```typescript
function uploadInstanceConfig(id: string, yamlContent: string): Promise<Api.Prometheus.DetailResponse>
```

**请求**: `POST /api/prometheus/instances/{id}/config/upload`
**超时**: 120 秒

---

#### reloadInstance

热加载 Prometheus 配置 (POST `/-/reload`)。

```typescript
function reloadInstance(id: string): Promise<Api.Prometheus.DetailResponse>
```

**请求**: `POST /api/prometheus/instances/{id}/reload`
**超时**: 30 秒

---

#### linkMachine / unlinkMachine

关联/取消关联分发机器。

```typescript
function linkMachine(id: string, machineId: string): Promise<Api.Prometheus.BaseResponse>
function unlinkMachine(id: string): Promise<Api.Prometheus.BaseResponse>
```

**请求**: `POST /api/prometheus/instances/{id}/link-machine` | `POST /api/prometheus/instances/{id}/unlink-machine`

---

### Exporter 管理

#### fetchExporters

获取 Exporter 列表。

```typescript
function fetchExporters(params?: {
  type?: string
  instanceId?: string
}): Promise<Api.Prometheus.ListResponse>
```

**请求**: `GET /api/prometheus/exporters`

---

#### createExporter / updateExporter / deleteExporter

Exporter CRUD 操作。

```typescript
function createExporter(data: Record<string, any>): Promise<Api.Prometheus.DetailResponse>
function updateExporter(id: string, data: Record<string, any>): Promise<Api.Prometheus.DetailResponse>
function deleteExporter(id: string): Promise<any>
```

**请求**: `POST /api/prometheus/exporters` | `PUT /api/prometheus/exporters/{id}` | `DELETE /api/prometheus/exporters/{id}`

---

#### toggleExporter

启动/停止 Exporter。

```typescript
function toggleExporter(id: string, action: 'start' | 'stop'): Promise<Api.Prometheus.BaseResponse>
```

**请求**: `POST /api/prometheus/exporters/{id}/{start|stop}`

---

#### batchCreateExporters

从 Prometheus 实例批量导入 Exporter。

```typescript
function batchCreateExporters(data: {
  instanceId: string
  exporters: Array<{
    type: string
    name: string
    host: string
    port: number
    interval: string
    metricsPath: string
    labels: Record<string, string>
  }>
}): Promise<Api.Prometheus.DetailResponse>
```

**请求**: `POST /api/prometheus/exporters/batch`

---

#### detectExporterServices

检测目标机器上的 Exporter 服务。

```typescript
function detectExporterServices(data: {
  serviceTypes: Record<string, number>
  machineIds?: string[]
}): Promise<Api.Prometheus.DetailResponse>
```

**请求**: `POST /api/prometheus/exporters/detect`
**超时**: 120 秒

---

### Exporter 远程操作

#### linkExporterMachine / unlinkExporterMachine

关联/取消关联 Exporter 与分发机器。

```typescript
function linkExporterMachine(id: string, data: { machineId: string; serviceName?: string }): Promise<Api.Prometheus.BaseResponse>
function unlinkExporterMachine(id: string): Promise<Api.Prometheus.BaseResponse>
```

---

#### restartExporter / checkExporterStatus / batchCheckExporterStatus

远程重启/检查 Exporter 状态。

```typescript
function restartExporter(id: string): Promise<Api.Prometheus.DetailResponse>       // 超时 30s
function checkExporterStatus(id: string): Promise<Api.Prometheus.DetailResponse>   // 超时 30s
function batchCheckExporterStatus(exporterIds: string[]): Promise<Api.Prometheus.DetailResponse>  // 超时 120s
```

---

#### getExporterConfig / updateExporterConfig

获取/更新 Exporter 配置 (CLI 参数、systemd 服务文件)。

```typescript
function getExporterConfig(id: string): Promise<Api.Prometheus.DetailResponse>
function updateExporterConfig(id: string, data: {
  cliFlags?: string
  serviceFileContent?: string
  restartAfterUpdate?: boolean
}): Promise<Api.Prometheus.DetailResponse>
```

---

#### getExporterLogs / getExporterOperationLogs

获取 Exporter 运行日志/操作记录。

```typescript
function getExporterLogs(id: string, params?: { lines?: number; since?: string }): Promise<Api.Prometheus.DetailResponse>
function getExporterOperationLogs(id: string): Promise<Api.Prometheus.ListResponse>
```

---

### 指标元数据

#### fetchMetricsMeta

获取指标元数据列表。

```typescript
function fetchMetricsMeta(params?: {
  name?: string
  type?: string
  exporter?: string
}): Promise<Api.Prometheus.ListResponse>
```

**请求**: `GET /api/prometheus/metrics/metadata`

---

#### toggleMetricFavorite

切换指标收藏状态。

```typescript
function toggleMetricFavorite(id: string): Promise<Api.Prometheus.BaseResponse>
```

**请求**: `POST /api/prometheus/metrics/metadata/{id}/favorite`

---

## prometheus/dashboard -- 仪表盘 API

> **文件**: `src/api/prometheus/dashboard.ts`
> **缓存**: `fetchTemplateTree` 使用 10 分钟缓存

### fetchDashboards

获取仪表盘列表。

```typescript
function fetchDashboards(params?: {
  tag?: string
  keyword?: string
}): Promise<Api.Prometheus.ListResponse>
```

**请求**: `GET /api/prometheus/dashboards`

**示例**:
```typescript
import { fetchDashboards } from '@/api/prometheus/dashboard'

const res = await fetchDashboards({ tag: 'node-exporter' })
const dashboards = res.data.list  // Dashboard[]
```

---

### fetchDashboardById

获取仪表盘详情（含面板配置）。

```typescript
function fetchDashboardById(id: string): Promise<Api.Prometheus.DetailResponse>
```

**请求**: `GET /api/prometheus/dashboards/{id}`

---

### createDashboard / updateDashboard / deleteDashboard

仪表盘 CRUD 操作。

```typescript
function createDashboard(data: Record<string, any>): Promise<Api.Prometheus.DetailResponse>
function updateDashboard(id: string, data: Record<string, any>): Promise<Api.Prometheus.DetailResponse>
function deleteDashboard(id: string): Promise<Api.Prometheus.BaseResponse>
```

---

### fetchTemplates

获取仪表盘模板列表。

```typescript
function fetchTemplates(params?: {
  category?: string
  exporterType?: string
  keyword?: string
}): Promise<Api.Prometheus.ListResponse>
```

**请求**: `GET /api/prometheus/dashboard/templates`

---

### fetchTemplateById

获取单个模板详情。

```typescript
function fetchTemplateById(id: string): Promise<Api.Prometheus.DetailResponse>
```

**请求**: `GET /api/prometheus/dashboard/templates/{id}`

---

### fetchTemplateTree

获取模板树形结构（**10 分钟缓存**）。

```typescript
function fetchTemplateTree(): Promise<Api.Prometheus.DetailResponse>
```

**请求**: `GET /api/prometheus/dashboard/templates/tree`
**缓存 Key**: `dashboard-template-tree`
**缓存 TTL**: 10 分钟

---

### importTemplate

从模板导入创建仪表盘。

```typescript
function importTemplate(templateId: string): Promise<Api.Prometheus.DetailResponse>
```

**请求**: `POST /api/prometheus/dashboard/templates/{templateId}/import`

---

### exportDashboard

导出仪表盘配置 (JSON)。

```typescript
function exportDashboard(id: string): Promise<Api.Prometheus.DetailResponse>
```

**请求**: `GET /api/prometheus/dashboards/{id}/export`

---

## prometheus/query -- 指标查询 API

> **文件**: `src/api/prometheus/query.ts`
> **缓存**: `fetchTemplateTree` 使用 10 分钟缓存

### instantQuery

Prometheus 即时查询。

```typescript
function instantQuery(params: {
  query: string
  time?: number
  instanceId?: string
}): Promise<Api.Prometheus.DetailResponse>
```

**请求**: `GET /api/prometheus/query`

**示例**:
```typescript
import { instantQuery } from '@/api/prometheus/query'

const res = await instantQuery({
  query: 'up{job="node"}',
  instanceId: 'inst-001'
})
// res.data = { resultType: 'vector', result: [{ metric: {...}, value: [ts, val] }] }
```

---

### rangeQuery

Prometheus 范围查询。

```typescript
function rangeQuery(params: {
  query: string
  start: number      // Unix 时间戳 (秒)
  end: number        // Unix 时间戳 (秒)
  step: string       // 步长 (如 '15s', '1m')
  instanceId?: string
}): Promise<Api.Prometheus.DetailResponse>
```

**请求**: `GET /api/prometheus/query_range`

**示例**:
```typescript
import { rangeQuery } from '@/api/prometheus/query'

const now = Math.floor(Date.now() / 1000)
const res = await rangeQuery({
  query: 'rate(node_cpu_seconds_total{mode="idle"}[5m])',
  start: now - 3600,
  end: now,
  step: '15s'
})
// res.data = { resultType: 'matrix', result: [{ metric: {...}, values: [[ts, val], ...] }] }
```

---

### fetchQueryHistory / saveQueryHistory

查询历史管理。

```typescript
function fetchQueryHistory(): Promise<Api.Prometheus.ListResponse>
function saveQueryHistory(data: Record<string, any>): Promise<Api.Prometheus.BaseResponse>
```

**请求**: `GET /api/prometheus/query/history` | `POST /api/prometheus/query/history`

---

### fetchPromQLTemplates

获取 PromQL 模板列表（平铺结构）。

```typescript
function fetchPromQLTemplates(): Promise<Api.Prometheus.ListResponse>
```

**请求**: `GET /api/prometheus/query/templates`

---

### fetchTemplateTree

获取 PromQL 模板树形结构（**10 分钟缓存**）。

```typescript
function fetchTemplateTree(): Promise<Api.Prometheus.DetailResponse>
```

**请求**: `GET /api/prometheus/query/templates/tree`
**缓存 Key**: `promql-template-tree`
**缓存 TTL**: 10 分钟

**返回结构**:
```json
[
  {
    "category": "Node Exporter",
    "exporterType": "node",
    "subCategories": [
      {
        "subCategory": "CPU指标",
        "templates": [
          {
            "id": "tpl-1",
            "name": "CPU 使用率",
            "query": "100 - (avg by(instance) (rate(node_cpu_seconds_total{mode='idle'}[5m])) * 100)",
            "description": "各实例 CPU 使用率百分比",
            "variables": ["instance"],
            "unit": "percent"
          }
        ]
      }
    ]
  }
]
```

---

### fetchExporterInstances

获取指定类型的 Exporter 实例列表（用于模板变量下拉）。

```typescript
function fetchExporterInstances(exporterType: string): Promise<Api.Prometheus.DetailResponse>
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `exporterType` | `string` | 组件类型: `node`/`blackbox`/`process`/`cadvisor`/`mysqld`/`redis`/`nginx`/`custom` |

**请求**: `GET /api/prometheus/query/exporter-instances`

---

### fetchMetricNames / fetchLabelValues

标签值查询。

```typescript
function fetchMetricNames(instanceId?: string): Promise<Api.Prometheus.ListResponse>
function fetchLabelValues(label: string, instanceId?: string): Promise<Api.Prometheus.ListResponse>
```

**请求**: `GET /api/prometheus/labels/__name__/values` | `GET /api/prometheus/labels/{label}/values`

---

## prometheus/alert -- 告警管理 API

> **文件**: `src/api/prometheus/alert.ts`

### 告警规则

```typescript
function fetchAlertRules(params?: { status?: string; severity?: string }): Promise<Api.Prometheus.ListResponse>
function createAlertRule(data: Record<string, any>): Promise<Api.Prometheus.DetailResponse>
function updateAlertRule(id: string, data: Record<string, any>): Promise<Api.Prometheus.DetailResponse>
function deleteAlertRule(id: string): Promise<Api.Prometheus.BaseResponse>
function toggleAlertRule(id: string, status: 'enabled' | 'disabled'): Promise<Api.Prometheus.BaseResponse>
```

**请求路径**: `/api/prometheus/alert/rules`, `/api/prometheus/alert/rules/{id}`, `/api/prometheus/alert/rules/{id}/toggle`

---

### 告警历史

```typescript
function fetchAlertHistory(params?: {
  severity?: string
  startTime?: string
  endTime?: string
}): Promise<Api.Prometheus.ListResponse>

function acknowledgeAlert(id: string, remark: string): Promise<Api.Prometheus.BaseResponse>
```

**请求路径**: `/api/prometheus/alert/history`, `/api/prometheus/alert/history/{id}/acknowledge`

---

### 静默管理

```typescript
function fetchSilences(): Promise<Api.Prometheus.ListResponse>
function createSilence(data: Record<string, any>): Promise<Api.Prometheus.DetailResponse>
function deleteSilence(id: string): Promise<Api.Prometheus.BaseResponse>
```

**请求路径**: `/api/prometheus/alert/silences`

---

### 通知渠道

```typescript
function fetchNotificationChannels(): Promise<Api.Prometheus.ListResponse>
function createNotificationChannel(data: Record<string, any>): Promise<Api.Prometheus.DetailResponse>
function updateNotificationChannel(id: string, data: Record<string, any>): Promise<Api.Prometheus.DetailResponse>
function deleteNotificationChannel(id: string): Promise<Api.Prometheus.BaseResponse>
function testNotificationChannel(id: string): Promise<Api.Prometheus.BaseResponse>
```

**请求路径**: `/api/prometheus/alert/notifications`

---

## prometheus/cluster -- 集群管理 API

> **文件**: `src/api/prometheus/cluster.ts`

### 集群 CRUD

```typescript
function fetchClusters(): Promise<Api.Prometheus.ListResponse>
function fetchClusterById(id: string): Promise<Api.Prometheus.DetailResponse>
function createCluster(data: ClusterForm): Promise<Api.Prometheus.DetailResponse>
function updateCluster(id: string, data: ClusterForm): Promise<Api.Prometheus.DetailResponse>
function deleteCluster(id: string): Promise<any>
```

**类型**:
```typescript
interface ClusterForm {
  name: string
  description?: string
  instanceIds?: string[]
}
```

---

### 节点管理

```typescript
function fetchClusterNodes(clusterId: string): Promise<Api.Prometheus.ListResponse>
function fetchNodeDetail(nodeId: string): Promise<Api.Prometheus.DetailResponse>
function addNode(clusterId: string, data: Record<string, any>): Promise<Api.Prometheus.DetailResponse>
function deleteNode(clusterId: string, nodeId: string): Promise<any>
function discoverNodes(clusterId: string): Promise<Api.Prometheus.DetailResponse>
function syncNodes(clusterId: string): Promise<Api.Prometheus.DetailResponse>
```

---

### 拓扑与健康度

```typescript
function fetchTopology(clusterId?: string): Promise<Api.Prometheus.DetailResponse>
function fetchHealthScore(clusterId?: string): Promise<Api.Prometheus.DetailResponse>
```

**请求**: `GET /api/prometheus/clusters/topology` | `GET /api/prometheus/clusters/health`

---

## prometheus/distribute -- 分发部署 API

> **文件**: `src/api/prometheus/distribute.ts`

### 机器管理

```typescript
function fetchDistributeMachines(params?: { status?: string; keyword?: string }): Promise<Api.Prometheus.ListResponse>
function createDistributeMachine(data: Record<string, any>): Promise<Api.Prometheus.DetailResponse>
function updateDistributeMachine(id: string, data: Record<string, any>): Promise<Api.Prometheus.DetailResponse>
function deleteDistributeMachine(id: string): Promise<Api.Prometheus.BaseResponse>
function detectDistributeMachine(id: string): Promise<Api.Prometheus.DetailResponse>        // 超时 120s
function testMachineConnection(id: string): Promise<Api.Prometheus.DetailResponse>
function testSshConnection(data: { ip: string; port: number; username: string; password: string }): Promise<Api.Prometheus.DetailResponse>
function batchDetectMachines(machineIds: string[]): Promise<Api.Prometheus.ListResponse>    // 超时 300s
```

---

### 任务管理

```typescript
function createDistributeTask(data: Record<string, any>): Promise<Api.Prometheus.DetailResponse>
function fetchDistributeTasks(params?: { status?: string }): Promise<Api.Prometheus.ListResponse>
function fetchDistributeTask(id: string): Promise<Api.Prometheus.DetailResponse>
function fetchDistributeTaskDetails(taskId: string): Promise<Api.Prometheus.ListResponse>
function cancelDistributeTask(id: string): Promise<Api.Prometheus.BaseResponse>
function retryDistributeTaskDetail(taskId: string, detailId: string): Promise<Api.Prometheus.BaseResponse>
```

---

### 软件包管理

```typescript
function fetchDistributeSoftware(params?: { name?: string; osType?: string; osArch?: string }): Promise<Api.Prometheus.ListResponse>
function scanDistributeSoftware(): Promise<Api.Prometheus.DetailResponse>
function downloadLatestSoftware(components?: string[]): Promise<Api.Prometheus.DetailResponse>  // 超时 600s
function getDownloadStatus(downloadId: string): Promise<Api.Prometheus.DetailResponse>
function uploadSoftwarePackage(file: File): Promise<Api.Prometheus.DetailResponse>              // 超时 600s, FormData
```

**示例 (上传)**:
```typescript
import { uploadSoftwarePackage } from '@/api/prometheus/distribute'

const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement
const file = fileInput.files![0]
const res = await uploadSoftwarePackage(file)
```

---

### Prometheus 配置验证

```typescript
function validatePrometheusConfig(data: Record<string, any>): Promise<Api.Prometheus.DetailResponse>
```

**请求**: `POST /api/prometheus/distribute/prometheus/validate-config`

---

## prometheus/permission -- 权限管理 API

> **文件**: `src/api/prometheus/permission.ts`
> **缓存**: `fetchPermissions` 使用 5 分钟缓存

### 角色管理

```typescript
function fetchRoles(params?: { current?: number; size?: number }): Promise<Api.Prometheus.ListResponse>
function createRole(data: Record<string, any>): Promise<Api.Prometheus.DetailResponse>
function updateRole(id: string, data: Record<string, any>): Promise<Api.Prometheus.DetailResponse>
function deleteRole(id: string): Promise<Api.Prometheus.BaseResponse>
```

---

### 权限管理

```typescript
// 带 5 分钟缓存
function fetchPermissions(params?: { current?: number; size?: number }): Promise<Api.Prometheus.ListResponse>
function createPermission(data: Record<string, any>): Promise<Api.Prometheus.DetailResponse>
function updatePermission(id: string, data: Record<string, any>): Promise<Api.Prometheus.DetailResponse>
function deletePermission(id: string): Promise<Api.Prometheus.BaseResponse>
```

**缓存 Key**: `permissions-tree`
**缓存 TTL**: 5 分钟

---

### 审计日志

```typescript
function fetchAuditLogs(params?: {
  userId?: string
  action?: string
  startTime?: string
  endTime?: string
  current?: number
  size?: number
}): Promise<Api.Prometheus.ListResponse>
```

**请求**: `GET /api/prometheus/audit-logs`

---

## prometheus/settings -- 系统设置 API

> **文件**: `src/api/prometheus/settings.ts`

### 全局配置

```typescript
function fetchGlobalSettings(): Promise<Api.Prometheus.DetailResponse>
function updateGlobalSettings(data: Record<string, any>): Promise<Api.Prometheus.BaseResponse>
```

**请求**: `GET /api/prometheus/settings/global` | `PUT /api/prometheus/settings/global`

---

### 系统日志

```typescript
function fetchSystemLogs(params?: {
  level?: string
  startTime?: string
  endTime?: string
  page?: number
  pageSize?: number
}): Promise<Api.Prometheus.ListResponse>

function exportSystemLogs(params?: {
  level?: string
  startTime?: string
  endTime?: string
}): Promise<Blob>

function clearSystemLogs(params?: { before?: string }): Promise<Api.Prometheus.BaseResponse>
```

**请求**: `GET /api/prometheus/settings/logs` | `GET /api/prometheus/settings/logs/export` | `DELETE /api/prometheus/settings/logs`

**示例 (CSV 导出)**:
```typescript
import { exportSystemLogs } from '@/api/prometheus/settings'

const blob = await exportSystemLogs({ level: 'ERROR' })
const url = URL.createObjectURL(blob)
const a = document.createElement('a')
a.href = url
a.download = 'system-logs.csv'
a.click()
URL.revokeObjectURL(url)
```

---

## prometheus/workspace -- 工作台 API

> **文件**: `src/api/prometheus/workspace.ts`

### 工作台 CRUD

```typescript
function fetchWorkspaces(params?: { keyword?: string; status?: string }): Promise<Api.Prometheus.ListResponse>
function fetchWorkspaceDetail(id: string): Promise<Api.Prometheus.DetailResponse>
function createWorkspace(data: Record<string, any>): Promise<Api.Prometheus.DetailResponse>
function updateWorkspace(id: string, data: Record<string, any>): Promise<Api.Prometheus.DetailResponse>
function deleteWorkspace(id: string): Promise<Api.Prometheus.BaseResponse>
```

---

### 工作台仪表盘管理

```typescript
function publishDashboardToWorkspace(workspaceId: string, dashboardId: string): Promise<Api.Prometheus.BaseResponse>
function removeDashboardFromWorkspace(workspaceId: string, dashboardId: string): Promise<Api.Prometheus.BaseResponse>
function updateWorkspaceDashboardSort(workspaceId: string, sortList: {
  dashboardId: string
  sortOrder: number
}[]): Promise<Api.Prometheus.BaseResponse>
```

---

## prometheus/notification -- 通知中心 API

> **文件**: `src/api/prometheus/notification.ts`

```typescript
function fetchNotificationCounts(): Promise<any>
function fetchNotices(params?: { page?: number; pageSize?: number }): Promise<any>
function fetchChatMessageSummaries(): Promise<any>
function fetchPending(params?: { page?: number; pageSize?: number }): Promise<any>
function markNotificationRead(id: string): Promise<any>
function markAllNotificationsRead(category: string): Promise<any>
function handlePending(id: string): Promise<any>
```

**请求路径前缀**: `/api/prometheus/notification`

---

## prometheus/chat -- 即时通讯 API

> **文件**: `src/api/prometheus/chat.ts`

```typescript
function fetchContacts(keyword?: string): Promise<any>
function fetchConversations(): Promise<any>
function createConversation(data: { type: string; name?: string; memberIds: string[] }): Promise<any>
function fetchMessages(conversationId: string, params?: { page?: number; pageSize?: number }): Promise<any>
function sendMessage(conversationId: string, data: { content: string; type?: string }): Promise<any>
function markConversationRead(conversationId: string): Promise<any>
function findPrivateConversation(targetUserId: string): Promise<any>
```

**请求路径前缀**: `/api/prometheus/chat`

---

## prometheus/panel -- 面板模板 API

> **文件**: `src/api/prometheus/panel.ts`

```typescript
function fetchPanelTemplates(params?: {
  category?: string
  exporterType?: string
  keyword?: string
}): Promise<Api.Prometheus.ListResponse>

function fetchPanelTemplateTree(): Promise<Api.Prometheus.DetailResponse>

function fetchPanelTemplateById(id: string): Promise<Api.Prometheus.DetailResponse>
```

**请求路径前缀**: `/api/prometheus/panel-templates`

---

## API 模块统一导出

> **文件**: `src/api/prometheus/index.ts`

```typescript
export * from './datasource'
export * from './dashboard'
export * from './query'
export * from './alert'
export * from './cluster'
export * from './permission'
export * from './settings'
export * from './distribute'
```

**使用方式**:
```typescript
// 从统一入口导入
import { fetchInstances, fetchDashboards, instantQuery } from '@/api/prometheus'

// 或从具体模块导入
import { fetchInstances } from '@/api/prometheus/datasource'
```
