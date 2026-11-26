import { useEffect } from 'react'

function move(el, x, y) {
  el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`
}

export default function Cursor() {
  useEffect(() => {
    const dot = document.getElementById('cursor-dot')
    const ring = document.getElementById('cursor-ring')
    if (!dot || !ring) return

    // Skip the whole loop on touch devices and for reduced-motion users.
    if (
      !window.matchMedia('(pointer: fine)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return
    }

    let mouseX = 0
    let mouseY = 0
    let ringX = 0
    let ringY = 0
    let seen = false
    let raf = 0

    const follow = () => {
      const dx = mouseX - ringX
      const dy = mouseY - ringY
      ringX += dx * 0.18
      ringY += dy * 0.18
      // Compositor-friendly: no layout invalidation per frame.
      move(ring, ringX, ringY)

      if (Math.abs(dx) < 0.1 && Math.abs(dy) < 0.1) {
        raf = 0
        return
      }
      raf = requestAnimationFrame(follow)
    }

    const onMove = (e) => {
      mouseX = e.clientX
      mouseY = e.clientY
      move(dot, mouseX, mouseY)

      if (!seen) {
        seen = true
        ringX = mouseX
        ringY = mouseY
        move(ring, ringX, ringY)
      }
      // Only run the lag animation while the pointer is actually moving.
      if (!raf) raf = requestAnimationFrame(follow)
    }

    document.addEventListener('mousemove', onMove, { passive: true })

    return () => {
      document.removeEventListener('mousemove', onMove)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <>
      <div id="cursor-dot" />
      <div id="cursor-ring" />
    </>
  )
}
