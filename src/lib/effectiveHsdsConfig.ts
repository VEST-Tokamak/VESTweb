import { buildAuthHeader, type HsdsConfig } from '../contexts/HsdsContext'
import type { HsdsSource } from '../contexts/SourcesContext'

export function resolveEffectiveHsdsConfig(
  config: HsdsConfig | null,
  activeSource: HsdsSource | null,
): HsdsConfig | null {
  if (!activeSource || !activeSource.password) {
    return config
  }

  return {
    url: activeSource.url,
    username: activeSource.username,
    password: activeSource.password,
    baseDir: activeSource.rootFolder,
    authHeader: buildAuthHeader(activeSource.username, activeSource.password),
  }
}
