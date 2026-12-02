export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0 || !isFinite(bytes)) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1)
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

export function formatNumber(n: number | null | undefined): string {
  if (n === null || n === undefined) return '—'
  return n.toLocaleString()
}

export function formatPct(n: number | null | undefined, decimals = 1): string {
  if (n === null || n === undefined) return '—'
  return `${n.toFixed(decimals)}%`
}

// Guards against null, undefined, and NaN
export function formatMetric(n: number | null | undefined, decimals = 4): string {
  if (n === null || n === undefined || Number.isNaN(n) || !isFinite(n)) return '—'
  return n.toFixed(decimals)
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—'
  try {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
    })
  } catch { return '—' }
}

export function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return '—'
  try {
    return new Date(dateStr).toLocaleString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    })
  } catch { return '—' }
}

export function severityColor(severity: string): string {
  switch (severity) {
    case 'critical': return 'badge-red'
    case 'high':     return 'badge-red'
    case 'moderate': return 'badge-yellow'
    case 'low':      return 'badge-green'
    default:         return 'badge-gray'
  }
}

export function statusColor(status: string): string {
  switch (status) {
    case 'completed':  return 'badge-green'
    case 'running':
    case 'evaluating': return 'badge-blue'
    case 'queued':     return 'badge-gray'
    case 'failed':     return 'badge-red'
    default:           return 'badge-gray'
  }
}

export function gradeColor(grade: string): string {
  switch (grade) {
    case 'A': return 'text-emerald-600'
    case 'B': return 'text-indigo-600'
    case 'C': return 'text-amber-600'
    case 'D': return 'text-orange-600'
    case 'F': return 'text-red-600'
    default:  return 'text-slate-500'
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/** Safe metric display — handles null, undefined, NaN, Infinity */
export function safeMetric(
  v: unknown,
  decimals = 4,
  fallback = '—'
): string {
  if (v === null || v === undefined) return fallback
  const n = Number(v)
  if (Number.isNaN(n) || !isFinite(n)) return fallback
  return n.toFixed(decimals)
}
