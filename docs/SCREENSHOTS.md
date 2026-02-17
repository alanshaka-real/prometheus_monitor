# Screenshots / 界面截图

> Prometheus 集群监控管理平台 — 各模块 UI 截图展示

本文档展示平台各功能模块的界面截图。截图文件存放在 `docs/screenshots/` 目录下。

---

## 目录

- [登录与认证](#登录与认证)
- [数据源管理](#数据源管理)
- [可视化仪表盘](#可视化仪表盘)
- [指标查询](#指标查询)
- [告警管理](#告警管理)
- [集群管理](#集群管理)
- [监控工作台](#监控工作台)
- [Prometheus 分发](#prometheus-分发)
- [系统设置](#系统设置)
- [系统管理](#系统管理)

---

## 登录与认证

### 登录页面

用户名密码登录，支持记住密码功能。

![登录页面](./screenshots/auth-login.png)

### 注册页面

新用户注册，包含用户名、邮箱、密码字段。

![注册页面](./screenshots/auth-register.png)

### 忘记密码

通过邮箱验证重置密码。

![忘记密码](./screenshots/auth-forget-password.png)

---

## 数据源管理

### Prometheus 实例管理

实例列表，支持分组筛选、状态过滤、测试连接、配置管理。

![实例管理列表](./screenshots/datasource-instance-list.png)

### 实例测试连接

点击「测试连接」显示延迟、版本等连接信息。

![测试连接](./screenshots/datasource-instance-test.png)

### 实例配置编辑器

7-Tab 结构化 Prometheus 配置编辑，支持 SSH 推送与热加载。

![配置编辑器](./screenshots/datasource-instance-config.png)

### Exporter 管理

按类型分 Tab 展示 Exporter，支持启停控制、从实例导入。

![Exporter 管理](./screenshots/datasource-exporter-list.png)

### Exporter 导入向导

从已有 Prometheus 实例批量导入 Exporter，自动检测类型。

![Exporter 导入](./screenshots/datasource-exporter-import.png)

### 指标元数据

119 条指标浏览，支持搜索、按类型/Exporter 筛选、收藏。

![指标元数据](./screenshots/datasource-metadata.png)

---

## 可视化仪表盘

### 仪表盘列表

卡片式布局，支持搜索、标签筛选、收藏。

![仪表盘列表](./screenshots/dashboard-list.png)

### 仪表盘编辑器

拖拽式面板编辑，支持 PromQL 配置、图表类型选择、阈值标记。

![仪表盘编辑器](./screenshots/dashboard-editor.png)

### 编辑器 - 设置抽屉

右侧抽屉编辑仪表盘描述、标签、自动刷新间隔。

![编辑器设置](./screenshots/dashboard-editor-settings.png)

### 仪表盘查看器

只读模式，支持时间范围选择、自动刷新。

![仪表盘查看器](./screenshots/dashboard-viewer.png)

### 模板库

6 个预置场景模板，按分类展示，一键导入创建仪表盘。

![模板库](./screenshots/dashboard-template.png)

### 模板导入向导

选择模板后的面板配置向导，支持自定义面板参数。

![模板向导](./screenshots/dashboard-template-wizard.png)

### 大屏监控

全屏深色主题，10 个实时统计卡片 + 趋势图 + 告警列表。

![大屏监控](./screenshots/dashboard-bigscreen.png)

---

## 指标查询

### PromQL 编辑器

CodeMirror 6 集成，支持 PromQL 语法高亮、自动补全、错误提示。

![PromQL 编辑器](./screenshots/query-editor.png)

### 查询结果 - 图表视图

Range Query 结果以折线图展示，支持多指标对比。

![查询结果图表](./screenshots/query-result-chart.png)

### 查询结果 - 表格视图

Instant Query 结果以表格展示，显示指标名、标签、当前值。

![查询结果表格](./screenshots/query-result-table.png)

### PromQL 模板浏览器

按 Exporter 类型分类的模板树，支持变量替换和一键应用。

![模板浏览器](./screenshots/query-template-browser.png)

### 查询历史

历史查询记录，支持收藏常用查询。

![查询历史](./screenshots/query-history.png)

---

## 告警管理

### 告警规则

告警规则列表，支持向导式创建、启用/禁用切换。

![告警规则](./screenshots/alert-rules.png)

### 告警规则 - 创建向导

分步配置 PromQL 表达式、阈值、持续时间、通知渠道。

![创建告警规则](./screenshots/alert-rules-create.png)

### 告警历史

告警事件时间线，按级别筛选（Critical/Warning/Info），支持确认处理。

![告警历史](./screenshots/alert-history.png)

### 告警历史 - 详情抽屉

告警详情侧边抽屉，显示触发条件、影响范围、处理记录。

![告警详情](./screenshots/alert-history-detail.png)

### 静默管理

静默规则列表，支持匹配器配置和时效管理。

![静默管理](./screenshots/alert-silence.png)

### 通知配置

多渠道通知配置：钉钉机器人、企业微信、邮件、Slack、Webhook。

![通知配置](./screenshots/alert-notification.png)

### 通知测试

点击「测试」按钮发送测试通知，验证渠道是否可用。

![通知测试](./screenshots/alert-notification-test.png)

---

## 集群管理

### 集群列表

集群列表视图，显示名称、节点数、状态、创建时间。

![集群列表](./screenshots/cluster-manage.png)

### 集群拓扑

ECharts 力导向图，可视化 Prometheus → Exporter → Target 拓扑关系。

![集群拓扑](./screenshots/cluster-topology.png)

### 节点监控

卡片/表格双视图，显示 CPU/内存/磁盘/网络使用率进度条。

![节点监控 - 卡片](./screenshots/cluster-nodes-card.png)

![节点监控 - 表格](./screenshots/cluster-nodes-table.png)

### 健康度评分

ECharts 仪表盘 + 雷达图 + 趋势图，分项评分（可用性/性能/容量/安全）。

![健康度](./screenshots/cluster-health.png)

---

## 监控工作台

### 项目列表

工作台项目列表，卡片展示，支持搜索和状态筛选。

![工作台列表](./screenshots/workbench-list.png)

### 新建工作台

创建新的监控工作台，配置名称、描述、选择仪表盘。

![新建工作台](./screenshots/workbench-create.png)

### 工作台详情

工作台详情页，展示关联的仪表盘面板，支持拖拽排序。

![工作台详情](./screenshots/workbench-detail.png)

### 发布仪表盘

将仪表盘发布到工作台的对话框。

![发布仪表盘](./screenshots/workbench-publish.png)

---

## Prometheus 分发

### 主机管理

分发目标机器列表，支持 SSH 连接测试、系统检测、批量检测。

![主机管理](./screenshots/distribute-machines.png)

### 检测报告

单机/批量检测结果，展示系统信息 + 6 个组件安装状态。

![检测报告](./screenshots/distribute-detect-report.png)

### 部署安装 — Step 1: 选择机器

勾选目标机器。

![部署 Step 1](./screenshots/distribute-deploy-step1.png)

### 部署安装 — Step 2: 选择组件

选择要安装的 Prometheus 组件（Server/Node Exporter/Alertmanager 等）。

![部署 Step 2](./screenshots/distribute-deploy-step2.png)

### 部署安装 — Step 3: 配置组件

上半部分 Prometheus 配置（7-Tab 编辑器），下半部分 Exporter 参数配置（Tab 切换）。

![部署 Step 3](./screenshots/distribute-deploy-step3.png)

### 部署安装 — Step 4: 确认部署

配置摘要确认页面，显示各组件端口、安装目录、连接信息。

![部署 Step 4](./screenshots/distribute-deploy-step4.png)

### 部署安装 — Step 5: 执行安装

WebSocket 实时安装日志 + 进度条。

![部署 Step 5](./screenshots/distribute-deploy-step5.png)

### 任务记录

部署任务历史列表，支持查看详情、取消任务、重试失败项。

![任务记录](./screenshots/distribute-tasks.png)

### 软件包管理

Prometheus 组件软件包列表，支持在线更新和离线上传。

![软件包管理](./screenshots/distribute-software.png)

### 在线更新

选择要更新的组件，WebSocket 实时显示下载进度和日志。

![在线更新](./screenshots/distribute-software-download.png)

---

## 系统设置

### 全局配置

采集间隔、告警参数、显示配置等全局设置。

![全局配置](./screenshots/settings-global.png)

### 个性化设置

主题切换（Design/Dark/Light）、语言选择、通知偏好、默认仪表盘。

![个性化设置](./screenshots/settings-personal.png)

### 日志管理

系统日志列表，按级别筛选，支持 CSV 导出和 30 天前日志清理。

![日志管理](./screenshots/settings-logs.png)

### 操作审计

用户操作审计日志，多维度筛选（用户/操作类型/时间范围）。

![操作审计](./screenshots/settings-audit.png)

---

## 系统管理

### 用户管理

用户列表 CRUD，角色分配，启用/禁用。Art Design Pro 风格。

![用户管理](./screenshots/system-user.png)

### 用户编辑

用户信息编辑弹窗。

![用户编辑](./screenshots/system-user-edit.png)

### 角色管理

角色列表，动态权限树配置，内置角色保护。

![角色管理](./screenshots/system-role.png)

### 角色权限配置

勾选权限树节点配置角色权限。

![角色权限](./screenshots/system-role-permission.png)

### 菜单管理

菜单树列表，支持拖拽排序、新增/编辑/删除。

![菜单管理](./screenshots/system-menu.png)

### 个人中心

个人资料编辑、密码修改。

![个人中心](./screenshots/system-user-center.png)

---

## 截图规范

如需添加新截图，请遵循以下规范：

1. **文件格式**: PNG（优先）或 JPEG
2. **分辨率**: 建议 1920x1080 或 1440x900
3. **命名规则**: `{模块}-{功能}-{状态}.png`，全小写，连字符分隔
   - 示例: `dashboard-editor-settings.png`
4. **存放路径**: `docs/screenshots/`
5. **浏览器**: 使用 Chrome 最新版，隐藏开发者工具
6. **主题**: 默认使用 Design 主题，大屏使用 Dark 主题
7. **数据**: 使用具有代表性的示例数据，避免敏感信息
