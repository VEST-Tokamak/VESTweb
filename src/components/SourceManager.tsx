import { useState } from 'react'
import { useSources } from '../contexts/SourcesContext'
import { buildAuthHeader, useHsds } from '../contexts/HsdsContext'
import type { HsdsSource } from '../contexts/SourcesContext'
import { createHsdsClient } from '../lib/hsds'

interface SourceManagerProps {
  onClose: () => void
}

export default function SourceManager({ onClose }: SourceManagerProps) {
  const { config } = useHsds()
  const {
    sources,
    activeSourceId,
    addSource,
    removeSource,
    setActiveSourceId,
    updateSourcePassword,
  } = useSources()

  const [showAdd, setShowAdd] = useState(false)
  const [label, setLabel] = useState('')
  const [url, setUrl] = useState(config?.url ?? '')
  const [username, setUsername] = useState(config?.username ?? '')
  const [password, setPassword] = useState('')
  const [rootFolder, setRootFolder] = useState(config?.baseDir ?? '/public')
  const [testing, setTesting] = useState(false)
  const [testError, setTestError] = useState<string | null>(null)
  const [unlockSourceId, setUnlockSourceId] = useState<string | null>(null)
  const [unlockPassword, setUnlockPassword] = useState('')
  const [unlocking, setUnlocking] = useState(false)
  const [unlockError, setUnlockError] = useState<string | null>(null)

  async function verifyConnection(targetUrl: string, targetUsername: string, targetPassword: string) {
    const authHeader = buildAuthHeader(targetUsername, targetPassword)
    const client = createHsdsClient({
      url: targetUrl,
      username: targetUsername,
      password: targetPassword,
      baseDir: '/',
      authHeader,
    })
    await client.getAbout()
  }

  function resetAddForm() {
    setShowAdd(false)
    setLabel('')
    setUrl(config?.url ?? '')
    setUsername(config?.username ?? '')
    setPassword('')
    setRootFolder(config?.baseDir ?? '/public')
    setTestError(null)
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    setTestError(null)
    setTesting(true)
    try {
      await verifyConnection(url, username, password)
      addSource({ label: label || url, url, username, password, rootFolder })
      resetAddForm()
    } catch (err) {
      setTestError(err instanceof Error ? err.message : 'Connection failed')
    } finally {
      setTesting(false)
    }
  }

  function handleUseDefault() {
    setActiveSourceId(null)
    onClose()
  }

  function handlePickSource(source: HsdsSource) {
    if (source.password) {
      setActiveSourceId(source.id)
      onClose()
      return
    }

    setUnlockSourceId(source.id)
    setUnlockPassword('')
    setUnlockError(null)
  }

  async function handleUnlock(e: React.FormEvent, source: HsdsSource) {
    e.preventDefault()
    setUnlockError(null)
    setUnlocking(true)
    try {
      await verifyConnection(source.url, source.username, unlockPassword)
      updateSourcePassword(source.id, unlockPassword)
      setActiveSourceId(source.id)
      onClose()
    } catch (err) {
      setUnlockError(err instanceof Error ? err.message : 'Connection failed')
    } finally {
      setUnlocking(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-md mx-4 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800">
          <h2 className="text-sm font-semibold text-white">HSDS Sources</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-300 text-lg leading-none">
            ×
          </button>
        </div>

        {/* Source list */}
        <div className="px-5 py-3 max-h-60 overflow-y-auto space-y-1.5">
          <button
            onClick={handleUseDefault}
            className={`w-full rounded-md px-3 py-2 text-left transition-colors ${
              activeSourceId === null
                ? 'bg-blue-600 text-white'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-750'
            }`}
          >
            <p className="text-sm font-medium truncate">Default login config</p>
            <p className="text-xs opacity-60 truncate">
              {config ? `${config.username}@${config.url} · ${config.baseDir}` : 'No active login session'}
            </p>
          </button>

          {sources.length === 0 && (
            <p className="text-xs text-gray-500 py-2">No sources added yet.</p>
          )}
          {sources.map((src) => (
            <div key={src.id} className="overflow-hidden rounded-md">
              <div
                className={`flex items-center justify-between px-3 py-2 cursor-pointer transition-colors ${
                  src.id === activeSourceId
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-800 text-gray-300 hover:bg-gray-750'
                }`}
                onClick={() => handlePickSource(src)}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <p className="text-sm font-medium truncate">{src.label}</p>
                    {!src.password && (
                      <span className="shrink-0 rounded bg-gray-950/50 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-amber-300">
                        Unlock needed
                      </span>
                    )}
                  </div>
                  <p className="text-xs opacity-60 truncate">{src.username}@{src.url} · {src.rootFolder}</p>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); removeSource(src.id) }}
                  className="ml-3 text-xs opacity-40 hover:opacity-80 shrink-0"
                  title="Remove"
                >
                  ✕
                </button>
              </div>

              {unlockSourceId === src.id && !src.password && (
                <form
                  onSubmit={(e) => handleUnlock(e, src)}
                  className="border border-t-0 border-gray-800 bg-gray-950/60 px-3 py-3 space-y-2"
                >
                  <p className="text-xs text-gray-500">
                    Saved source passwords stay in session storage only. Enter the password to use this source again.
                  </p>
                  <input
                    type="password"
                    value={unlockPassword}
                    onChange={(e) => setUnlockPassword(e.target.value)}
                    placeholder="Password"
                    required
                    className="input text-xs py-1.5"
                  />
                  {unlockError && (
                    <p className="text-xs text-red-400 bg-red-950 border border-red-800 rounded px-2 py-1.5">
                      {unlockError}
                    </p>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={unlocking}
                      className="flex-1 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-xs font-medium text-white transition-colors"
                    >
                      {unlocking ? 'Unlocking…' : 'Unlock'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUnlockSourceId(null)
                        setUnlockPassword('')
                        setUnlockError(null)
                      }}
                      className="flex-1 py-1.5 rounded-md bg-gray-800 hover:bg-gray-700 text-xs text-gray-300 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          ))}
        </div>

        {/* Add source form */}
        {showAdd ? (
          <form onSubmit={handleAdd} className="px-5 py-4 border-t border-gray-800 space-y-3">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Add Source</p>
            {[
              { label: 'Label', value: label, set: setLabel, placeholder: 'VEST Production', required: false },
              { label: 'Server URL', value: url, set: setUrl, placeholder: 'http://server:5101', required: true },
              { label: 'Username', value: username, set: setUsername, placeholder: 'reader', required: true },
              { label: 'Root Folder', value: rootFolder, set: setRootFolder, placeholder: '/public', required: true },
            ].map(({ label: l, value, set, placeholder, required }) => (
              <div key={l} className="flex flex-col gap-1">
                <label className="text-xs text-gray-500">{l}</label>
                <input
                  type="text"
                  value={value}
                  onChange={(e) => set(e.target.value)}
                  placeholder={placeholder}
                  required={required}
                  className="input text-xs py-1.5"
                />
              </div>
            ))}
            <div className="flex flex-col gap-1">
              <label className="text-xs text-gray-500">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="input text-xs py-1.5"
              />
            </div>
            {testError && (
              <p className="text-xs text-red-400 bg-red-950 border border-red-800 rounded px-2 py-1.5">
                {testError}
              </p>
            )}
            <div className="flex gap-2 pt-1">
              <button type="submit" disabled={testing} className="flex-1 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-xs font-medium text-white transition-colors">
                {testing ? 'Testing…' : 'Add'}
              </button>
              <button type="button" onClick={resetAddForm} className="flex-1 py-1.5 rounded-md bg-gray-800 hover:bg-gray-700 text-xs text-gray-300 transition-colors">
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="px-5 py-4 border-t border-gray-800">
            <button
              onClick={() => setShowAdd(true)}
              className="w-full py-2 rounded-md bg-gray-800 hover:bg-gray-700 text-xs text-gray-300 transition-colors"
            >
              + Add Source
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
