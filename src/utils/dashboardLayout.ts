/**
 * Dashboard widget layout management.
 * Allows users to reorder and toggle widgets via drag-and-drop.
 */

export interface DashboardWidget {
  id: string
  name: string
  visible: boolean
  order: number
}

const LAYOUT_KEY = 'deu_dashboard_layout'

export const DEFAULT_WIDGETS: DashboardWidget[] = [
  { id: 'balance', name: 'Balance Card', visible: true, order: 0 },
  { id: 'accounts', name: 'My Accounts', visible: true, order: 1 },
  { id: 'transactions', name: 'Recent Transactions', visible: true, order: 2 },
  { id: 'quickActions', name: 'Quick Actions', visible: true, order: 3 },
  { id: 'billPayments', name: 'Bill Payments', visible: true, order: 4 },
  { id: 'investments', name: 'Investment CTA', visible: true, order: 5 },
  { id: 'spending', name: 'Spending Overview', visible: true, order: 6 },
]

export function getDashboardLayout(userId: string): DashboardWidget[] {
  const data = localStorage.getItem(`${LAYOUT_KEY}_${userId}`)
  if (data) {
    try {
      const saved = JSON.parse(data) as DashboardWidget[]
      // Merge with defaults in case new widgets were added
      const savedIds = saved.map(w => w.id)
      const merged = [...saved]
      DEFAULT_WIDGETS.forEach(dw => {
        if (!savedIds.includes(dw.id)) merged.push(dw)
      })
      return merged.sort((a, b) => a.order - b.order)
    } catch { /* */ }
  }
  return DEFAULT_WIDGETS
}

export function saveDashboardLayout(userId: string, widgets: DashboardWidget[]): void {
  localStorage.setItem(`${LAYOUT_KEY}_${userId}`, JSON.stringify(widgets))
}

export function reorderWidgets(widgets: DashboardWidget[], fromIndex: number, toIndex: number): DashboardWidget[] {
  const result = [...widgets]
  const [moved] = result.splice(fromIndex, 1)
  result.splice(toIndex, 0, moved)
  return result.map((w, i) => ({ ...w, order: i }))
}

export function toggleWidget(widgets: DashboardWidget[], widgetId: string): DashboardWidget[] {
  return widgets.map(w => w.id === widgetId ? { ...w, visible: !w.visible } : w)
}
