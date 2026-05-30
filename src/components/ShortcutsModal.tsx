import { shortcuts } from '../utils/shortcuts'
import './ShortcutsModal.css'

interface ShortcutsModalProps {
  onClose: () => void
}

export default function ShortcutsModal({ onClose }: ShortcutsModalProps) {
  return (
    <div className="shortcuts-overlay" onClick={onClose}>
      <div className="shortcuts-modal" onClick={(e) => e.stopPropagation()}>
        <h3>⌨️ Keyboard Shortcuts</h3>
        <p className="shortcuts-subtitle">Use these shortcuts to navigate quickly</p>
        <div className="shortcuts-list">
          {shortcuts.map((s, i) => (
            <div key={i} className="shortcut-item">
              <span className="shortcut-desc">{s.description}</span>
              <kbd className="shortcut-key">
                {s.ctrl && <span className="key-mod">⌘</span>}
                <span className="key-char">{s.key.toUpperCase()}</span>
              </kbd>
            </div>
          ))}
        </div>
        <p className="shortcuts-hint">Press <kbd>/</kbd> anytime to show this panel</p>
      </div>
    </div>
  )
}
