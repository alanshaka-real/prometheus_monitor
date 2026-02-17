# 任务看板

> 由 Agent4（统筹）维护，所有 Agent 共读

## 格式说明
- [ ] 待办  |  [~] 进行中  |  [x] 已完成

---

## 迭代 7 — 全面审查与优化（2026-02-16 审查）

> 基于 5 维度并行审查：后端安全、前端质量、接口对齐、性能/数据库、业务逻辑

### P0 — 严重安全漏洞（必须立即修复）

#### Agent2 后端
- [x] **SSH 命令注入修复**：改用 stdin 方式传递 sudo 密码，添加 `escapeShellArg()` 参数转义
- [x] **SSH 主机密钥验证**：配置化 `distribute.ssh.strict-host-key-checking`（dev=false, prod=true）
- [x] **密钥外部化**：JWT Secret 和 AES 密钥迁移到环境变量（prod），添加 `@PostConstruct` 启动校验
- [x] **AES 密钥派生修复**：改用 SHA-256 哈希派生密钥，保留旧密钥 fallback 向后兼容

#### Agent1 前端
- [x] **XSS 漏洞修复**：MetricChart 改用文本插值 + ECharts tooltip 转义；theme-svg 添加 DOMPurify 净化；art-text-scroll 改用 `{{ text }}`

### P1 — 高优先级问题

#### Agent2 后端
- [x] **告警规则评估引擎**：AlertEvaluationScheduler 定时评估 + Alertmanager Webhook 接收端点
- [x] **PromQL 语法校验**：AlertServiceImpl 远程 Prometheus 验证 + 本地括号预检
- [x] **实例删除级联清理**：添加 @Transactional + 级联软删除关联 Exporter
- [x] **接口入参校验**：6 个 Controller 全部添加 `@Valid` 注解（Datasource/Distribute/Alert/Permission/Cluster）
- [x] **列表分页改造**：7 个接口已全部分页（listInstances/listExporters/listDashboards/listAlertRules/listAlertHistory/listHistory/listTemplates）
- [x] **N+1 查询修复**：listClusters 改为批量 GROUP BY 查节点数；getTopology 改为 CompletableFuture 并行调用
- [x] **CORS 收紧**：WebMvcConfig 和 WebSocketConfig 均已使用配置属性限制域名
- [x] **安全响应头**：SecurityConfig 添加 X-Frame-Options(DENY) + X-Content-Type-Options(nosniff) + Content-Security-Policy(default-src 'self') + HSTS
- [x] **密码策略**：ChangePasswordDTO 已有 @Size(8-64) + @Pattern(大小写字母+数字) 校验
- [x] **登录限流**：LoginRateLimiter + AuthController 已集成（已实现）
- [x] **Refresh Token 端点**：POST /api/auth/refresh 已存在，前端已集成自动刷新
- [x] **WebSocket Token 泄露**：WebSocketAuthInterceptor 已移除 URL 参数 token 接受，改为消息认证
- [x] **API 路径不一致**：UserInfoController 已修正为 `/api/prometheus` 路径

#### Agent1 前端
- [x] **JWT Token 存储安全**：后端 httpOnly Cookie 迁移完成，前端 logOut 调用后端清除 Cookie
- [x] **内存泄漏修复**：cluster/health 提取命名 handler + onUnmounted 清理；DashboardGrid 添加 onUnmounted + panelData.clear()
- [x] **WebSocket Token 泄露**：所有 WebSocket 已使用消息认证模式
- [x] **响应解包不一致**：workbench/index.vue、workbench/create/index.vue、datasource/instance/index.vue 统一为 `res?.list`

### P2 — 中优先级改进

#### Agent2 后端
- [x] **缓存引入**：Spring Cache + Caffeine，权限树/仪表盘模板/PromQL模板树已加 @Cacheable
- [x] **SSH 连接池**：SshConnectionPool（commons-pool2 KeyedObjectPool，maxTotal=20, maxPerKey=3）
- [x] **RestTemplate 连接池**：改用 HttpComponentsClientHttpRequestFactory（HttpClient5），maxTotal=100, defaultMaxPerRoute=20
- [x] **事务隔离级别**：PermissionServiceImpl updateUser/updateRole 使用 REPEATABLE_READ
- [x] **乐观锁**：prom_dashboard/alert_rule/instance/exporter 添加 @Version，MybatisPlusConfig 集成 OptimisticLockerInnerInterceptor
- [x] **异步任务超时**：DistributeTaskExecutor.checkTimeout() 已实现（已实现）
- [x] **部署并发锁**：DeploymentLockManager 已实现（已实现）
- [x] **Exporter 状态同步**：ExporterStatusScheduler 已实现（已实现）
- [x] **实例健康检查**：InstanceHealthScheduler 每5分钟检查 /-/healthy
- [x] **静默规则执行**：AlertEvaluationScheduler 评估告警时检查活跃静默规则
- [x] **HikariCP 泄漏检测**：添加 `leak-detection-threshold: 30000` 配置
- [x] **数据库索引补充**：V9 迁移脚本添加 4 个索引（alert_rule/task_detail/alert_history/query_history）
- [x] **数据库外键约束**：V11 迁移脚本添加 CASCADE 外键（sys_user_role/sys_role_permission/prom_workspace_dashboard）
- [x] **错误信息泄露**：添加 `sanitizeErrorMessage()` 方法，清洗 SSH 密码等敏感信息
- [x] **Swagger 生产禁用**：application-prod.yml 添加 springdoc.enabled=false + knife4j.production=true
- [x] **响应格式统一**：PageResult 添加 list/pageNum/pageSize 别名，兼容前后端

#### Agent1 前端
- [x] **TypeScript 类型完善**：新增 PrometheusInstantResult/RangeResult/VectorItem/MatrixItem 等接口
- [x] **错误处理改进**：DashboardGrid 改用 Promise.allSettled + 分级提示；PromQLEditor 添加指标加载失败 warning（防重复弹窗）
- [x] **魔法数字提取**：DashboardGrid 提取 SECONDS_PER_HOUR/DAY/WEEK 常量
- [x] **注册页 TODO**：添加详细 TODO 标记说明后端接口依赖，保留 Mock 功能
- [x] **分页参数对齐**：permission.ts API 函数添加 page/size 参数；审计日志页面添加分页组件

### P3 — 低优先级 / 可选优化

- [x] PromQL 语法校验增强（前端 @prometheus-io/codemirror-promql 官方插件）
- [x] 告警收敛/降噪（AlertGroupManager: group_wait/group_interval/repeat_interval）
- [x] 集群拓扑实时刷新（WebSocket /ws/cluster-topology 推送）
- [x] 大数据量虚拟列表（评估后保留服务端分页，已满足需求）
- [x] 前端 HTTP 缓存优化（withCache 工具: permissions 5min, dashboardTemplate/promqlTemplate 10min）
- [x] 仪表盘 JSON 导入/导出（兼容 Grafana 格式，POST /dashboards/import + GET /dashboards/{id}/export?format=grafana）
- [x] 指标元数据自动同步（MetadataScheduler 每30分钟从在线实例同步 /api/v1/metadata）
- [ ] 集群节点自动发现（Consul/K8s）— 规划中

---

## 修复统计

| 优先级 | 总计 | 已完成 | 剩余 |
|--------|------|--------|------|
| P0 严重 | 5 | **5** | 0 |
| P1 高 | 17 | **17** | 0 |
| P2 中 | 21 | **21** | 0 |
| P3 低 | 8 | **7** | 1 |
| **合计** | **51** | **50** | **1** |

> P0/P1/P2 全部清零，P3 完成 88%（仅剩集群节点自动发现）

---

## 已完成迭代

- [x] 迭代 1 — 基础骨架
- [x] 迭代 2 — 核心功能
- [x] 迭代 3 — 仪表盘模块测试与 Bug 修复
- [x] 迭代 4 — PromQL 模板体系增强
- [x] 迭代 5 — 指标查询实例选择器
- [x] 迭代 6 — 指标查询页面 UI 优化
- [x] 迭代 7 — 全面审查与优化
