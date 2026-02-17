# Changelog

本文档记录 Prometheus 集群监控管理平台前端项目的所有版本变更。

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
版本号遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

## [v1.0.24] - 2026-02-17

### Security

- **JWT httpOnly Cookie 认证**：后端登录接口通过 `Set-Cookie` 设置 httpOnly Cookie，前端 `logOut` 调用 `POST /api/auth/logout` 清除 Cookie，防止 XSS 攻击窃取 Token
- **Token 自动刷新**：HTTP 响应拦截器捕获 401 后自动调用 `POST /api/auth/refresh` 刷新 Token，刷新成功后重试原始请求；使用请求队列（`refreshSubscribers`）防止并发刷新竞态
- **WebSocket 消息认证**：所有 WebSocket 连接均使用消息体认证模式，不再通过 URL query 参数传递 Token

### Added

- `PrometheusInstantResult`、`PrometheusRangeResult`、`PrometheusVectorItem`、`PrometheusMatrixItem`、`PrometheusQueryResult` 等 Prometheus 查询结果 TypeScript 类型定义

### Changed

- **API 缓存优化**：权限树 (`fetchPermissions`) 添加 5 分钟缓存，仪表盘模板树 (`fetchTemplateTree`) 和 PromQL 模板树添加 10 分钟缓存，使用 `withCache` 工具函数
- **PromQL 编辑器升级**：集成 `@prometheus-io/codemirror-promql` 官方 CodeMirror 6 插件，替换基础文本模式，支持 PromQL 语法高亮和自动补全

## [v1.0.23] - 2026-02-16

### Changed

- **部署安装向导重构**：从「条件式 Prometheus 配置步骤」改为「固定 5 步 + 统一配置步骤」
  - 步骤固定为：选择机器 → 选择组件 → 配置组件 → 确认部署 → 执行安装
  - Step 2 配置组件：上半部分 Prometheus 配置（复用 `PrometheusConfigEditor`），下半部分 Exporter 配置（新建 `ComponentConfigEditor`，Tab 切换）
  - Step 3 确认页面：新增各 Exporter 配置摘要（端口、安装目录、连接信息）
  - 消除 `configStep`/`confirmStep`/`executeStep` 的动态计算，改为固定常量 2/3/4

### Added

- **Exporter 组件配置**：所有 7 个 Exporter 组件（Node / Blackbox / Process / cAdvisor / MySQL / Redis / Nginx）在部署时均可配置参数
  - 通用配置字段：安装目录、监听端口、日志级别
  - 组件特有字段：Node Exporter 禁用采集器、Process Exporter 进程名模式、cAdvisor Docker-only 与采集间隔、MySQL/Redis/Nginx 连接信息
- `ComponentConfigBase` 及 7 个组件配置 TypeScript 接口、`ComponentConfigMap` 类型
- `ComponentConfigEditor.vue` — Tab 式 Exporter 配置编辑器组件

## [v1.0.22] - 2026-02-16

### Changed

- **菜单图标完善**：所有可见菜单项均添加 Remix Icon 线条风格图标
  - Level 2 新增图标 10 项（分发模块 4 个 + 系统设置 4 个 + 系统管理图标更换）
  - Level 3 新增图标 15 项（数据源 3 个 + 仪表盘 3 个 + 告警 4 个 + 集群 4 个 + 工作台 1 个 + 系统管理 3 个）
  - Hidden 菜单项不添加图标

## [v1.0.21] - 2026-02-16

### Changed

- **菜单结构重构**：将「系统设置」提升为顶级菜单（排在最下面），「系统管理」整体收入其下作为子菜单组
  - 新结构：系统设置 → 全局配置 / 个性化设置 / 日志管理 / 操作审计 / 系统管理（用户 / 角色 / 菜单）
- `systemRoutes` 更名为 `settingsRoutes`
- 个人中心路径从 `/system/user-center` 改为 `/settings/system/user-center`
- 中英文国际化词条同步调整

## [v1.0.20] - 2026-02-16

### Changed

- **模块精简**：移除「权限管理」空壳父菜单，将「操作审计」移入「系统设置」
  - 操作审计页面从 `views/prometheus/permission/audit/` 迁移至 `views/prometheus/settings/audit/`
  - 路由、国际化词条同步更新

### Removed

- `src/views/prometheus/permission/` 目录（权限管理模块已清空）

## [v1.0.19] - 2026-02-16

### Removed

- **重复角色管理页面**：删除权限管理模块下的角色管理页面 (`/prometheus/permission/role`)，保留系统管理模块中更完善的版本 (`/system/role`)
  - 移除路由入口、国际化词条
  - API 函数保留（仍被系统管理角色页面使用）

## [v1.0.18] - 2026-02-16

### Removed

- **重复用户管理页面**：删除权限管理模块下的用户管理页面 (`/prometheus/permission/user`)，保留系统管理模块中 Art Design Pro 风格版本 (`/system/user`)
  - 移除 5 个仅被该页面使用的 API 函数（`fetchUsers`/`createUser`/`updateUser`/`deleteUser`/`toggleUserStatus`）
  - 移除路由入口、国际化词条

## [v1.0.17] - 2026-02-16

### Fixed

- **全局配置页面**：对接后端真实 API（`fetchGlobalSettings`/`updateGlobalSettings`），移除前端硬编码数据
  - 支持 camelCase ↔ snake_case 自动转换
  - 重置功能同步写入数据库
  - 加载和保存时显示 Loading 状态
- **系统日志页面**：移除 15 条硬编码假日志，改为调用 `fetchSystemLogs` API
  - 服务端分页与过滤、CSV 导出（Blob 下载）、日志清理（30 天前）
  - 字段从 `module` 修正为 `source`（与后端实体一致）
  - 兼容后端 `LocalDateTime` 的 ISO 格式和数组格式序列化
- **个性化设置页面**：`localStorage` 持久化配置，主题切换实时应用 dark class，默认仪表盘下拉改为动态获取

## [v1.0.16] - 2026-02-16

### Added

- **软件包在线更新**：工具栏新增「在线更新」按钮，弹出对话框选择要更新的组件（默认全选 8 个）
  - WebSocket 实时接收下载日志 + 每 3 秒轮询下载状态作为兜底
  - 显示整体进度条 + 每组件状态表格（组件名、旧版本 → 新版本、状态）+ 日志输出区
- **软件包离线上传**：工具栏新增「上传软件包」按钮，拖拽上传 `.tar.gz` 文件
  - 上传成功后自动刷新列表
- `SoftwareDownloadVO`、`ComponentDownloadResult`、`SoftwareUploadVO` TypeScript 类型
- `downloadLatestSoftware`、`getDownloadStatus`、`uploadSoftwarePackage` API 函数

## [v1.0.15] - 2026-02-15

### Fixed

- **仪表盘模块全面 Bug 修复**（18 个 Bug），按严重级别分类：

#### Critical

- 时间范围选择器集成：`DashboardGrid` 新增 `timeRange` prop，支持解析相对时间（`now-1h`）和绝对时间
- 缺失图表类型：`MetricChart` 新增 pie（饼图）、table（表格）、text（文本）、heatmap（热力图）4 种实现
- 阈值标记线不渲染：`markLine` 从 ECharts option 根级别移至 `series` 内部
- 自动刷新不启动：`TimeRangeSelector` 的 `watch` 添加 `immediate: true`

#### High

- 收藏不持久化：`toggleFavorite` 改为调用 `updateDashboard` API
- 编辑器保存丢失字段：`handleSave` 扩展为发送 `name`/`description`/`panels`/`tags`/`refreshInterval` 全部字段
- 编辑器新增设置抽屉：点击「设置」按钮弹出右侧 Drawer
- 大屏统计改用真实数据：10 个统计卡片全部改为 `instantQuery` 查询 Prometheus
- 大屏告警自动刷新：10 秒定时器同时刷新图表、告警、统计数据
- 模板向导布局修复：面板 y 偏移改用上一行最大高度累加

#### Medium

- 列表/查看器/编辑器 Loading 指令
- 空状态 `el-empty` 增加 `!loading` 条件判断
- 面板配置标题和 PromQL 基本校验

## [v1.0.14] - 2026-02-15

### Fixed

- **指标元数据页面**：移除 `mockMetricsMeta` 导入，改为调用 `fetchMetricsMeta()` 从数据库加载 119 条指标
- **收藏功能持久化**：点击收藏星标调用 `POST /api/prometheus/metrics/metadata/{id}/favorite` API
- **MetricSelector 组件**：改用真实 API，按 Exporter 分组展示

### Added

- `MetricMeta` 新增 `id` 字段
- `toggleMetricFavorite(id)` API 函数

## [v1.0.13] - 2026-02-15

### Added

- **Exporter 从实例导入**：Exporter 管理页面工具栏新增「从实例导入」按钮
  - 3 步骤导入向导：选择实例 → 解析 targets 并自动检测类型 → 确认并批量导入
  - 类型自动检测：根据 jobName 关键词 + 端口号兜底推断 Exporter 类型
  - 重复检测：前端 `host:port` Set 标记 + 后端二次校验
- `batchCreateExporters()` API 函数
- `BatchCreateResult` TypeScript 接口

## [v1.0.12] - 2026-02-15

### Fixed

- **Exporter 管理使用 mock 数据**：移除 `mockExporters` 本地数据导入，改为 `onMounted` 时调用 `fetchExporters()` 从数据库加载
  - 新增/编辑/删除/启停操作均调用后端 API，操作后重新加载列表

## [v1.0.11] - 2026-02-15

### Fixed

- **配置推送写入旧内容**：`rawYaml` 覆盖结构化配置
  - `handleConfig()` 和 `handleReadRemoteConfig()` 在合并配置数据时设置 `rawYaml: undefined`
  - `handlePushConfig()` 在发送请求前剥离 `rawYaml` 字段

## [v1.0.10] - 2026-02-15

### Added

- **Prometheus 实例配置管理**：
  - 配置编辑器集成：复用 7-Tab `PrometheusConfigEditor` 组件，支持结构化表单编辑
  - SSH 推送配置：通过关联分发机器将 `prometheus.yml` 推送到远程服务器
  - 上传 YAML：支持上传自定义配置文件
  - 热加载支持：推送后自动检测 `--web.enable-lifecycle`，已启用则自动 POST `/-/reload`
  - 关联机器：实例编辑弹窗新增关联分发机器下拉选择
  - 组件快捷添加：自动检测已关联机器上运行的组件，一键添加为 scrape target
  - 读取远程配置：通过 SSH 读取远程 `prometheus.yml`
- `PrometheusInstance` 新增 `machineId`、`configJson`、`lifecycleEnabled` 字段
- `ConfigPushResult` TypeScript 接口
- 6 个配置管理 API 函数

## [v1.0.9] - 2026-02-15

### Changed

- **检测报告重新设计**：
  - `handleBatchDetect` 改为展示完整检测报告弹窗（之前仅弹通知丢弃返回结果）
  - 检测报告同时展示系统信息 + 6 个组件状态（路径、版本、端口、运行状态）
  - 单机检测与批量检测共用同一报告弹窗，批量检测使用折叠面板

### Fixed

- **批量检测超时**：单机检测超时 120 秒，批量检测超时 300 秒（原 15 秒不足）
- **`Api.Prometheus` 命名空间缺失**：`api.d.ts` 新增 `Prometheus` 命名空间，定义 `ListResponse`/`DetailResponse`/`BaseResponse` 类型
- `ComponentDetectResult` TypeScript 接口、`MachineDetectResult` 扩展字段

## [v1.0.8] - 2026-02-15

### Fixed

- **实例管理使用 mock 数据**：移除 `mockInstances` 导入，改为调用 `fetchInstances()` 从数据库加载
- **测试连接是假的**：`handleTestConnection` 从 `setTimeout` 模拟改为调用 `POST /api/prometheus/instances/{id}/test`，显示真实延迟和版本
- **CRUD 操作不持久化**：所有操作改为调用后端 API
- **`request.delete` 不存在**：`deleteInstance`/`deleteExporter` 改为 `request.del`
- **连接失败无错误详情**：`ConnectionTestVO` 新增 `message` 字段

## [v1.0.7] - 2026-02-15

### Fixed

- **SSH 命令执行顺序错误**：`readFully()` 在 `cmd.join()` 之前调用导致读取空数据
  - 修复：先 `cmd.join()` 等待命令完成，再读取 stdout/stderr
- **`exitCode == null` 静默通过**：null 退出码现抛出"命令执行超时"异常
- **`sudo -S tee` 管道问题**：新增 `writeSudoFile()` 方法，先写临时文件再 `sudo cp`
- **tar 解压超时**：超时延长至 120 秒，新增解压后文件列表验证

## [v1.0.6] - 2026-02-15

### Fixed

- **sudo 命令静默失败**：新增 `execCmdChecked()` 方法，读取 stdout/stderr 并检查退出码
- **sudo 需要密码**：使用 `echo password | sudo -S` 方式传入密码；新增 `execCmdWithSudo()` 智能判断
- **systemd 服务 User=root**：改为使用 SSH 连接用户运行服务

## [v1.0.5] - 2026-02-15

### Fixed

- **Prometheus Server 安装失败**（3 个根因）：
  - `@Async` 自调用失效：提取到独立 `DistributeTaskExecutor` Bean
  - `dataDir` 中 `~` 未解析：systemd 不展开 `~`，解析后回写
  - systemd 服务文件 `\\n`：改用 `\n` + base64 编码
  - 配置验证命令：`--check` 改为 `promtool check config`
- **安装日志不显示**：新增 `appendAndSendLog()` 同时向 WebSocket 推送

## [v1.0.4] - 2026-02-15

### Changed

- 确认 MySQL 数据库 `prometheus_monitor` 运行正常（25 张表）
- 后端 Spring Boot 服务正常运行（端口 8080，dev 模式）
- 前端 Vue 开发服务器启动成功（端口 3006）
- 项目整体联调就绪

## [v1.0.3] - 2026-02-14

### Fixed

- **三级菜单缩进问题**：左侧菜单三级子项与二级菜单平级显示
  - 在 `theme.scss` 中新增 `submenu-indent` mixin，三级菜单 `padding-left: 52px`，四级 `padding-left: 72px`
  - 三个主题（design/dark/light）均已应用

## [v1.0.2] - 2026-02-14

### Removed

- 移除左侧菜单中的「仪表盘」「结果页面」「异常页面」三个无关菜单项
- 从路由注册中移除 `dashboardRoutes`、`resultRoutes`、`exceptionRoutes`

## [v1.0.1] - 2026-02-14

### Fixed

- **项目迁移后启动报错**：`.env`、`.env.development`、`.env.production` 等隐藏配置文件未随代码一起移动
  - Vite 读取不到 `VITE_API_PROXY_URL` 环境变量，proxy target 为空触发 `Must set target or forward` 错误
  - 补齐 `.gitignore`、`.prettierrc`、`.husky`、`.vscode`、`.stylelintrc.cjs` 等配置文件

## [v1.0.0] - 2024-06-22

### Added

- **初始化项目**：基于 [art-design-pro](https://github.com/lin-xin/art-design-pro) 框架搭建
- **数据源管理模块**：Prometheus 实例 CRUD / Exporter 管理 / 指标元数据浏览
- **可视化仪表盘模块**：仪表盘列表 / 编辑器 / 查看器 / 模板库（6 个场景模板）/ 大屏监控
- **指标查询模块**：PromQL 编辑器（CodeMirror 6）/ 图表与表格双视图 / 查询历史 / 12 个预置模板
- **告警管理模块**：告警规则 CRUD / 告警历史 / 静默管理 / 通知配置（钉钉/企微/邮件/Slack/Webhook）
- **集群管理模块**：集群拓扑（ECharts 力导向图）/ 节点监控 / 健康度评分
- **权限管理模块**：用户管理 / 角色管理 / 操作审计
- **系统设置模块**：全局配置 / 个性化设置 / 日志管理
- **9 个自定义组件**：PromQLEditor / MetricChart / TimeRangeSelector / MetricSelector / AlertBadge / ClusterTopology / HealthScore / DashboardGrid / StatusIndicator
- **Mock 数据**：全功能演示无需后端支持
- **国际化**：中英文完整支持

---

[v1.0.24]: #v1024---2026-02-17
[v1.0.23]: #v1023---2026-02-16
[v1.0.22]: #v1022---2026-02-16
[v1.0.21]: #v1021---2026-02-16
[v1.0.20]: #v1020---2026-02-16
[v1.0.19]: #v1019---2026-02-16
[v1.0.18]: #v1018---2026-02-16
[v1.0.17]: #v1017---2026-02-16
[v1.0.16]: #v1016---2026-02-16
[v1.0.15]: #v1015---2026-02-15
[v1.0.14]: #v1014---2026-02-15
[v1.0.13]: #v1013---2026-02-15
[v1.0.12]: #v1012---2026-02-15
[v1.0.11]: #v1011---2026-02-15
[v1.0.10]: #v1010---2026-02-15
[v1.0.9]: #v109---2026-02-15
[v1.0.8]: #v108---2026-02-15
[v1.0.7]: #v107---2026-02-15
[v1.0.6]: #v106---2026-02-15
[v1.0.5]: #v105---2026-02-15
[v1.0.4]: #v104---2026-02-15
[v1.0.3]: #v103---2026-02-14
[v1.0.2]: #v102---2026-02-14
[v1.0.1]: #v101---2026-02-14
[v1.0.0]: #v100---2024-06-22
