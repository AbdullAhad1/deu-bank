/**
 * Keyboard shortcuts for power users.
 * Cmd/Ctrl + key combinations for quick navigation.
 */

export interface Shortcut {
  key: string
  ctrl: boolean
  description: string
  action: string
}

export const shortcuts: Shortcut[] = [
  { key: 'd', ctrl: true, description: 'Go to Dashboard', action: 'Dashboard' },
  { key: 'a', ctrl: true, description: 'Go to Accounts', action: 'Accounts' },
  { key: 't', ctrl: true, description: 'Go to Transfers', action: 'Transfers' },
  { key: 'p', ctrl: true, description: 'Go to Payments', action: 'Payments' },
  { key: 'i', ctrl: true, description: 'Go to Investments', action: 'Investments' },
  { key: 'l', ctrl: true, description: 'Go to Loans', action: 'Loans' },
  { key: 'm', ctrl: true, description: 'Go to Messages', action: 'Messages' },
  { key: ',', ctrl: true, description: 'Go to Settings', action: 'Settings' },
  { key: 'k', ctrl: true, description: 'Open Search', action: 'search' },
  { key: 'n', ctrl: true, description: 'New Deposit', action: 'deposit' },
  { key: '/', ctrl: false, description: 'Show Shortcuts', action: 'shortcuts' },
]

export function setupKeyboardShortcuts(
  onNavigate: (page: string) => void,
  onAction: (action: string) => void
): () => void {
  const handler = (e: KeyboardEvent) => {
    // Don't trigger when typing in inputs
    const target = e.target as HTMLElement
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return

    const isMeta = e.metaKey || e.ctrlKey

    for (const shortcut of shortcuts) {
      if (shortcut.ctrl && isMeta && e.key.toLowerCase() === shortcut.key) {
        e.preventDefault()
        if (['search', 'deposit', 'shortcuts'].includes(shortcut.action)) {
          onAction(shortcut.action)
        } else {
          onNavigate(shortcut.action)
        }
        return
      }
      if (!shortcut.ctrl && !isMeta && e.key === shortcut.key) {
        e.preventDefault()
        onAction(shortcut.action)
        return
      }
    }
  }

  window.addEventListener('keydown', handler)
  return () => window.removeEventListener('keydown', handler)
}
