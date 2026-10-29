import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router-dom'

export default function ScrollToTop() {
  const { pathname, hash } = useLocation()

  useLayoutEffect(() => {
    const target = hash ? document.getElementById(hash.slice(1)) : null
    window.scrollTo({
      top: target
        ? window.scrollY + target.getBoundingClientRect().top
          - (document.querySelector('header')?.getBoundingClientRect().height ?? 100) - 24
        : 0,
      behavior: 'instant',
    })
  }, [pathname, hash])

  return null
}
