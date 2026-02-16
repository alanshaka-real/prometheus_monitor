<p align="center">
  <img src="src/assets/images/common/logo.webp" width="80" alt="Logo" />
</p>

<h1 align="center">Prometheus Monitor - Frontend</h1>

<p align="center">
  <strong>企业级 Prometheus 集群监控管理平台 — 前端</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Vue-3.5-4FC08D?logo=vue.js" alt="Vue" />
  <img src="https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-7.1-646CFF?logo=vite" alt="Vite" />
  <img src="https://img.shields.io/badge/Element%20Plus-2.11-409EFF?logo=element" alt="Element Plus" />
  <img src="https://img.shields.io/badge/ECharts-6.0-AA344D?logo=apacheecharts" alt="ECharts" />
  <img src="https://img.shields.io/badge/License-MIT-green" alt="License" />
</p>

---

## 项目简介

Prometheus Monitor 是一个功能完备的 **Prometheus 集群监控管理平台**，旨在替代传统 Prometheus + Grafana 的松散组合，提供一站式的监控管理体验。本仓库为平台的 **前端工程**，基于 Vue 3 + TypeScript + Element Plus 构建，覆盖从实例管理、PromQL 查询、仪表盘可视化到分布式远程部署的完整监控流程。

### 核心亮点

- **多实例管理** — 同时管理多个 Prometheus 实例，一键测试连接、查看版本、热加载配置
- **智能 PromQL 查询** — 内置 CodeMirror 编辑器，支持语法高亮、指标自动补全、100+ 内置查询模板
- **可视化仪表盘** — 拖拽式面板布局，支持 8 种图表类型，15+ 预置仪表盘模板
- **全局大屏监控** — 全屏暗色主题，实时数据刷新，适合 NOC 大屏展示
- **告警全流程** — 规则配置 → 告警触发 → 静默管理 → 多渠道通知（钉钉/企微/邮件/Slack/Webhook）
- **远程部署** — 通过 SSH 远程管理目标主机，一键部署 Prometheus 及各类 Exporter
- **RBAC 权限控制** — 基于角色的细粒度权限体系，完整的操作审计日志

---

## 技术栈

| 类别 | 技术 | 版本 |
|------|------|------|
| **框架** | Vue 3 (Composition API) | 3.5 |
| **语言** | TypeScript | 5.6 |
| **构建工具** | Vite | 7.1 |
| **UI 组件库** | Element Plus | 2.11 |
| **CSS 框架** | Tailwind CSS | 4.1 |
| **状态管理** | Pinia + Persisted State | 3.0 |
| **路由** | Vue Router | 4.5 |
| **HTTP 客户端** | Axios | 1.12 |
| **图表库** | ECharts | 6.0 |
| **代码编辑器** | CodeMirror 6 | 6.0 |
| **国际化** | vue-i18n | 9.14 |
| **图标** | Iconify (Remix Icon) | 5.0 |

<details>
<summary><b>完整依赖列表</b></summary>

**核心依赖：**
- `@codemirror/*` — PromQL 编辑器（自动补全、语法高亮、代码检查）
- `echarts` — 数据可视化（折线图、柱状图、仪表盘、饼图、热力图等）
- `dayjs` — 日期时间处理
- `crypto-js` — 加密/哈希
- `file-saver` / `xlsx` — 文件导出（CSV/Excel）
- `mitt` — 事件总线
- `nprogress` — 页面加载进度条
- `highlight.js` — 代码高亮
- `@wangeditor/editor` — 富文本编辑器
- `vue-draggable-plus` — 拖拽排序
- `qrcode.vue` — 二维码生成

**开发依赖：**
- `ESLint` + `Prettier` + `Stylelint` — 代码规范
- `Husky` + `lint-staged` — Git 提交钩子
- `Commitizen` + `cz-git` — 规范化提交信息
- `unplugin-auto-import` / `unplugin-vue-components` — 自动导入
- `vite-plugin-compression` — 生产构建压缩
- `rollup-plugin-visualizer` — 构建包分析

</details>

---

## 功能模块

### 1. 数据源管理

| 功能 | 说明 |
|------|------|
| Prometheus 实例管理 | 多实例 CRUD，连接测试，版本检测，远程配置管理 |
| Exporter 管理 | 支持 13+ Exporter 类型，远程启停控制，状态检查，批量导入 |
| 指标元数据浏览 | 全文检索，按类型/Exporter 过滤，指标收藏 |

### 2. PromQL 查询

| 功能 | 说明 |
|------|------|
| 智能编辑器 | CodeMirror 6 编辑器，PromQL 语法高亮，指标名/Label 自动补全 |
| 查询模板库 | 100+ 预置模板，按 Exporter 分类，支持 `{{instance}}` 变量替换 |
| 双视图结果 | 图表视图（8 种图表类型）+ 表格视图，支持 CSV 导出 |
| 查询历史 | 自动保存执行记录，支持收藏和搜索 |

### 3. 可视化仪表盘

| 功能 | 说明 |
|------|------|
| 仪表盘管理 | 卡片式列表，标签过滤，收藏，快速操作 |
| 仪表盘编辑器 | 拖拽式面板布局，8 种图表类型，阈值/颜色映射，单位格式化 |
| 模板库 | 15+ 预置模板（Node/MySQL/Redis/Nginx/K8s 等），3 步导入向导 |
| 大屏监控 | 全屏暗色主题，关键指标卡片，实时告警滚动 |

### 4. 告警管理

| 功能 | 说明 |
|------|------|
| 告警规则 | PromQL 表达式，多级严重度，启用/禁用，标签/注解配置 |
| 告警历史 | 时间线视图，按严重级别过滤，告警确认，CSV 导出 |
| 静默管理 | 标签匹配器，时间范围，创建/删除静默规则 |
| 通知渠道 | 钉钉/企微/邮件/Slack/Webhook 五种渠道，测试连通性 |

### 5. 集群管理

| 功能 | 说明 |
|------|------|
| 集群拓扑 | ECharts 力导向图，节点拖拽交互，关系可视化 |
| 节点监控 | 双视图（卡片/表格），CPU/内存/磁盘/网络实时指标 |
| 健康评分 | 综合健康评分，雷达图多维分析，历史趋势 |

### 6. 分布式部署

| 功能 | 说明 |
|------|------|
| 主机管理 | SSH 凭据管理，连接测试，已安装服务检测 |
| 部署向导 | 5 步引导式部署（选主机 → 选组件 → 配置 → 确认 → 执行） |
| 实时日志 | WebSocket 实时推送部署进度和日志 |
| 软件包管理 | 本地扫描，GitHub Releases 下载，离线上传 |

### 7. 系统设置

| 功能 | 说明 |
|------|------|
| 权限管理 | 用户/角色/权限三级 RBAC 体系 |
| 操作审计 | 全量操作日志，多维过滤，CSV 导出 |
| 全局配置 | 平台级参数配置 |
| 个人中心 | 主题切换（明/暗），语言切换（中/英），通知偏好 |

---

## 项目结构

```
src/
├── api/                          # API 服务层
│   ├── auth.ts                   # 认证接口
│   ├── system-manage.ts          # 系统管理接口
│   └── prometheus/               # Prometheus 业务接口（11 个文件）
│       ├── datasource.ts         # 实例/Exporter/指标
│       ├── dashboard.ts          # 仪表盘 CRUD & 模板
│       ├── query.ts              # PromQL 查询
│       ├── alert.ts              # 告警规则/历史/静默/通知
│       ├── cluster.ts            # 集群拓扑/节点/健康
│       ├── distribute.ts         # 主机/部署/任务/软件包
│       ├── permission.ts         # 权限/角色/审计
│       └── ...
├── components/
│   ├── core/                     # 通用基础组件
│   └── prometheus/               # 业务组件（13 个）
│       ├── PromQLEditor/         # PromQL 编辑器
│       ├── MetricChart/          # 指标图表
│       ├── DashboardGrid/        # 面板网格布局
│       ├── TimeRangeSelector/    # 时间范围选择器
│       ├── ClusterTopology/      # 集群拓扑图
│       ├── HealthScore/          # 健康评分
│       └── ...
├── views/prometheus/             # 页面视图（31 个页面）
│   ├── datasource/               # 数据源管理
│   ├── dashboard/                # 仪表盘
│   ├── query/                    # PromQL 查询
│   ├── alert/                    # 告警管理
│   ├── cluster/                  # 集群管理
│   ├── distribute/               # 分布式部署
│   ├── workbench/                # 工作空间
│   └── settings/                 # 系统设置
├── store/modules/prometheus/     # Pinia 状态管理（7 个模块）
├── router/modules/               # 路由配置
├── types/prometheus/             # TypeScript 类型定义（9 个文件）
├── hooks/                        # 组合式函数
├── utils/                        # 工具函数
│   ├── http/                     # Axios 封装
│   ├── unitFormat.ts             # 指标单位格式化
│   └── socket/                   # WebSocket 工具
├── locales/                      # 国际化（中/英）
├── config/                       # 应用配置
└── assets/                       # 静态资源
```

---

## 快速开始

### 环境要求

- **Node.js** >= 20.19.0
- **pnpm** >= 8.8.0
- **后端服务** 运行于 `http://localhost:8080`（参见 [后端仓库](https://github.com/alanshaka-real/prometheus_monitor_backend)）

### 安装 & 运行

```bash
# 克隆项目
git clone https://github.com/alanshaka-real/prometheus_monitor.git
cd prometheus_monitor

# 安装依赖
pnpm install

# 启动开发服务器（默认端口 3006）
pnpm dev
```

### 构建生产版本

```bash
# TypeScript 类型检查 + Vite 构建
pnpm build

# 预览构建产物
pnpm serve
```

### 环境变量

| 文件 | 说明 |
|------|------|
| `.env` | 通用配置（版本号、端口、基础路径） |
| `.env.development` | 开发环境（API 代理到 localhost:8080） |
| `.env.production` | 生产环境（API 地址、Console 移除） |

---

## 自定义组件

本项目封装了 13 个专用业务组件：

| 组件 | 功能 |
|------|------|
| `PromQLEditor` | 基于 CodeMirror 6 的 PromQL 编辑器，支持语法高亮和自动补全 |
| `MetricChart` | ECharts 图表封装，支持 line/bar/gauge/stat/table/pie/heatmap/text |
| `DashboardGrid` | 拖拽式面板网格布局系统 |
| `TimeRangeSelector` | 预设 + 自定义时间范围选择器 |
| `MetricSelector` | 指标多选器，支持搜索 |
| `ClusterTopology` | 基于 ECharts 力导向图的集群拓扑可视化 |
| `HealthScore` | 健康评分仪表盘 + 雷达图 + 趋势图 |
| `AlertBadge` | 告警严重度/状态徽标 |
| `StatusIndicator` | 在线/离线状态指示器（带动画） |
| `PanelBrowser` | 面板模板选择器 |
| `DashboardTemplateWizard` | 3 步仪表盘模板导入向导 |
| `TemplateBrowser` | 模板树形浏览器（Drawer） |

---

## 单位格式化

内置 7 种指标单位格式化策略（`src/utils/unitFormat.ts`）：

| 策略 | 示例输出 |
|------|----------|
| `percent` | `95.50%` |
| `bytes_iec` | `2.50 GiB` |
| `duration` | `1.23 min` / `500 ms` |
| `bps` | `1.50 Mbps` |
| `ops` | `1000.00 ops/s` |
| `number` | `1.50M` / `1.50K` |
| `none` | 原始数值 |

---

## 代码规范

- **ESLint** — Vue 3 + TypeScript 规则
- **Prettier** — 统一代码格式（2 空格缩进）
- **Stylelint** — CSS/SCSS/Vue 样式规范
- **Husky + lint-staged** — 提交前自动检查和修复
- **Commitizen + cz-git** — 规范化 Git 提交信息

```bash
# 手动代码检查
pnpm lint

# 自动修复
pnpm fix

# 格式化
pnpm lint:prettier
```

---

## 浏览器支持

| Chrome | Firefox | Safari | Edge |
|--------|---------|--------|------|
| >= 90 | >= 90 | >= 15 | >= 90 |

---

## 相关仓库

- [prometheus_monitor_backend](https://github.com/alanshaka-real/prometheus_monitor_backend) — 后端服务（Spring Boot 3 + MyBatis-Plus + MySQL）

---

## License

[MIT License](./LICENSE)
