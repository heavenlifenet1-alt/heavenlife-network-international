import { useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

const FloatingDownloadButton = () => {
  const location = useLocation()
  const { t } = useTranslation()
  const [pos, setPos] = useState(null)
  const buttonRef = useRef(null)
  const dragState = useRef(null)
  const suppressClick = useRef(false)

  if (location.pathname === '/download') {
    return null
  }

  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return
    const el = buttonRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    dragState.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.left,
      origY: rect.top,
      width: rect.width,
      height: rect.height,
      moved: false
    }
    suppressClick.current = false

    const onMove = (ev) => {
      const drag = dragState.current
      if (!drag || ev.pointerId !== drag.pointerId) return
      const dx = ev.clientX - drag.startX
      const dy = ev.clientY - drag.startY
      if (!drag.moved && Math.hypot(dx, dy) < 5) return
      drag.moved = true

      const margin = 8
      const x = Math.min(Math.max(drag.origX + dx, margin), window.innerWidth - drag.width - margin)
      const y = Math.min(Math.max(drag.origY + dy, margin), window.innerHeight - drag.height - margin)
      setPos({ x, y })
    }

    const onUp = (ev) => {
      const drag = dragState.current
      if (!drag || ev.pointerId !== drag.pointerId) return
      suppressClick.current = drag.moved
      dragState.current = null
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }

  const handleClick = (e) => {
    if (suppressClick.current) {
      e.preventDefault()
      e.stopPropagation()
      suppressClick.current = false
    }
  }

  const style = pos
    ? { left: pos.x, top: pos.y, right: 'auto', bottom: 'auto' }
    : undefined

  return (
    <Link
      ref={buttonRef}
      to="/download"
      draggable={false}
      onDragStart={(e) => e.preventDefault()}
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      style={style}
      className={`fixed z-50 flex items-center gap-2 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transition-shadow duration-300 font-semibold select-none touch-none ${
        pos ? 'bottom-auto right-auto px-4 py-3' : 'bottom-6 right-6 p-3 group'
      }`}
    >
      <Download size={20} className="flex-shrink-0" />
      <span
        className={`overflow-hidden whitespace-nowrap transition-all duration-300 ${
          pos ? 'max-w-[12rem] opacity-100 pr-1' : 'max-w-0 opacity-0 group-hover:max-w-[12rem] group-hover:opacity-100 group-hover:pr-1'
        }`}
      >
        {t('download.floatingButton')}
      </span>
    </Link>
  )
}

export default FloatingDownloadButton
