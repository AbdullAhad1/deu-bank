import { useState } from 'react'
import { GripVertical, Eye, EyeOff, X, RotateCcw } from 'lucide-react'
import { DashboardWidget, DEFAULT_WIDGETS, saveDashboardLayout, reorderWidgets, toggleWidget } from '../utils/dashboardLayout'
import './WidgetCustomizer.css'

interface WidgetCustomizerProps {
  userId: string
  widgets: DashboardWidget[]
  onUpdate: (widgets: DashboardWidget[]) => void
  onClose: () => void
}

export default function WidgetCustomizer({ userId, widgets, onUpdate, onClose }: WidgetCustomizerProps) {
  const [localWidgets, setLocalWidgets] = useState(widgets)
  const [dragIndex, setDragIndex] = useState<number | null>(null)

  const handleDragStart = (index: number) => {
    setDragIndex(index)
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    if (dragIndex === null || dragIndex === index) return
    const reordered = reorderWidgets(localWidgets, dragIndex, index)
    setLocalWidgets(reordered)
    setDragIndex(index)
  }

  const handleDragEnd = () => {
    setDragIndex(null)
  }

  const handleToggle = (widgetId: string) => {
    const updated = toggleWidget(localWidgets, widgetId)
    setLocalWidgets(updated)
  }

  const handleSave = () => {
    saveDashboardLayout(userId, localWidgets)
    onUpdate(localWidgets)
    onClose()
  }

  const handleReset = () => {
    setLocalWidgets(DEFAULT_WIDGETS)
  }

  return (
    <div className="customizer-overlay" onClick={onClose}>
      <div className="customizer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="customizer-header">
          <h3>Customize Dashboard</h3>
          <button className="customizer-close" onClick={onClose}><X size={18} /></button>
        </div>
        <p className="customizer-desc">Drag to reorder widgets. Toggle visibility with the eye icon.</p>

        <div className="customizer-list">
          {localWidgets.map((widget, index) => (
            <div
              key={widget.id}
              className={`customizer-item ${dragIndex === index ? 'dragging' : ''} ${!widget.visible ? 'hidden-widget' : ''}`}
              draggable
              onDragStart={() => handleDragStart(index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDragEnd={handleDragEnd}
            >
              <div className="ci-grip"><GripVertical size={16} /></div>
              <span className="ci-name">{widget.name}</span>
              <button className="ci-toggle" onClick={() => handleToggle(widget.id)}>
                {widget.visible ? <Eye size={16} /> : <EyeOff size={16} />}
              </button>
            </div>
          ))}
        </div>

        <div className="customizer-actions">
          <button className="customizer-reset" onClick={handleReset}>
            <RotateCcw size={14} /> Reset Default
          </button>
          <button className="customizer-save" onClick={handleSave}>
            Save Layout
          </button>
        </div>
      </div>
    </div>
  )
}
