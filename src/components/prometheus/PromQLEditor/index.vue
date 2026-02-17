<template>
  <div class="promql-editor">
    <div class="editor-toolbar">
      <el-button size="small" @click="showTemplateBrowser = true">
        <el-icon><Document /></el-icon>模板库
      </el-button>
      <el-dropdown v-if="history.length > 0" trigger="click" max-height="300" @command="applyHistoryItem">
        <el-button size="small">
          <el-icon><Clock /></el-icon>历史查询
          <el-icon class="el-icon--right"><ArrowDown /></el-icon>
        </el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item v-for="item in history.slice(0, 15)" :key="item.id" :command="item.query">
              <div style="max-width: 360px">
                <div class="font-mono text-xs" style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap">{{ item.query }}</div>
                <div class="text-xs" style="color: #999">{{ item.executedAt }}</div>
              </div>
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
      <el-button type="primary" size="small" :loading="executing" @click="handleExecute">
        <el-icon><CaretRight /></el-icon>执行查询
      </el-button>
      <el-button size="small" @click="handleFormat">格式化</el-button>
      <el-button size="small" @click="handleClear">清空</el-button>
    </div>
    <div ref="editorRef" class="editor-container"></div>
    <div class="editor-footer">
      <div v-if="validationResult.message" class="editor-validation" :class="validationResult.severity">
        <el-icon v-if="validationResult.severity === 'error'"><CircleCloseFilled /></el-icon>
        <el-icon v-else><WarningFilled /></el-icon>
        <span>{{ validationResult.message }}</span>
      </div>
      <div class="editor-hint">
        <span>Ctrl+Enter 执行查询</span>
      </div>
    </div>

    <TemplateBrowser v-model:visible="showTemplateBrowser" @apply="handleTemplateApply" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted, watch } from 'vue'
import { EditorView, keymap, placeholder as cmPlaceholder } from '@codemirror/view'
import { EditorState } from '@codemirror/state'
import { autocompletion } from '@codemirror/autocomplete'
import { PromQLExtension } from '@prometheus-io/codemirror-promql'
import { CaretRight, WarningFilled, CircleCloseFilled, Clock, ArrowDown, Document } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { fetchMetricNames } from '@/api/prometheus/query'
import type { QueryHistory, UnitFormat } from '@/types/prometheus'
import TemplateBrowser from './TemplateBrowser.vue'

interface ValidationResult {
  message: string
  severity: 'error' | 'warning' | ''
}

const props = defineProps<{
  modelValue?: string
  executing?: boolean
  history?: QueryHistory[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'execute': [query: string]
  'template-apply': [payload: { query: string; unit: string; unitFormat: UnitFormat }]
}>()

const editorRef = ref<HTMLElement>()
const showTemplateBrowser = ref(false)
const validationResult = reactive<ValidationResult>({ message: '', severity: '' })
let editorView: EditorView | null = null

const history = ref<QueryHistory[]>([])
watch(() => props.history, (val) => {
  history.value = val || []
}, { immediate: true })

const metricNames = ref<string[]>([])
let metricLoadErrorShown = false

const promqlFunctions = [
  'rate', 'irate', 'increase', 'sum', 'avg', 'min', 'max', 'count',
  'histogram_quantile', 'label_replace', 'label_join', 'abs', 'ceil', 'floor',
  'round', 'clamp', 'clamp_max', 'clamp_min', 'delta', 'deriv', 'exp', 'ln',
  'log2', 'log10', 'sqrt', 'time', 'timestamp', 'vector', 'sort', 'sort_desc',
  'topk', 'bottomk', 'stddev', 'stdvar', 'absent', 'changes', 'resets',
  'predict_linear', 'holt_winters', 'quantile_over_time', 'avg_over_time',
  'min_over_time', 'max_over_time', 'sum_over_time', 'count_over_time'
]

// Expected argument counts for known PromQL functions
const functionArgCounts: Record<string, number | [number, number]> = {
  rate: 1, irate: 1, increase: 1, delta: 1, deriv: 1,
  abs: 1, ceil: 1, floor: 1, exp: 1, ln: 1, log2: 1, log10: 1, sqrt: 1,
  time: 0, timestamp: 1, vector: 1,
  sort: 1, sort_desc: 1, absent: 1, changes: 1, resets: 1,
  round: [1, 2], clamp: 3, clamp_max: 2, clamp_min: 2,
  histogram_quantile: 2, predict_linear: 2, holt_winters: 3,
  label_replace: 5, label_join: [3, 99],
  topk: 2, bottomk: 2,
  sum: 1, avg: 1, min: 1, max: 1, count: 1, stddev: 1, stdvar: 1,
  quantile_over_time: 2, avg_over_time: 1, min_over_time: 1,
  max_over_time: 1, sum_over_time: 1, count_over_time: 1
}

const promqlCompletions = (context: any) => {
  const word = context.matchBefore(/[\w_]+/)
  if (!word) return null
  const options = [
    ...metricNames.value.map(name => ({ label: name, type: 'variable', detail: 'metric' })),
    ...promqlFunctions.map(fn => ({ label: fn, type: 'function', detail: 'function', apply: fn + '(' }))
  ]
  return { from: word.from, options, validFor: /[\w_]*/ }
}

onMounted(async () => {
  try {
    const namesRes: any = await fetchMetricNames()
    const nameData = namesRes?.data?.list || namesRes?.data || []
    metricNames.value = (Array.isArray(nameData) ? nameData : []).map((item: any) => typeof item === 'string' ? item : item.name || item)
  } catch (e) {
    if (!metricLoadErrorShown) {
      metricLoadErrorShown = true
      ElMessage.warning('指标加载失败，请检查数据源连接')
    }
  }

  if (!editorRef.value) return

  // Configure PromQL language extension with syntax highlighting & autocomplete
  const promqlExtension = new PromQLExtension()

  const state = EditorState.create({
    doc: props.modelValue || '',
    extensions: [
      promqlExtension.asExtension(),
      autocompletion({ override: [promqlCompletions] }),
      cmPlaceholder('输入 PromQL 表达式，例如: rate(http_requests_total[5m])'),
      keymap.of([{ key: 'Ctrl-Enter', run: () => { handleExecute(); return true } }]),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          const value = update.state.doc.toString()
          emit('update:modelValue', value)
          const result = validatePromQL(value)
          validationResult.message = result.message
          validationResult.severity = result.severity
        }
      }),
      EditorView.theme({
        '&': { fontSize: '14px', border: '1px solid var(--el-border-color)', borderRadius: '4px' },
        '.cm-content': { padding: '8px 12px', minHeight: '80px', fontFamily: 'monospace' },
        '.cm-focused': { outline: 'none' },
        '&.cm-focused': { borderColor: 'var(--el-color-primary)' }
      })
    ]
  })
  editorView = new EditorView({ state, parent: editorRef.value })
})

onUnmounted(() => {
  editorView?.destroy()
})

watch(() => props.modelValue, (val) => {
  if (editorView && val !== editorView.state.doc.toString()) {
    editorView.dispatch({
      changes: { from: 0, to: editorView.state.doc.length, insert: val || '' }
    })
  }
})

const countFunctionArgs = (argsStr: string): number => {
  if (!argsStr.trim()) return 0
  let depth = 0
  let bracketDepth = 0
  let braceDepth = 0
  let count = 1
  for (const ch of argsStr) {
    if (ch === '(') depth++
    else if (ch === ')') depth--
    else if (ch === '[') bracketDepth++
    else if (ch === ']') bracketDepth--
    else if (ch === '{') braceDepth++
    else if (ch === '}') braceDepth--
    else if (ch === ',' && depth === 0 && bracketDepth === 0 && braceDepth === 0) count++
  }
  return count
}

const extractFunctionCalls = (query: string): { name: string; args: string }[] => {
  const results: { name: string; args: string }[] = []
  const fnCallRegex = /\b([a-zA-Z_]\w*)\s*\(/g
  let match: RegExpExecArray | null
  while ((match = fnCallRegex.exec(query)) !== null) {
    const fnName = match[1]
    const startIdx = match.index + match[0].length
    let depth = 1
    let i = startIdx
    while (i < query.length && depth > 0) {
      if (query[i] === '(') depth++
      else if (query[i] === ')') depth--
      i++
    }
    if (depth === 0) {
      const argsStr = query.substring(startIdx, i - 1)
      results.push({ name: fnName, args: argsStr })
    }
  }
  return results
}

const validatePromQL = (query: string): ValidationResult => {
  if (!query.trim()) return { message: '', severity: '' }

  const open = (query.match(/\(/g) || []).length
  const close = (query.match(/\)/g) || []).length
  if (open !== close) return { message: `括号不匹配: ${open} 个左括号, ${close} 个右括号`, severity: 'error' }

  const openBracket = (query.match(/\[/g) || []).length
  const closeBracket = (query.match(/\]/g) || []).length
  if (openBracket !== closeBracket) return { message: '方括号不匹配', severity: 'error' }

  const openBrace = (query.match(/\{/g) || []).length
  const closeBrace = (query.match(/\}/g) || []).length
  if (openBrace !== closeBrace) return { message: '花括号不匹配', severity: 'error' }

  const rangeVectorMatches = query.match(/\[[^\]]*\]/g)
  if (rangeVectorMatches) {
    for (const rv of rangeVectorMatches) {
      const inner = rv.slice(1, -1).trim()
      if (!inner) {
        return { message: '范围向量选择器不能为空，例如: [5m]', severity: 'error' }
      }
      if (!/^\d+[smhdwy]$/.test(inner)) {
        return { message: `无效的范围向量语法 "${rv}"，应使用如 [5m], [1h], [30s] 格式`, severity: 'error' }
      }
    }
  }

  const braceBlocks = query.match(/\{[^}]*\}/g)
  if (braceBlocks) {
    for (const block of braceBlocks) {
      const inner = block.slice(1, -1).trim()
      if (!inner) continue
      const matchers = inner.split(',')
      for (const m of matchers) {
        const trimmed = m.trim()
        if (!trimmed) continue
        if (!/^[a-zA-Z_]\w*\s*(=~|!~|!=|=)\s*"[^"]*"$/.test(trimmed)) {
          return { message: `无效的标签匹配器: "${trimmed}"，格式应为 key="value" 或 key=~"regex"`, severity: 'error' }
        }
      }
    }
  }

  const fnCalls = extractFunctionCalls(query)
  for (const call of fnCalls) {
    const fnLower = call.name.toLowerCase()
    if (fnLower === 'by' || fnLower === 'without' || fnLower === 'on' || fnLower === 'ignoring' || fnLower === 'group_left' || fnLower === 'group_right') {
      continue
    }
    if (!promqlFunctions.includes(fnLower) && !metricNames.value.includes(call.name)) {
      if (/^[a-zA-Z_]\w*$/.test(call.name)) {
        const argCount = countFunctionArgs(call.args)
        if (argCount > 0 && call.args.trim()) {
          return { message: `未知函数: "${call.name}"，请检查拼写`, severity: 'warning' }
        }
      }
    }

    if (promqlFunctions.includes(fnLower)) {
      const expected = functionArgCounts[fnLower]
      if (expected !== undefined) {
        const actualArgs = countFunctionArgs(call.args)
        if (typeof expected === 'number') {
          if (expected === 0 && call.args.trim() !== '') {
            return { message: `函数 "${call.name}" 不需要参数`, severity: 'error' }
          }
          if (expected > 0 && actualArgs !== expected) {
            return { message: `函数 "${call.name}" 需要 ${expected} 个参数，但提供了 ${actualArgs} 个`, severity: 'error' }
          }
        } else {
          const [minArgs, maxArgs] = expected
          if (actualArgs < minArgs || actualArgs > maxArgs) {
            return { message: `函数 "${call.name}" 需要 ${minArgs}-${maxArgs} 个参数，但提供了 ${actualArgs} 个`, severity: 'error' }
          }
        }
      }
    }
  }

  for (const call of fnCalls) {
    const fnLower = call.name.toLowerCase()
    if (['rate', 'irate', 'increase', 'delta', 'deriv', 'changes', 'resets'].includes(fnLower)) {
      if (!call.args.includes('[')) {
        return { message: `函数 "${call.name}" 的参数应包含范围向量选择器，例如: ${call.name}(metric[5m])`, severity: 'warning' }
      }
    }
  }

  return { message: '', severity: '' }
}

const handleExecute = () => {
  const query = editorView?.state.doc.toString() || ''
  if (!query.trim()) {
    validationResult.message = '请输入 PromQL 表达式'
    validationResult.severity = 'error'
    return
  }
  if (validationResult.severity === 'error') return
  emit('execute', query)
}

const handleFormat = () => {
  if (!editorView) return
  let text = editorView.state.doc.toString()
  text = text.replace(/\s+/g, ' ').trim()
  text = text.replace(/\)\s*(by|without)\s*\(([^)]*)\)/gi, (_match, keyword, labels) => {
    return `)\n  ${keyword}(${labels.trim()})`
  })
  let formatted = ''
  let indent = 0
  const indentStr = '  '
  let i = 0
  while (i < text.length) {
    const ch = text[i]
    if (ch === '(' && i > 0) {
      const beforeParen = text.substring(0, i).match(/[a-zA-Z_]\w*$/)
      if (beforeParen) {
        formatted += ch
        indent++
        const rest = text.substring(i + 1).trimStart()
        const nextIsFn = /^[a-zA-Z_]\w*\s*\(/.test(rest)
        if (nextIsFn && indent > 1) {
          formatted += '\n' + indentStr.repeat(indent)
        }
      } else {
        formatted += ch
        indent++
      }
    } else if (ch === ')') {
      indent = Math.max(0, indent - 1)
      formatted += ch
    } else {
      formatted += ch
    }
    i++
  }
  editorView.dispatch({
    changes: { from: 0, to: editorView.state.doc.length, insert: formatted }
  })
}

const handleClear = () => {
  if (!editorView) return
  editorView.dispatch({
    changes: { from: 0, to: editorView.state.doc.length, insert: '' }
  })
  validationResult.message = ''
  validationResult.severity = ''
}

const handleTemplateApply = (payload: { query: string; unit: string; unitFormat: UnitFormat }) => {
  if (editorView) {
    editorView.dispatch({
      changes: { from: 0, to: editorView.state.doc.length, insert: payload.query }
    })
    emit('update:modelValue', payload.query)
  }
  emit('template-apply', payload)
}

const applyHistoryItem = (query: string) => {
  if (editorView) {
    editorView.dispatch({
      changes: { from: 0, to: editorView.state.doc.length, insert: query }
    })
    emit('update:modelValue', query)
  }
}
</script>

<style scoped>
.promql-editor {
  width: 100%;
}
.editor-toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
  align-items: center;
}
.editor-container {
  width: 100%;
}
.editor-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 4px;
  min-height: 20px;
}
.editor-validation {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
}
.editor-validation.error {
  color: var(--el-color-danger);
}
.editor-validation.warning {
  color: var(--el-color-warning);
}
.editor-hint {
  font-size: 12px;
  color: var(--el-text-color-placeholder);
  margin-left: auto;
}
</style>
