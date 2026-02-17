# Frontend Architecture / 前端架构文档

> Prometheus 集群监控管理平台 — 前端架构设计与实现细节

## 目录

- [整体架构](#整体架构)
- [技术栈总览](#技术栈总览)
- [目录结构](#目录结构)
- [Vue 3 Composition API 模式](#vue-3-composition-api-模式)
- [状态管理 (Pinia)](#状态管理-pinia)
- [路由架构](#路由架构)
- [HTTP 层设计](#http-层设计)
- [API 缓存策略](#api-缓存策略)
- [组件层次结构](#组件层次结构)
- [WebSocket 集成](#websocket-集成)
- [主题系统](#主题系统)
- [国际化 (i18n)](#国际化-i18n)
- [构建与优化](#构建与优化)

---

## 整体架构

```
+------------------------------------------------------------------+
|                        Browser / 浏览器                           |
+------------------------------------------------------------------+
|                                                                    |
|  +------------------------------------------------------------+  |
|  |                    Vue 3 Application                        |  |
|  |                                                              |  |
|  |  +--------+  +----------+  +---------+  +---------------+  |  |
|  |  | Views  |  |Components|  | Layouts |  |  Auth Pages   |  |  |
|  |  | (22pg) |  | (12 cmp) |  | (Header |  | (Login/Reg/   |  |  |
|  |  |        |  |          |  |  Sidebar |  |  Forgot)      |  |  |
|  |  |        |  |          |  |  Content)|  |               |  |  |
|  |  +---+----+  +----+-----+  +----+----+  +-------+-------+  |  |
|  |      |             |             |               |           |  |
|  |  +---v-------------v-------------v---------------v--------+  |  |
|  |  |              Vue Router 4 (动态路由注册)                |  |  |
|  |  |   Static Routes | Async Routes | Route Guards          |  |  |
|  |  +---------------------------+----------------------------+  |  |
|  |                              |                               |  |
|  |  +---------------------------v----------------------------+  |  |
|  |  |                    Pinia Store                         |  |  |
|  |  |  user | menu | setting | worktab | prometheus/*        |  |  |
|  |  |  (localStorage 持久化)                                  |  |  |
|  |  +---------------------------+----------------------------+  |  |
|  |                              |                               |  |
|  |  +---------------------------v----------------------------+  |  |
|  |  |                   API Layer                            |  |  |
|  |  |  auth | datasource | dashboard | query | alert |       |  |  |
|  |  |  cluster | distribute | permission | settings |        |  |  |
|  |  |  workspace | notification | chat | panel               |  |  |
|  |  +---------------------------+----------------------------+  |  |
|  |                              |                               |  |
|  |  +---------------------------v----------------------------+  |  |
|  |  |              HTTP Client (Axios)                       |  |  |
|  |  |  Request Interceptor → Token Injection                 |  |  |
|  |  |  Response Interceptor → Auto Refresh / Error Handle    |  |  |
|  |  |  Retry Logic → Exponential Backoff                     |  |  |
|  |  |  API Cache → withCache (Map + TTL)                     |  |  |
|  |  +------+---------------------------+--------------------+  |  |
|  |         |                           |                        |  |
|  +---------|---------------------------|-----------------------+  |
|            |                           |                          |
+------------|---------------------------|-------------------------+
             |                           |
     +-------v-------+          +--------v--------+
     |  REST API      |          |   WebSocket     |
     |  /api/*        |          |   /ws/*         |
     |  Spring Boot   |          |   STOMP/SockJS  |
     |  :8080         |          |   :8080         |
     +---------+------+          +--------+--------+
               |                          |
       +-------v--------------------------v--------+
       |            Spring Boot Backend             |
       |   MyBatis-Plus + MySQL + JWT + SSH         |
       +--------------------------------------------+
```

---

## 技术栈总览

| 类别 | 技术 | 版本 | 用途 |
|------|------|------|------|
| **框架** | Vue 3 | 3.5.x | 响应式 UI 框架 |
| **语言** | TypeScript | 5.6.x | 类型安全 |
| **构建** | Vite | 7.x | 极速 HMR 与构建 |
| **UI** | Element Plus | 2.11.x | 企业级组件库 |
| **CSS** | TailwindCSS | 4.x | 原子化 CSS |
| **样式** | SCSS | 1.81.x | 主题定制与 Mixin |
| **状态** | Pinia | 3.x | 轻量状态管理 |
| **持久化** | pinia-plugin-persistedstate | 4.x | Store 持久化 |
| **路由** | Vue Router | 4.5.x | SPA 路由 |
| **HTTP** | Axios | 1.12.x | HTTP 客户端 |
| **图表** | ECharts | 6.x | 数据可视化 |
| **编辑器** | CodeMirror 6 | 6.x | PromQL 编辑器 |
| **PromQL** | @prometheus-io/codemirror-promql | 0.308.x | PromQL 语法高亮与补全 |
| **国际化** | vue-i18n | 9.14.x | 中英文切换 |
| **时间** | dayjs | 1.11.x | 日期时间处理 |
| **拖拽** | vue-draggable-plus | 0.6.x | 面板拖拽排序 |
| **工具** | @vueuse/core | 13.9.x | Vue 组合式工具函数 |

---

## 目录结构

```
src/
├── api/                          # API 接口层
│   ├── auth.ts                   #   认证 API (login/logout/userInfo)
│   ├── system-manage.ts          #   系统管理 API (users/roles/menus)
│   └── prometheus/               #   Prometheus 业务 API
│       ├── index.ts              #     统一导出
│       ├── alert.ts              #     告警管理 (rules/history/silences/notifications)
│       ├── chat.ts               #     即时通讯 (contacts/conversations/messages)
│       ├── cluster.ts            #     集群管理 (clusters/nodes/topology/health)
│       ├── dashboard.ts          #     仪表盘 (dashboards/templates)
│       ├── datasource.ts         #     数据源 (instances/exporters/metadata/config)
│       ├── distribute.ts         #     分发部署 (machines/tasks/software/config)
│       ├── notification.ts       #     通知中心 (counts/notices/messages/pending)
│       ├── panel.ts              #     面板模板 (panel-templates)
│       ├── permission.ts         #     权限 (roles/permissions/audit-logs)
│       ├── query.ts              #     指标查询 (instant/range/labels/templates)
│       ├── settings.ts           #     系统设置 (global/logs)
│       └── workspace.ts          #     工作台 (workspaces/dashboards)
│
├── assets/                       # 静态资源
│   ├── images/                   #   图片
│   ├── icons/                    #   图标
│   └── styles/                   #   样式
│       ├── core/                 #     核心样式 (tailwind/mixin/theme/el-light)
│       └── index.scss            #     全局样式入口
│
├── components/                   # 公共组件
│   ├── core/                     #   框架核心组件 (layouts/header/sidebar)
│   └── prometheus/               #   Prometheus 业务组件 (12 个)
│       ├── AlertBadge/           #     告警级别/状态徽章
│       ├── ClusterTopology/      #     集群拓扑力导向图
│       ├── DashboardGrid/        #     仪表盘面板网格 (响应式布局)
│       ├── DashboardTemplateWizard/ #  仪表盘模板向导
│       ├── HealthScore/          #     健康分仪表盘 (ECharts Gauge)
│       ├── MetricChart/          #     通用指标图表 (8 种: line/area/bar/gauge/pie/table/text/heatmap)
│       ├── MetricSelector/       #     指标选择器 (按 Exporter 分组)
│       ├── PanelBrowser/         #     面板浏览器
│       ├── PromQLEditor/         #     PromQL 编辑器 (CodeMirror 6 + 语法高亮)
│       │   ├── index.vue         #       主编辑器组件
│       │   └── TemplateBrowser.vue #     模板浏览器
│       ├── StatusIndicator/      #     在线/离线状态指示器
│       └── TimeRangeSelector/    #     时间范围选择器 (相对/绝对时间)
│
├── config/                       # 应用配置
├── directives/                   # 自定义指令
├── enums/                        # 枚举定义
├── hooks/                        # Composition API Hooks
│   ├── core/                     #   核心 Hooks (useCommon 等)
│   ├── useDistributeWebSocket.ts #   分发部署 WebSocket Hook
│   └── useMessageWebSocket.ts    #   消息通知 WebSocket Hook
│
├── locales/                      # 国际化
│   ├── index.ts                  #   vue-i18n 配置与初始化
│   └── langs/                    #   语言包
│       ├── zh.json               #     简体中文
│       └── en.json               #     English
│
├── mock/                         # Mock 数据 (开发/演示用)
│   └── prometheus/               #   各模块 Mock 数据 (7 个文件)
│
├── plugins/                      # Vue 插件
│
├── router/                       # 路由系统
│   ├── index.ts                  #   Router 初始化入口
│   ├── routesAlias.ts            #   路由路径别名常量
│   ├── core/                     #   路由核心模块
│   │   ├── index.ts              #     统一导出
│   │   ├── ComponentLoader.ts    #     异步组件加载器
│   │   ├── IframeRouteManager.ts #     Iframe 路由管理
│   │   ├── MenuProcessor.ts      #     菜单数据处理器
│   │   ├── RoutePermissionValidator.ts # 路由权限校验
│   │   ├── RouteRegistry.ts      #     动态路由注册器
│   │   ├── RouteTransformer.ts   #     路由数据转换器
│   │   └── RouteValidator.ts     #     路由数据校验器
│   ├── guards/                   #   导航守卫
│   │   ├── beforeEach.ts         #     前置守卫 (认证/权限/动态路由)
│   │   └── afterEach.ts          #     后置守卫 (进度条/加载动画)
│   ├── modules/                  #   路由模块
│   │   ├── index.ts              #     模块注册 (prometheusRoutes/distributeRoutes/settingsRoutes)
│   │   ├── prometheus.ts         #     Prometheus 监控路由 (5 个子模块)
│   │   └── system.ts             #     系统设置路由 (含系统管理)
│   └── routes/                   #   路由定义
│       ├── staticRoutes.ts       #     静态路由 (login/exception/result)
│       └── asyncRoutes.ts        #     异步路由入口
│
├── store/                        # Pinia 状态管理
│   ├── index.ts                  #   Store 初始化
│   └── modules/
│       ├── user.ts               #   用户状态 (auth/token/profile)
│       ├── menu.ts               #   菜单状态 (menuList/homePath)
│       ├── setting.ts            #   设置状态 (theme/layout)
│       ├── worktab.ts            #   工作标签页状态
│       ├── table.ts              #   表格配置状态
│       └── prometheus/           #   Prometheus 业务状态
│           ├── index.ts          #     统一导出
│           ├── alert.ts          #     告警状态
│           ├── chat.ts           #     聊天状态
│           ├── cluster.ts        #     集群状态
│           ├── dashboard.ts      #     仪表盘状态
│           ├── datasource.ts     #     数据源状态
│           ├── notification.ts   #     通知状态
│           ├── permission.ts     #     权限状态
│           └── query.ts          #     查询状态
│
├── types/                        # TypeScript 类型定义
│   ├── api/api.d.ts              #   API 通用类型 (Api.Auth/Api.Prometheus/Api.SystemManage)
│   ├── router/index.ts           #   路由类型 (AppRouteRecord)
│   ├── store/index.ts            #   Store 类型
│   ├── import/                   #   自动导入类型声明
│   └── prometheus/               #   Prometheus 业务类型 (7 个文件)
│       ├── datasource.ts         #     数据源类型
│       ├── dashboard.ts          #     仪表盘类型
│       ├── query.ts              #     查询类型
│       ├── alert.ts              #     告警类型
│       ├── cluster.ts            #     集群类型
│       ├── distribute.ts         #     分发类型
│       └── ...                   #     其他
│
├── utils/                        # 工具函数
│   ├── cache.ts                  #   API 缓存 (Map + TTL + withCache)
│   ├── unitFormat.ts             #   指标单位格式化
│   ├── http/                     #   HTTP 模块
│   │   ├── index.ts              #     Axios 封装 (拦截器/重试/Token刷新)
│   │   ├── error.ts              #     错误处理 (HttpError/showError)
│   │   └── status.ts             #     状态码枚举
│   ├── socket/index.ts           #   WebSocket 客户端 (单例/心跳/重连)
│   ├── storage/                  #   存储工具 (localStorage 封装)
│   ├── navigation/               #   导航工具 (跳转/标签页)
│   ├── form/                     #   表单工具 (校验/响应式布局)
│   ├── table/                    #   表格工具 (缓存/配置)
│   ├── ui/                       #   UI 工具 (动画/颜色/Loading)
│   └── sys/                      #   系统工具 (错误处理/控制台/升级检测)
│
└── views/                        # 页面视图
    ├── auth/                     #   认证页面 (login/register/forget-password)
    ├── dashboard/console/        #   控制台首页
    ├── exception/                #   异常页面 (403/404/500)
    ├── index/index.vue           #   主布局容器
    ├── system/                   #   系统管理页面 (user/role/menu/user-center)
    └── prometheus/               #   Prometheus 业务页面
        ├── alert/                #     告警 (rules/history/silence/notification)
        ├── cluster/              #     集群 (manage/topology/nodes/health)
        ├── dashboard/            #     仪表盘 (list/editor/viewer/template/bigscreen)
        ├── datasource/           #     数据源 (instance/exporter/metadata)
        ├── distribute/           #     分发 (machines/deploy/tasks/software)
        ├── query/                #     指标查询
        ├── settings/             #     系统设置 (global/personal/logs/audit)
        └── workbench/            #     工作台 (list/create/detail)
```

---

## Vue 3 Composition API 模式

本项目全面采用 Vue 3 Composition API + `<script setup lang="ts">` 语法。以下是项目中使用的核心模式：

### 1. 组件定义模式

```vue
<template>
  <div v-loading="loading">
    <el-table :data="filteredList">
      <!-- ... -->
    </el-table>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import type { SomeType } from '@/types/prometheus'
import { fetchSomeData } from '@/api/prometheus'

// Props 定义
const props = defineProps<{
  instanceId?: string
  mode: 'edit' | 'view'
}>()

// Emits 定义
const emit = defineEmits<{
  (e: 'update', data: SomeType): void
  (e: 'delete', id: string): void
}>()

// 响应式状态
const loading = ref(false)
const dataList = ref<SomeType[]>([])
const keyword = ref('')

// 计算属性
const filteredList = computed(() =>
  dataList.value.filter(item =>
    item.name.includes(keyword.value)
  )
)

// 生命周期
onMounted(async () => {
  await loadData()
})

// 侦听器
watch(() => props.instanceId, (newId) => {
  if (newId) loadData()
})

// 方法
async function loadData() {
  loading.value = true
  try {
    const res = await fetchSomeData()
    dataList.value = res.list || []
  } finally {
    loading.value = false
  }
}

// 暴露方法给父组件
defineExpose({ refresh: loadData })
</script>
```

### 2. Composable Hook 模式

```typescript
// hooks/useDistributeWebSocket.ts
export function useDistributeWebSocket(taskId: string) {
  const logs = ref<string[]>([])
  const wsClient = ref<WebSocketClient | null>(null)

  function connect() {
    wsClient.value = WebSocketClient.getInstance({
      url: `ws://.../ws/distribute/${taskId}`,
      messageHandler: (event) => {
        logs.value.push(event.data)
      }
    })
    wsClient.value.init()
  }

  function disconnect() {
    wsClient.value?.close()
  }

  onUnmounted(() => disconnect())

  return { logs, connect, disconnect }
}
```

### 3. Store 集成模式

Pinia Store 同样采用 Composition API 风格 (`setup store`)：

```typescript
export const useDashboardStore = defineStore('prometheusDashboard', () => {
  // state
  const dashboards = ref<Dashboard[]>([])
  const currentDashboard = ref<Dashboard | null>(null)

  // getters (computed)
  const favoriteDashboards = computed(() =>
    dashboards.value.filter(d => d.favorite)
  )

  // actions (functions)
  function setDashboards(data: Dashboard[]) {
    dashboards.value = data
  }

  return { dashboards, currentDashboard, favoriteDashboards, setDashboards }
})
```

---

## 状态管理 (Pinia)

### Store 设计原则

1. **单一职责**：每个 Store 管理一个独立的业务域
2. **Composition API 风格**：全部使用 `setup` 函数式定义
3. **持久化**：关键 Store 通过 `pinia-plugin-persistedstate` 持久化到 `localStorage`
4. **跨 Store 协作**：通过 `useXxxStore()` 在 Store 内部互相引用

### Store 架构图

```
                        ┌────────────────┐
                        │   Pinia Root   │
                        └───────┬────────┘
                                │
        ┌───────────────────────┼──────────────────────┐
        │                       │                      │
  ┌─────v──────┐    ┌──────────v─────────┐    ┌──────v───────┐
  │ Core Stores│    │ Prometheus Stores   │    │ UI Stores    │
  │            │    │                     │    │              │
  │ userStore  │    │ datasourceStore     │    │ settingStore │
  │ (persist)  │    │ dashboardStore      │    │ (persist)    │
  │            │    │ queryStore          │    │              │
  │ menuStore  │    │ alertStore          │    │ worktabStore │
  │            │    │ clusterStore        │    │ (persist)    │
  │            │    │ permissionStore     │    │              │
  │            │    │ notificationStore   │    │ tableStore   │
  │            │    │ chatStore           │    │              │
  └────────────┘    └─────────────────────┘    └──────────────┘
```

### 核心 Store 职责

| Store | 持久化 | 职责 |
|-------|--------|------|
| `userStore` | localStorage | 认证状态、Token 管理、用户信息、语言设置、锁屏状态 |
| `menuStore` | - | 菜单列表、首页路径、动态路由移除函数 |
| `settingStore` | localStorage | 主题、布局模式、进度条开关 |
| `worktabStore` | localStorage | 工作标签页列表、keepAlive 排除列表 |
| `dashboardStore` | - | 仪表盘列表、当前仪表盘、编辑中面板、模板列表 |
| `queryStore` | - | 查询历史、PromQL 模板 |
| `alertStore` | - | 告警规则、告警历史、静默列表 |
| `clusterStore` | - | 集群列表、节点列表、拓扑数据、健康评分 |

### 持久化配置

```typescript
export const useUserStore = defineStore('userStore', () => {
  // ...state & actions
}, {
  persist: {
    key: 'user',           // localStorage key
    storage: localStorage  // 存储位置
  }
})
```

---

## 路由架构

### 路由分层

```
Router
├── Static Routes (静态路由 - 无需认证)
│   ├── /login          → Login Page
│   ├── /register       → Register Page
│   ├── /forget         → Forget Password
│   ├── /403            → Forbidden
│   ├── /404            → Not Found
│   └── /500            → Server Error
│
└── Async Routes (动态路由 - 需认证 + 权限)
    ├── /prometheus      → Prometheus 监控 (R_SUPER/R_ADMIN/R_USER)
    │   ├── /datasource  → 数据源管理
    │   │   ├── /instance   → 实例管理
    │   │   ├── /exporter   → Exporter 管理
    │   │   └── /metadata   → 指标元数据
    │   ├── /dashboard   → 可视化仪表盘
    │   │   ├── /list       → 仪表盘列表
    │   │   ├── /editor/:id → 编辑器 (hidden)
    │   │   ├── /viewer/:id → 查看器 (hidden)
    │   │   ├── /template   → 模板库
    │   │   └── /bigscreen  → 大屏监控
    │   ├── /query       → 指标查询
    │   ├── /alert       → 告警管理
    │   │   ├── /rules      → 告警规则
    │   │   ├── /history    → 告警历史
    │   │   ├── /silence    → 静默管理
    │   │   └── /notification → 通知配置
    │   ├── /cluster     → 集群管理
    │   │   ├── /manage     → 集群列表
    │   │   ├── /topology   → 拓扑图
    │   │   ├── /nodes      → 节点监控
    │   │   └── /health     → 健康度
    │   └── /workbench   → 监控工作台
    │       ├── /list       → 项目列表
    │       ├── /create     → 新建 (hidden)
    │       ├── /:id        → 详情 (hidden)
    │       └── /:id/settings → 设置 (hidden)
    │
    ├── /distribute      → Prometheus 分发 (R_SUPER/R_ADMIN)
    │   ├── /machines    → 主机管理
    │   ├── /deploy      → 部署安装
    │   ├── /tasks       → 任务记录
    │   └── /software    → 软件包管理
    │
    └── /settings        → 系统设置 (R_SUPER/R_ADMIN)
        ├── /global      → 全局配置
        ├── /personal    → 个性化设置
        ├── /logs        → 日志管理
        ├── /audit       → 操作审计
        └── /system      → 系统管理
            ├── /user       → 用户管理
            ├── /role       → 角色管理 (R_SUPER)
            ├── /menu       → 菜单管理 (R_SUPER)
            └── /user-center → 个人中心 (hidden)
```

### 导航守卫流程

```
用户点击导航
     │
     v
  beforeEach
     │
     ├─ 未登录?  ────────────> 跳转 /login (携带 redirect)
     │
     ├─ 路由初始化已失败? ──> 直接放行或跳转 /500
     │
     ├─ 动态路由未注册?
     │   │
     │   ├─ 显示 Loading
     │   ├─ 获取用户信息 (GET /api/prometheus/user/info)
     │   ├─ 获取菜单数据 (前端模式: 路由配置 / 后端模式: API)
     │   ├─ 注册动态路由 (RouteRegistry)
     │   ├─ 保存菜单到 menuStore
     │   ├─ 验证目标路径权限 (RoutePermissionValidator)
     │   └─ 重新导航到目标路由
     │
     ├─ 根路径 "/" ?  ──────> 重定向到首页
     │
     ├─ 已匹配路由? ────────> setWorktab + setPageTitle + next()
     │
     └─ 未匹配? ───────────> 跳转 /404
```

### 角色权限控制

路由通过 `meta.roles` 数组控制访问权限：

| 角色 | 标识 | 权限范围 |
|------|------|----------|
| 超级管理员 | `R_SUPER` | 全部功能 |
| 管理员 | `R_ADMIN` | 除菜单管理外的全部功能 |
| 普通用户 | `R_USER` | 仅 Prometheus 监控模块 |

---

## HTTP 层设计

### Axios 封装架构

```
API 调用
  │
  v
api.get / api.post / api.put / api.del
  │
  v
retryRequest (可配置重试)
  │
  v
request (参数规范化)
  │
  ├─ POST/PUT: params → data 自动转换
  │
  v
axiosInstance.request
  │
  v
┌─────────────────────────────────┐
│       Request Interceptor       │
│                                 │
│  1. 从 userStore 获取 Token     │
│  2. 设置 Authorization header   │
│  3. 自动 JSON.stringify data    │
└───────────────┬─────────────────┘
                │
                v
         HTTP Request
                │
                v
┌─────────────────────────────────┐
│      Response Interceptor       │
│                                 │
│  code === 200 → 返回 response   │
│  code === 401 → handleTokenRefresh │
│  其他 → 抛出 HttpError          │
└───────────────┬─────────────────┘
                │
           ┌────┴────┐
           │  401?   │
           └────┬────┘
                │ Yes
                v
┌─────────────────────────────────┐
│      Token Refresh Flow         │
│                                 │
│  1. 检查是否已在刷新中           │
│     ├─ 是 → 加入 subscribers 队列 │
│     └─ 否 → 继续                │
│  2. POST /api/auth/refresh      │
│  3. 成功 → 更新 Token, 通知队列  │
│  4. 失败 → handleUnauthorized    │
│     (防抖3秒, 调用 logOut)       │
│  5. 重试原始请求                 │
└─────────────────────────────────┘
```

### 请求重试策略

```typescript
// 可重试的状态码
[408, 500, 502, 503, 504]

// 重试配置
MAX_RETRIES = 0        // 默认不重试 (可配置)
RETRY_DELAY = 1000     // 重试间隔 1 秒
```

### 超时配置

| 场景 | 超时时间 | 说明 |
|------|----------|------|
| 默认 | 15 秒 | 常规 CRUD 操作 |
| SSH 配置操作 | 30-60 秒 | 远程读取/重启 |
| 检测操作 | 120 秒 | 单机 SSH 检测 |
| 批量检测 | 300 秒 | 多机器批量检测 |
| 文件上传/下载 | 600 秒 | 软件包上传下载 |

### 统一响应格式

```typescript
// 后端统一响应
interface BaseResponse<T = any> {
  code: number     // 200=成功, 401=未授权, ...
  msg: string      // 提示消息
  data: T          // 业务数据
}

// 前端 HTTP 工具已自动解包 res.data.data
// 组件中直接使用: const res = await fetchSomeData()
// res 即为 { code, msg, data } 整体对象
```

---

## API 缓存策略

### 缓存实现

项目使用自研的 `ApiCache` 类实现内存缓存：

```
┌──────────────────────────────────┐
│           ApiCache               │
│                                  │
│  storage: Map<key, CacheEntry>   │
│                                  │
│  CacheEntry {                    │
│    data: any                     │
│    timestamp: number             │
│    ttl: number                   │
│  }                               │
│                                  │
│  自动清理: 每 10 秒扫描过期条目  │
│  默认 TTL: 30 秒                 │
└──────────────────────────────────┘
```

### 缓存的 API

| API | 缓存 Key | TTL | 说明 |
|-----|----------|-----|------|
| `fetchPermissions` | `permissions-tree` | 5 分钟 | 权限树数据变化极少 |
| `fetchTemplateTree` (dashboard) | `dashboard-template-tree` | 10 分钟 | 仪表盘模板树 |
| `fetchTemplateTree` (query) | `promql-template-tree` | 10 分钟 | PromQL 模板树 |

### withCache 工具函数

```typescript
export async function withCache<T>(
  key: string,
  fn: () => Promise<T>,
  ttl?: number
): Promise<T> {
  const cached = apiCache.get(key)
  if (cached !== undefined) return cached as T

  const data = await fn()
  apiCache.set(key, data, ttl)
  return data
}
```

---

## 组件层次结构

### 业务组件依赖图

```
Views (页面)
 │
 ├── Dashboard Viewer ─────┬── DashboardGrid ──── MetricChart (8种图表)
 │                         ├── TimeRangeSelector
 │                         └── DashboardTemplateWizard
 │
 ├── Dashboard Editor ─────┬── DashboardGrid
 │                         ├── PromQLEditor ──── TemplateBrowser
 │                         └── MetricSelector
 │
 ├── Query Page ───────────┬── PromQLEditor ──── TemplateBrowser
 │                         ├── MetricChart
 │                         ├── MetricSelector
 │                         └── TimeRangeSelector
 │
 ├── Alert Rules ──────────── AlertBadge
 ├── Alert History ────────── AlertBadge
 │
 ├── Cluster Topology ─────── ClusterTopology (ECharts force graph)
 ├── Cluster Health ───────── HealthScore (ECharts gauge + radar)
 ├── Cluster Nodes ────────── StatusIndicator
 │
 ├── Instance Management ──── StatusIndicator
 ├── Exporter Management ──── StatusIndicator
 │
 ├── Deploy Wizard ────────┬── PrometheusConfigEditor (7-Tab)
 │                         └── ComponentConfigEditor (Tab式)
 │
 ├── Bigscreen ────────────┬── MetricChart
 │                         └── AlertBadge
 │
 └── Workbench Detail ─────── DashboardGrid ──── MetricChart
```

### 关键组件 API

#### MetricChart

| Prop | 类型 | 说明 |
|------|------|------|
| `type` | `'line' \| 'area' \| 'bar' \| 'gauge' \| 'pie' \| 'table' \| 'text' \| 'heatmap'` | 图表类型 |
| `query` | `string` | PromQL 查询表达式 |
| `timeRange` | `{ start: number; end: number; step: string }` | 时间范围 |
| `thresholds` | `Array<{ value: number; color: string }>` | 阈值标记线 |

#### DashboardGrid

| Prop/Method | 类型 | 说明 |
|-------------|------|------|
| `panels` | `Panel[]` | 面板配置数组 |
| `timeRange` | `string` | 时间范围（如 `now-1h`） |
| `refresh()` | `() => void` | 暴露给父组件的刷新方法 |

#### PromQLEditor

| Prop | 类型 | 说明 |
|------|------|------|
| `modelValue` | `string` | 编辑器内容（v-model） |
| `instanceId` | `string` | 关联的 Prometheus 实例 |

---

## WebSocket 集成

### WebSocketClient 单例架构

```
┌─────────────────────────────────────────┐
│          WebSocketClient                │
│          (Singleton Pattern)            │
│                                         │
│  ┌─ Connection ──────────────────────┐  │
│  │  url: ws://host/ws/...           │  │
│  │  reconnectInterval: 20s          │  │
│  │  maxReconnectAttempts: 10        │  │
│  │  connectionTimeout: 10s          │  │
│  └──────────────────────────────────┘  │
│                                         │
│  ┌─ Heartbeat ───────────────────────┐  │
│  │  detection: 5s (检测连接状态)     │  │
│  │  ping: 10s (发送 ping 消息)       │  │
│  │  reconnectTimeout: 30s           │  │
│  └──────────────────────────────────┘  │
│                                         │
│  ┌─ Reconnect Strategy ─────────────┐  │
│  │  指数退避: base * 1.5^(n-1)      │  │
│  │  随机抖动: 0-1s jitter           │  │
│  │  最大延迟: base * 5              │  │
│  └──────────────────────────────────┘  │
│                                         │
│  ┌─ Message Queue ──────────────────┐  │
│  │  连接前消息缓存                    │  │
│  │  连接建立后自动 flush             │  │
│  │  发送失败回退队列头部             │  │
│  └──────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

### WebSocket 使用场景

| 场景 | URL 模式 | 用途 |
|------|----------|------|
| 分发部署 | `/ws/distribute/{taskId}` | 实时安装日志推送 |
| 软件下载 | `/ws/distribute/download/{downloadId}` | 下载进度与日志 |
| 消息通知 | `/ws/notification/{userId}` | 实时通知推送 |

### WebSocket Hook 模式

```typescript
// hooks/useDistributeWebSocket.ts
export function useDistributeWebSocket(taskId: Ref<string>) {
  const logs = ref<string[]>([])

  const wsClient = WebSocketClient.getInstance({
    url: `ws://${location.host}/ws/distribute/${taskId.value}`,
    messageHandler: (event: MessageEvent) => {
      const data = JSON.parse(event.data)
      logs.value.push(data.message)
    }
  })

  onMounted(() => wsClient.init())
  onUnmounted(() => WebSocketClient.destroyInstance())

  return { logs }
}
```

---

## 主题系统

### 主题架构

项目支持三套主题，通过 SCSS 变量和 CSS 自定义属性实现：

```
主题系统
├── Design 主题 (默认)   — 品牌色调，浅色背景
├── Dark 主题            — 深色背景，低对比度
└── Light 主题           — 纯白背景，高对比度

切换机制:
  settingStore.theme → document.documentElement.className
  → CSS 变量覆盖 → 组件自动响应
```

### SCSS 主题结构

```scss
// core/mixin.scss — 全局 Mixin
@mixin submenu-indent {
  // 三级菜单缩进 52px，四级 72px
}

// core/el-light.scss — Element Plus 变量覆盖
// 通过 Vite additionalData 注入到所有 SCSS 文件

// core/theme.scss — 三套主题定义
.design-theme { /* 品牌主题变量 */ }
.dark-theme   { /* 深色主题变量 */ }
.light-theme  { /* 浅色主题变量 */ }
```

### 个性化设置持久化

用户在「个性化设置」页面的选择通过 `localStorage` 持久化，并在 `onMounted` 时恢复：

- 主题切换实时应用 `document.documentElement` 的 `dark` class
- 语言偏好通过 `userStore.language` 持久化
- 默认仪表盘通过 `fetchDashboards()` API 动态获取列表

---

## 国际化 (i18n)

### 架构

```
vue-i18n (v9)
├── 配置: locales/index.ts
│   ├── locale: 从 localStorage 恢复用户偏好
│   ├── legacy: false (Composition API 模式)
│   ├── globalInjection: true ($t 全局可用)
│   └── fallbackLocale: zh (回退语言)
│
├── 语言包:
│   ├── langs/zh.json — 简体中文 (完整)
│   └── langs/en.json — English (完整)
│
└── 使用方式:
    ├── 模板: {{ $t('menus.prometheus.title') }}
    ├── 脚本: import { $t } from '@/locales'
    └── 路由: meta.title → 'menus.prometheus.datasource.instance'
```

### 语言包结构

```json
{
  "menus": {
    "prometheus": {
      "title": "Prometheus 监控",
      "datasource": {
        "title": "数据源管理",
        "instance": "实例管理",
        "exporter": "Exporter 管理",
        "metadata": "指标元数据"
      },
      "dashboard": { "..." },
      "query": "指标查询",
      "alert": { "..." },
      "cluster": { "..." },
      "workbench": { "..." }
    },
    "distribute": { "..." },
    "settings": { "..." }
  },
  "httpMsg": {
    "unauthorized": "身份认证失败，请重新登录",
    "requestFailed": "请求失败"
  }
}
```

---

## 构建与优化

### Vite 构建配置

```
Vite 7 构建管线
├── 插件:
│   ├── @vitejs/plugin-vue         — Vue 3 SFC 编译
│   ├── @tailwindcss/vite          — TailwindCSS JIT
│   ├── unplugin-auto-import       — API 自动导入 (vue/vue-router/pinia/@vueuse/core)
│   ├── unplugin-vue-components    — 组件自动导入 (Element Plus)
│   ├── unplugin-element-plus      — Element Plus 按需主题
│   ├── vite-plugin-compression    — Gzip 压缩 (>10KB)
│   └── vite-plugin-vue-devtools   — 开发调试工具
│
├── 优化:
│   ├── target: es2015
│   ├── minify: terser (drop_console + drop_debugger)
│   ├── chunkSizeWarningLimit: 2000KB
│   └── optimizeDeps: 预构建 echarts/xlsx/xgplayer/crypto-js/element-plus
│
├── 代理:
│   ├── /api → http://localhost:8080 (REST API)
│   └── /ws  → http://localhost:8080 (WebSocket)
│
└── 路径别名:
    ├── @ → src/
    ├── @views → src/views/
    ├── @imgs → src/assets/images/
    ├── @icons → src/assets/icons/
    ├── @utils → src/utils/
    ├── @stores → src/store/
    └── @styles → src/assets/styles/
```

### 性能优化措施

1. **代码分割**：动态路由 `component` 使用懒加载，每个页面生成独立 chunk
2. **依赖预构建**：ECharts、Element Plus、xlsx 等大型依赖预先构建，避免运行时 transform
3. **Gzip 压缩**：超过 10KB 的资源自动生成 `.gz` 文件
4. **Tree Shaking**：Element Plus 和 ECharts 按需导入
5. **API 缓存**：高频低变 API（权限树、模板树）使用内存缓存，减少重复请求
6. **Keep-Alive**：路由 `meta.keepAlive` 控制页面缓存，避免重复渲染
