import { createContext, useCallback, useContext, useState } from 'react'

export interface HsdsSource {
  id: string
  label: string
  url: string
  username: string
  password: string
  rootFolder: string
}

interface SourcesContextValue {
  sources: HsdsSource[]
  activeSourceId: string | null
  activeSource: HsdsSource | null
  addSource: (source: Omit<HsdsSource, 'id'>) => HsdsSource
  removeSource: (id: string) => void
  setActiveSourceId: (id: string | null) => void
  updateSourcePassword: (id: string, password: string) => void
}

const SourcesContext = createContext<SourcesContextValue | null>(null)

const STORAGE_KEY = 'vestweb_sources'
const PASSWORDS_SESSION_KEY = 'vestweb_source_passwords'
const ACTIVE_SOURCE_SESSION_KEY = 'vestweb_active_source_id'

function loadSourcePasswords(): Record<string, string> {
  try {
    const raw = sessionStorage.getItem(PASSWORDS_SESSION_KEY)
    return raw ? (JSON.parse(raw) as Record<string, string>) : {}
  } catch {
    return {}
  }
}

function loadSources(): HsdsSource[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const sources = raw ? (JSON.parse(raw) as HsdsSource[]) : []
    const passwords = loadSourcePasswords()
    return sources.map((source) => ({
      ...source,
      password: passwords[source.id] ?? '',
    }))
  } catch {
    return []
  }
}

function saveSourcePasswords(passwords: Record<string, string>) {
  sessionStorage.setItem(PASSWORDS_SESSION_KEY, JSON.stringify(passwords))
}

function setSourcePassword(id: string, password: string) {
  const next = {
    ...loadSourcePasswords(),
    [id]: password,
  }
  saveSourcePasswords(next)
}

function removeSourcePassword(id: string) {
  const next = { ...loadSourcePasswords() }
  delete next[id]
  saveSourcePasswords(next)
}

function saveSources(sources: HsdsSource[]) {
  // Don't persist passwords to localStorage — strip them
  const sanitized = sources.map(({ password: _, ...rest }) => ({ ...rest, password: '' }))
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized))
}

function loadActiveSourceId(): string | null {
  try {
    return sessionStorage.getItem(ACTIVE_SOURCE_SESSION_KEY)
  } catch {
    return null
  }
}

function saveActiveSourceId(id: string | null) {
  if (id) {
    sessionStorage.setItem(ACTIVE_SOURCE_SESSION_KEY, id)
  } else {
    sessionStorage.removeItem(ACTIVE_SOURCE_SESSION_KEY)
  }
}

let _idCounter = Date.now()
function nextId() {
  return String(++_idCounter)
}

export function SourcesContextProvider({ children }: { children: React.ReactNode }) {
  const [sources, setSources] = useState<HsdsSource[]>(loadSources)
  const [activeSourceId, setActiveSourceIdState] = useState<string | null>(loadActiveSourceId)

  const activeSource = sources.find((s) => s.id === activeSourceId) ?? null

  const setActiveSourceId = useCallback((id: string | null) => {
    saveActiveSourceId(id)
    setActiveSourceIdState(id)
  }, [])

  const addSource = useCallback((src: Omit<HsdsSource, 'id'>): HsdsSource => {
    const full: HsdsSource = { ...src, id: nextId() }
    setSources((prev) => {
      const next = [...prev, full]
      saveSources(next)
      setSourcePassword(full.id, full.password)
      return next
    })
    setActiveSourceId(full.id)
    return full
  }, [setActiveSourceId])

  const updateSourcePassword = useCallback((id: string, password: string) => {
    setSourcePassword(id, password)
    setSources((prev) => prev.map((source) => (
      source.id === id ? { ...source, password } : source
    )))
  }, [])

  const removeSource = useCallback((id: string) => {
    removeSourcePassword(id)
    setSources((prev) => {
      const next = prev.filter((s) => s.id !== id)
      saveSources(next)
      return next
    })
    setActiveSourceIdState((prev) => {
      const next = prev === id ? null : prev
      saveActiveSourceId(next)
      return next
    })
  }, [])

  return (
    <SourcesContext.Provider
      value={{
        sources,
        activeSourceId,
        activeSource,
        addSource,
        removeSource,
        setActiveSourceId,
        updateSourcePassword,
      }}
    >
      {children}
    </SourcesContext.Provider>
  )
}

export function useSources(): SourcesContextValue {
  const ctx = useContext(SourcesContext)
  if (!ctx) throw new Error('useSources must be used inside SourcesContextProvider')
  return ctx
}
