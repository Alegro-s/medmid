import { useRef, useState } from 'react'

export default function DraggablePanel({ children, title, className = '', defaultTilt = 0 }) {
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const [rot, setRot] = useState(defaultTilt)
  const dragging = useRef(false)
  const rotating = useRef(false)
  const start = useRef({ x: 0, y: 0, px: 0, py: 0, r0: 0, cx: 0, cy: 0 })

  const onDragDown = (e) => {
    dragging.current = true
    start.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onDragMove = (e) => {
    if (!dragging.current) return
    setPos({
      x: start.current.px + (e.clientX - start.current.x),
      y: start.current.py + (e.clientY - start.current.y),
    })
  }

  const onDragUp = (e) => {
    dragging.current = false
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch (_) {}
  }

  const onRotateDown = (e) => {
    e.stopPropagation()
    rotating.current = true
    const rect = e.currentTarget.parentElement?.getBoundingClientRect()
    const cx = rect ? rect.left + rect.width / 2 : e.clientX
    const cy = rect ? rect.top + rect.height / 2 : e.clientY
    start.current = {
      cx,
      cy,
      r0: rot,
      x: e.clientX,
      y: e.clientY,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onRotateMove = (e) => {
    if (!rotating.current) return
    const a0 = Math.atan2(start.current.y - start.current.cy, start.current.x - start.current.cx)
    const a1 = Math.atan2(e.clientY - start.current.cy, e.clientX - start.current.cx)
    setRot(start.current.r0 + ((a1 - a0) * 180) / Math.PI)
  }

  const onRotateUp = (e) => {
    rotating.current = false
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch (_) {}
  }

  const reset = () => {
    setPos({ x: 0, y: 0 })
    setRot(defaultTilt)
  }

  return (
    <div
      className={`draggable-panel-wrap ${className}`}
      style={{
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0) rotate(${rot}deg)`,
      }}
    >
      <div className="draggable-panel app-surface">
        <div className="draggable-panel-chrome">
          <div
            className="draggable-panel-handle"
            onPointerDown={onDragDown}
            onPointerMove={onDragMove}
            onPointerUp={onDragUp}
            onPointerCancel={onDragUp}
            title="Перетащите"
          >
            <span className="draggable-dots" />
            {title && <span className="draggable-title">{title}</span>}
          </div>
          <div className="draggable-panel-actions">
            <button type="button" className="draggable-rotate-btn" onPointerDown={onRotateDown} onPointerMove={onRotateMove} onPointerUp={onRotateUp} onPointerCancel={onRotateUp} title="Повернуть">
              ↻
            </button>
            <button type="button" className="draggable-reset-btn" onClick={reset} title="Сбросить">
              ⊙
            </button>
          </div>
        </div>
        <div className="draggable-panel-body">{children}</div>
      </div>
    </div>
  )
}
