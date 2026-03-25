import { createContext, useContext, useState } from 'react'
import { HSDS_BASE_DIR, HSDS_PASSWORD, HSDS_URL, HSDS_USERNAME } from '../config'

export interface HsdsConfig {
  url: string
  username: string
  password: string
  baseDir: string
  authHeader: string
}

interface HsdsContextValue {
  config: HsdsConfig | null
  setConfig: (config: HsdsConfig) => void
  logout: () => void
}

const HsdsContext = createContext<HsdsContextValue | null>(null)

const SESSION_KEY = 'vestweb_hsds_config'

export function buildAuthHeader(username: string, password: string): string {
  return `Basic ${btoa(`${username}:${password}`)}`
}

function loadFromSession(): HsdsConfig | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    // Rebuild authHeader in case btoa wasn't stored
    return {
      ...parsed,
      authHeader: buildAuthHeader(parsed.username, parsed.password),
    }
  } catch {
    return null
  }
}

export function HsdsContextProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfigState] = useState<HsdsConfig | null>(() => {
    // 1. Try session storage
    const fromSession = loadFromSession()
    if (fromSession) return fromSession

    // 2. Fall back to .env values (non-empty username/password only)
    if (HSDS_USERNAME && HSDS_PASSWORD) {
      return {
        url: HSDS_URL,
        username: HSDS_USERNAME,
        password: HSDS_PASSWORD,
        baseDir: HSDS_BASE_DIR,
        authHeader: buildAuthHeader(HSDS_USERNAME, HSDS_PASSWORD),
      }
    }
    return null
  })

  function setConfig(cfg: HsdsConfig) {
    const full: HsdsConfig = {
      ...cfg,
      authHeader: buildAuthHeader(cfg.username, cfg.password),
    }
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(full))
    setConfigState(full)
  }

  function logout() {
    sessionStorage.removeItem(SESSION_KEY)
    setConfigState(null)
  }

  return (
    <HsdsContext.Provider value={{ config, setConfig, logout }}>
      {children}
    </HsdsContext.Provider>
  )
}

export function useHsds(): HsdsContextValue {
  const ctx = useContext(HsdsContext)
  if (!ctx) throw new Error('useHsds must be used inside HsdsContextProvider')
  return ctx
}
