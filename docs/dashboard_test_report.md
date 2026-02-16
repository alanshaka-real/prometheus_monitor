# 可视化仪表盘模块 - 单元测试报告与Bug修复计划

**测试日期**: 2026-02-15
**测试范围**: 可视化仪表盘 (Dashboard) 及全部子模块
**测试方法**: 代码级静态审查 + 逻辑分析

---

## 一、测试范围

| 子模块 | 文件路径 | 功能 |
|--------|----------|------|
| 仪表盘列表 | `views/prometheus/dashboard/index.vue` | 搜索/筛选/收藏/CRUD |
| 仪表盘编辑器 | `views/prometheus/dashboard/editor/index.vue` | 面板配置/添加/保存 |
| 仪表盘查看器 | `views/prometheus/dashboard/viewer/index.vue` | 只读展示/导出/发布 |
| 模板管理 | `views/prometheus/dashboard/template/index.vue` | 模板浏览/预览/创建 |
| 监控大屏 | `views/prometheus/dashboard/bigscreen/index.vue` | 全屏展示/告警滚动 |
| 仪表盘网格 | `components/prometheus/DashboardGrid/index.vue` | 面板布局/拖拽 |
| 指标图表 | `components/prometheus/MetricChart/index.vue` | ECharts渲染 |
| 时间范围选择 | `components/prometheus/TimeRangeSelector/index.vue` | 时间范围/自动刷新 |
| 模板向导 | `components/prometheus/DashboardTemplateWizard/index.vue` | 3步创建向导 |
| 面板浏览器 | `components/prometheus/PanelBrowser/index.vue` | 面板模板选取 |
| API层 | `api/prometheus/dashboard.ts`, `panel.ts`, `workspace.ts` | 后端接口调用 |
| 状态管理 | `store/modules/prometheus/dashboard.ts` | Pinia Store |

---

## 二、发现的Bug清单

### 严重 (Critical) - 功能不可用

#### BUG-C1: 时间范围选择器不影响图表查询
- **位置**: `DashboardGrid/index.vue:78-80`, `viewer/index.vue:38`
- **现象**: Viewer页面的TimeRangeSelector选择不同时间范围后，图表数据不会改变
- **原因**: DashboardGrid内部硬编码 `start = end - 3600`(固定最近1小时)，timeRange prop 未传入也未使用
- **影响**: 时间范围选择器完全失效，用户无法查看不同时间段的数据

#### BUG-C2: 缺少饼图(pie)、表格(table)、文本(text)、热力图(heatmap) 图表类型实现
- **位置**: `MetricChart/index.vue:149-155`
- **现象**: 编辑器支持选择这些图表类型，但MetricChart的`buildOption()`只处理line/bar/gauge/stat
- **原因**: 缺少对应的option构建函数，fallthrough到默认的line/bar处理
- **影响**: 用户选择pie/table/text/heatmap类型后图表显示异常

#### BUG-C3: 阈值标记线不渲染
- **位置**: `MetricChart/index.vue:105`
- **现象**: 设置阈值后，图表上不显示阈值虚线
- **原因**: `markLine`放在option根级别，ECharts要求markLine必须在series内部
- **影响**: 阈值可视化功能完全失效

#### BUG-C4: 自动刷新定时器不启动
- **位置**: `TimeRangeSelector/index.vue:66-71`
- **现象**: 组件初始化时传入`autoRefresh=30`，但自动刷新不会开始
- **原因**: watch监听`refreshInterval`变化，但组件挂载时ref初始化不触发watch(缺少`immediate: true`)
- **影响**: 查看器的自动刷新功能失效

### 高 (High) - 功能有缺陷

#### BUG-H1: 收藏状态不持久化
- **位置**: `dashboard/index.vue:93`
- **现象**: 点击收藏星标后刷新页面，收藏状态丢失
- **原因**: `toggleFavorite`仅修改本地ref，未调用后端API保存
- **影响**: 收藏功能形同虚设

#### BUG-H2: 编辑器保存仅发送name和panels，丢失其他字段
- **位置**: `editor/index.vue:418`
- **现象**: 保存仪表盘时description、tags、timeRange、refreshInterval字段丢失
- **原因**: `handleSave`只构建`{ name, panels }`数据
- **影响**: 编辑已有仪表盘时会丢失描述、标签等信息

#### BUG-H3: 编辑器缺少描述和标签编辑功能
- **位置**: `editor/index.vue:9`
- **现象**: 编辑器只有名称输入框，无法编辑描述和标签
- **原因**: 设计缺失
- **影响**: 用户只能通过模板向导设置描述和标签

#### BUG-H4: DashboardGrid无自动刷新机制
- **位置**: `DashboardGrid/index.vue`
- **现象**: 图表数据加载一次后不会自动更新
- **原因**: 组件缺少refresh方法和定时刷新逻辑
- **影响**: 无法实时监控

#### BUG-H5: Viewer刷新不刷新图表数据
- **位置**: `viewer/index.vue:115`
- **现象**: 点击刷新或时间范围变化时，图表数据不更新
- **原因**: `handleRefresh`只重载仪表盘配置，DashboardGrid的deep watcher不会触发(panels引用没变)
- **影响**: 手动刷新功能失效

#### BUG-H6: 监控大屏统计数据为硬编码Mock
- **位置**: `bigscreen/index.vue:110-124`
- **现象**: 顶部10个统计卡片始终显示固定数值
- **原因**: `topStats`和`bottomStats`是硬编码静态数据，未从Prometheus查询
- **影响**: 大屏展示的统计数据不真实

#### BUG-H7: 大屏告警不自动刷新
- **位置**: `bigscreen/index.vue:196-199`
- **现象**: 告警滚动条内容不更新
- **原因**: 10秒定时器只刷新图表数据，未包含`loadAlerts()`调用
- **影响**: 新告警无法及时在大屏展示

#### BUG-H8: 模板向导面板布局计算错误
- **位置**: `DashboardTemplateWizard/index.vue:204-208`
- **现象**: 从模板创建仪表盘时面板位置重叠
- **原因**: y偏移用当前面板高度而非前一行高度来累加
- **影响**: 面板布局错乱

### 中 (Medium) - 用户体验问题

#### BUG-M1: 仪表盘列表无加载状态
- **位置**: `dashboard/index.vue:18`
- **现象**: 数据加载过程中无loading提示，直接显示"暂无仪表盘"
- **原因**: `loading` ref已定义但未在模板中使用v-loading指令
- **影响**: 用户误以为没有数据

#### BUG-M2: 查看器无加载状态
- **位置**: `viewer/index.vue:38-39`
- **现象**: 加载仪表盘时无loading提示
- **原因**: `loading` ref已定义但未在模板中使用
- **影响**: 白屏等待体验差

#### BUG-M3: 编辑器加载已有仪表盘无loading
- **位置**: `editor/index.vue:241-254`
- **现象**: 编辑已有仪表盘时，页面先显示空的编辑器再突然填充数据
- **原因**: 缺少loading状态
- **影响**: 用户体验不流畅

#### BUG-M4: 面板配置缺少表单验证
- **位置**: `editor/index.vue:50-161`
- **现象**: PromQL可为空，直接提交空面板
- **原因**: 缺少el-form的rules校验
- **影响**: 可创建无效面板

#### BUG-M5: Pinia Dashboard Store完全未使用
- **位置**: `store/modules/prometheus/dashboard.ts`
- **现象**: Store定义了完整的状态管理但所有View直接调用API
- **原因**: 未集成
- **影响**: 数据不共享，跨组件状态不一致

---

## 三、Bug修复计划

### Phase 1: Critical Fixes (严重Bug修复)

| 序号 | Bug | 修复方案 | 涉及文件 |
|------|-----|---------|---------|
| 1 | BUG-C1 | DashboardGrid新增timeRange/step props，用于PromQL查询 | DashboardGrid, viewer |
| 2 | BUG-C2 | MetricChart添加pie/table/text/heatmap的option构建函数 | MetricChart |
| 3 | BUG-C3 | 将markLine从option根移到每个series内部 | MetricChart |
| 4 | BUG-C4 | watch加immediate:true | TimeRangeSelector |

### Phase 2: High Fixes (高级Bug修复)

| 序号 | Bug | 修复方案 | 涉及文件 |
|------|-----|---------|---------|
| 5 | BUG-H1 | 调用updateDashboard API持久化收藏状态 | dashboard/index.vue |
| 6 | BUG-H2/H3 | 编辑器增加description/tags输入框，save时包含全部字段 | editor/index.vue |
| 7 | BUG-H4/H5 | DashboardGrid暴露refresh方法，viewer调用 | DashboardGrid, viewer |
| 8 | BUG-H6 | 大屏统计卡片改用Prometheus instant query | bigscreen/index.vue |
| 9 | BUG-H7 | 定时器中加入loadAlerts()调用 | bigscreen/index.vue |
| 10 | BUG-H8 | 修正布局算法，用上一行最大高度累加 | DashboardTemplateWizard |

### Phase 3: Medium Fixes (中级Bug修复)

| 序号 | Bug | 修复方案 | 涉及文件 |
|------|-----|---------|---------|
| 11 | BUG-M1 | 列表容器加v-loading | dashboard/index.vue |
| 12 | BUG-M2 | 查看器加v-loading | viewer/index.vue |
| 13 | BUG-M3 | 编辑器加loading状态 | editor/index.vue |
| 14 | BUG-M4 | 面板配置Dialog加rules校验 | editor/index.vue |

---

## 四、预期效果

修复完成后：
- 时间范围选择器能实际控制图表查询时间段
- 所有8种图表类型均可正常渲染
- 阈值线在图表上可见
- 自动刷新功能正常工作
- 收藏状态持久化到数据库
- 仪表盘保存/编辑不丢失字段
- 大屏展示真实监控数据
- 面板布局正确
- 所有页面有loading状态提示
