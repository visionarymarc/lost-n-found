import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Icon from './Icon'

function SearchForm({ initialQuery }: { initialQuery: string }) {
  const [query, setQuery] = useState(initialQuery)
  const navigate = useNavigate()
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
        event.preventDefault()
        input.current?.focus()
        input.current?.select()
      }
    }
    document.addEventListener('keydown', shortcut)
    return () => document.removeEventListener('keydown', shortcut)
  }, [])
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (query.trim()) navigate(`/search?${new URLSearchParams({ q: query.trim() })}`)
  }
  return (
    <form role="search" aria-label="Site search" className="header-search" onSubmit={submit}>
      <Icon name="search" className="size-4 shrink-0" />
      <input
        ref={input}
        aria-keyshortcuts="Control+k Meta+k"
        type="search"
        aria-label="Search users, organizations, and items"
        placeholder="Search users, organizations, items…"
        autoComplete="off"
        maxLength={200}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <kbd aria-hidden="true" className="search-shortcut">{navigator.userAgent.includes('Mac') ? '⌘' : 'Ctrl'} K</kbd>
      <button type="submit" aria-label="Search" title="Search" disabled={!query.trim()}>
        <Icon name="arrow" className="size-4" />
      </button>
    </form>
  )
}

export default function HeaderSearch() {
  const [params] = useSearchParams()
  const query = params.get('q') ?? ''
  return <SearchForm key={query} initialQuery={query} />
}
