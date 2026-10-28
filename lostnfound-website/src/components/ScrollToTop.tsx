import useReducedMotion from '../hooks/useReducedMotion'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

export default function ScrollToTop() {
  const { pathname, hash } = useLocation()
  const reduced = useReducedMotion()
  const scrolling = useRef<Lenis | null>(null)

  useEffect(() => {
    if (reduced) return
    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.12,
      smoothWheel: true,
      syncTouch: false,
      stopInertiaOnNavigate: true,
      prevent: (node) => Boolean(node.closest('dialog, textarea, select, [data-lenis-prevent]')),
    })
    scrolling.current = lenis
    return () => {
      lenis.destroy()
      scrolling.current = null
    }
  }, [reduced])

  useLayoutEffect(() => {
    const target = hash ? document.getElementById(hash.slice(1)) : null
    if (scrolling.current) scrolling.current.scrollTo(target ?? 0, {
      immediate: true,
      force: true,
      offset: target ? -(document.querySelector('header')?.getBoundingClientRect().height ?? 100) - 24 : 0,
    })
    else if (target) target.scrollIntoView({ block: 'start', behavior: 'instant' })
    else window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, hash])

  return null
}
