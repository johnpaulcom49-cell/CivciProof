import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, MapPin, Search, X } from 'lucide-react'
import { StatusBadge } from '@/components/common/Badge'
import {
  demoProjects,
  searchDemoProjects,
} from '@/data/demoProjects'
import { cn } from '@/utils/cn'

function SearchResults({ query, onSelect, compact = false }) {
  const results = searchDemoProjects(query).slice(0, 4)

  if (!query.trim()) {
    return (
      <div className="px-3 py-3">
        <p className="type-eyebrow text-faint">Try searching</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {['Borehole', 'Solar', 'Water pipeline', 'Health centre'].map(
            (term) => (
              <button
                key={term}
                type="button"
                onClick={() => onSelect(term)}
                className="rounded-full border border-line bg-surface px-2.5 py-1 text-[0.65rem] font-medium text-ink-soft transition hover:border-brand-200 hover:bg-mint"
              >
                {term}
              </button>
            ),
          )}
        </div>
      </div>
    )
  }

  if (!results.length) {
    return (
      <div className="px-3 py-4">
        <p className="text-xs font-semibold text-ink">No sample projects found</p>
        <p className="mt-1 text-[0.68rem] leading-relaxed text-muted">
          Try a community, location or infrastructure category.
        </p>
      </div>
    )
  }

  return (
    <div className="p-1.5">
      <p className="type-eyebrow px-2 pb-1.5 pt-1 text-faint">
        Sample projects
      </p>
      <ul>
        {results.map((project) => (
          <li key={project.id}>
            <button
              type="button"
              onClick={() => onSelect(project.id)}
              className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-surface-muted"
            >
              <img
                src={project.image}
                alt=""
                className={cn(
                  'shrink-0 rounded-lg object-cover',
                  compact ? 'size-9' : 'size-10',
                )}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold text-ink">
                  {project.name}
                </span>
                <span className="mt-0.5 flex items-center gap-1 truncate text-[0.62rem] text-muted">
                  <MapPin className="size-2.5 shrink-0" aria-hidden="true" />
                  {project.location}
                </span>
              </span>
              <StatusBadge status={project.status} size="xs" dot={false} />
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-1 flex items-center justify-between border-t border-line px-2 pb-1 pt-2">
        <span className="text-[0.6rem] text-faint">
          {demoProjects.length} demo projects available
        </span>
        <span className="inline-flex items-center gap-1 text-[0.62rem] font-semibold text-brand-700">
          Enter for all results
          <ArrowRight className="size-3" aria-hidden="true" />
        </span>
      </div>
    </div>
  )
}

export function ProjectSearch({ className }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const inputRef = useRef(null)
  const panelId = useId()

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [])

  useEffect(() => {
    const handleShortcut = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        inputRef.current?.focus()
        setOpen(true)
      }
    }
    document.addEventListener('keydown', handleShortcut)
    return () => document.removeEventListener('keydown', handleShortcut)
  }, [])

  const submit = (event) => {
    event.preventDefault()
    const term = query.trim()
    setOpen(false)
    navigate(term ? `/projects?q=${encodeURIComponent(term)}` : '/projects')
  }

  return (
    <div ref={rootRef} className={cn('relative w-full max-w-md', className)}>
      <form role="search" onSubmit={submit}>
        <label htmlFor={`${panelId}-input`} className="sr-only">
          Search projects
        </label>
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id={`${panelId}-input`}
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setOpen(false)
              inputRef.current?.blur()
            }
          }}
          placeholder="Search projects, communities, locations…"
          aria-expanded={open}
          aria-controls={panelId}
          className="h-10 w-full rounded-full border border-line bg-surface/80 pl-10 pr-16 text-xs text-ink shadow-sm transition placeholder:text-faint hover:border-line-strong focus:border-brand-300 focus:bg-surface focus:outline-none focus:ring-4 focus:ring-brand-100/60"
        />
        <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-line bg-surface-raised px-1.5 py-0.5 font-sans text-[0.55rem] font-semibold text-faint lg:block">
          ⌘ K
        </kbd>
      </form>

      {open ? (
        <div
          id={panelId}
          className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-line bg-surface shadow-lift"
        >
          <SearchResults
            query={query}
            onSelect={(value) => {
              const project = demoProjects.find((item) => item.id === value)
              if (project) {
                setOpen(false)
                navigate(`/projects/${project.id}`)
              } else {
                setQuery(value)
              }
            }}
          />
        </div>
      ) : null}
    </div>
  )
}

export function MobileProjectSearch() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const inputRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    inputRef.current?.focus()
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open])

  const submit = (event) => {
    event.preventDefault()
    setOpen(false)
    navigate(
      query.trim()
        ? `/projects?q=${encodeURIComponent(query.trim())}`
        : '/projects',
    )
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="grid size-9 place-items-center rounded-xl border border-line bg-surface text-ink-soft shadow-sm transition hover:bg-surface-muted lg:hidden"
        aria-label="Search projects"
        aria-haspopup="dialog"
      >
        <Search className="size-4" aria-hidden="true" />
      </button>

      {open ? (
        <div className="fixed inset-0 z-[80] lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-pine-950/45 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
            aria-label="Close search"
          />
          <div className="absolute inset-x-3 top-3 overflow-hidden rounded-2xl border border-line bg-surface shadow-lift">
            <form onSubmit={submit} className="relative border-b border-line p-3">
              <label htmlFor="mobile-project-search" className="sr-only">
                Search projects
              </label>
              <Search
                className="pointer-events-none absolute left-6 top-1/2 size-4 -translate-y-1/2 text-faint"
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                id="mobile-project-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search projects, communities…"
                className="h-11 w-full rounded-xl border border-line bg-surface pl-10 pr-10 text-sm text-ink placeholder:text-faint focus:border-brand-300 focus:outline-none focus:ring-4 focus:ring-brand-100/60"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="absolute right-5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-faint transition hover:bg-surface-muted hover:text-ink"
                aria-label="Close search"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </form>
            <div className="max-h-[65vh] overflow-y-auto">
              <SearchResults
                query={query}
                compact
                onSelect={(value) => {
                  const project = demoProjects.find((item) => item.id === value)
                  if (project) {
                    setOpen(false)
                    navigate(`/projects/${project.id}`)
                  } else {
                    setQuery(value)
                  }
                }}
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}

export default ProjectSearch
