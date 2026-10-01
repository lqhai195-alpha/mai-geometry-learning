import type { ManagedStudent } from './managementModels'

export function formatActivity(timestamp: number | null) {
  if (!timestamp) return 'Chưa có hoạt động'
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(timestamp * 1000))
}

export function formatScore10(value: number | null) {
  return value === null ? '—' : `${value.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/10`
}

export function progressAverage(student: ManagedStudent) {
  if (student.progress.length === 0) return 0
  return Math.round(student.progress.reduce((sum, item) => sum + item.percent, 0) / student.progress.length)
}
