import type { UnitFormat } from '@/types/prometheus/query'

export interface FormatResult {
  text: string
  value: number
  suffix: string
}

export function formatValue(raw: number, format: UnitFormat): FormatResult {
  if (raw == null || isNaN(raw)) {
    return { text: 'N/A', value: 0, suffix: '' }
  }

  switch (format) {
    case 'percent':
      return { text: raw.toFixed(2) + '%', value: raw, suffix: '%' }

    case 'bytes_iec': {
      const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB']
      let val = Math.abs(raw)
      let idx = 0
      while (val >= 1024 && idx < units.length - 1) {
        val /= 1024
        idx++
      }
      const sign = raw < 0 ? '-' : ''
      return { text: sign + val.toFixed(2) + ' ' + units[idx], value: val, suffix: units[idx] }
    }

    case 'duration': {
      const abs = Math.abs(raw)
      const sign = raw < 0 ? '-' : ''
      if (abs < 0.001) {
        const us = abs * 1_000_000
        return { text: sign + us.toFixed(2) + ' \u00B5s', value: us, suffix: '\u00B5s' }
      }
      if (abs < 1) {
        const ms = abs * 1000
        return { text: sign + ms.toFixed(2) + ' ms', value: ms, suffix: 'ms' }
      }
      if (abs < 60) {
        return { text: sign + abs.toFixed(2) + ' s', value: abs, suffix: 's' }
      }
      if (abs < 3600) {
        const min = abs / 60
        return { text: sign + min.toFixed(2) + ' min', value: min, suffix: 'min' }
      }
      if (abs < 86400) {
        const h = abs / 3600
        return { text: sign + h.toFixed(2) + ' h', value: h, suffix: 'h' }
      }
      const d = abs / 86400
      return { text: sign + d.toFixed(2) + ' d', value: d, suffix: 'd' }
    }

    case 'bps': {
      const units = ['bps', 'Kbps', 'Mbps', 'Gbps', 'Tbps']
      let val = Math.abs(raw)
      let idx = 0
      while (val >= 1000 && idx < units.length - 1) {
        val /= 1000
        idx++
      }
      const sign = raw < 0 ? '-' : ''
      return { text: sign + val.toFixed(2) + ' ' + units[idx], value: val, suffix: units[idx] }
    }

    case 'ops':
      return { text: raw.toFixed(2) + ' ops/s', value: raw, suffix: 'ops/s' }

    case 'number': {
      const abs = Math.abs(raw)
      const sign = raw < 0 ? '-' : ''
      if (abs >= 1_000_000_000) {
        return { text: sign + (abs / 1_000_000_000).toFixed(2) + 'G', value: abs / 1_000_000_000, suffix: 'G' }
      }
      if (abs >= 1_000_000) {
        return { text: sign + (abs / 1_000_000).toFixed(2) + 'M', value: abs / 1_000_000, suffix: 'M' }
      }
      if (abs >= 1_000) {
        return { text: sign + (abs / 1_000).toFixed(2) + 'K', value: abs / 1_000, suffix: 'K' }
      }
      return { text: sign + abs.toFixed(2), value: abs, suffix: '' }
    }

    case 'none':
    default:
      return { text: raw.toFixed(2), value: raw, suffix: '' }
  }
}

export function getAxisFormatter(format: UnitFormat): (value: number) => string {
  return (value: number) => formatValue(value, format).text
}
