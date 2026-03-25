import { useEffect, useState } from 'react'
import { type HsdsConfig, useHsds } from '../contexts/HsdsContext'
import { useSources } from '../contexts/SourcesContext'
import { useBookmarks } from '../hooks/useBookmarks'
import SourceManager from './SourceManager'
import type { HsdsDomain, HsdsDomainsResponse } from '../types'

interface SidebarProps {
  effectiveConfig: HsdsConfig
  selectedFile: string | null
  onSelect: (filepath: string) => void
}

type Tab = 'files' | 'bookmarks'

export default function Sidebar({
  effectiveConfig,
  selectedFile,
  onSelect,
}: SidebarProps) {
  const { logout } = useHsds()
  const { activeSource } = useSources()
  const bookmarkScope = activeSource
    ? `${activeSource.url}|${activeSource.username}|${activeSource.rootFolder}`
    : `${effectiveConfig.url}|${effectiveConfig.username}|${effectiveConfig.baseDir}`
  const { bookmarks, addBookmark, removeBookmark, isBookmarked } = useBookmarks(
    bookmarkScope,
  )

  const [files, setFiles] = useState<HsdsDomain[]>([])
  const [connected, setConnected] = useState<boolean | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('files')
  const [showSources, setShowSources] = useState(false)

  useEffect(() => {
    setConnected(null)
    setError(null)
    setFiles([])

    const headers = { Authorization: effectiveConfig.authHeader }

    async function loadFiles() {
      try {
        const aboutRes = await fetch(`${effectiveConfig.url}/about`, { headers })
        if (!aboutRes.ok) throw new Error(`Server returned ${aboutRes.status}`)
        setConnected(true)

        const domainsRes = await fetch(
          `${effectiveConfig.url}/domains?domain=${effectiveConfig.baseDir}/`,
          { headers },
        )
        if (!domainsRes.ok) throw new Error(`Domains fetch returned ${domainsRes.status}`)

        const data: HsdsDomainsResponse = await domainsRes.json()
        const h5Files = data.domains.filter(
          (d) => d.name.endsWith('.h5') || d.name.endsWith('.nc'),
        )
        h5Files.sort((a, b) => shotNum(b.name) - shotNum(a.name))
        setFiles(h5Files)
      } catch (err) {
        setConnected(false)
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    }

    loadFiles()
  }, [effectiveConfig])

  function handleSelect(domain: HsdsDomain) {
    onSelect(domain.name)
  }

  function toggleBookmark(e: React.MouseEvent, domain: HsdsDomain) {
    e.stopPropagation()
    const shot = shotNum(domain.name)
    const label = shot > 0 ? `Shot ${shot}` : (domain.name.split('/').pop() ?? domain.name)
    if (isBookmarked(domain.name)) {
      removeBookmark(domain.name)
    } else {
      addBookmark(domain.name, label)
    }
  }

  const displayFiles: HsdsDomain[] =
    tab === 'bookmarks' ? bookmarks.map((b) => ({ name: b.path })) : files

  return (
    <>
      <aside className="flex flex-col w-64 shrink-0 bg-gray-900 border-r border-gray-800 h-full">
        {/* Header */}
        <div className="px-4 py-4 border-b border-gray-800">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-base font-semibold tracking-wide text-white">VESTweb</h1>
              <p className="text-xs text-gray-500 mt-0.5">Tokamak Data Explorer</p>
            </div>
            <button
              onClick={logout}
              title="Disconnect"
              className="text-gray-600 hover:text-gray-400 transition-colors text-xs px-1 py-1"
            >
              ⏏
            </button>
          </div>

          {/* Connection status */}
          <div className="flex items-center gap-2 mt-3">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                connected === null
                  ? 'bg-yellow-400 animate-pulse'
                  : connected
                    ? 'bg-green-400'
                    : 'bg-red-400'
              }`}
            />
            <span className="text-xs text-gray-400 truncate">
              {connected === null
                ? 'Connecting…'
                : connected
                  ? `${effectiveConfig.username} @ ${effectiveConfig.url}`
                  : 'Disconnected'}
            </span>
          </div>
        </div>

        {/* Source selector */}
        <button
          onClick={() => setShowSources(true)}
          className="flex items-center justify-between px-4 py-2.5 border-b border-gray-800 hover:bg-gray-800 transition-colors text-left"
        >
          <div className="min-w-0">
            <p className="text-xs text-gray-500">Source</p>
            <p className="text-xs text-gray-300 font-medium truncate">
              {activeSource?.label ?? 'Default (login config)'}
            </p>
            <p className="text-xs text-gray-600 truncate">{effectiveConfig.baseDir}</p>
          </div>
          <span className="text-gray-600 text-xs ml-2 shrink-0">⚙</span>
        </button>

        {/* Tabs */}
        <div className="flex border-b border-gray-800">
          {(['files', 'bookmarks'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2 text-xs font-medium transition-colors ${
                tab === t
                  ? 'text-white border-b-2 border-blue-500'
                  : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              {t === 'files'
                ? 'Files'
                : `Bookmarks${bookmarks.length ? ` (${bookmarks.length})` : ''}`}
            </button>
          ))}
        </div>

        {/* File list */}
        <div className="flex-1 overflow-y-auto px-2 pb-4 pt-1">
          {tab === 'files' && connected === null && (
            <p className="px-2 py-3 text-xs text-gray-500">Loading files…</p>
          )}
          {tab === 'files' && error && (
            <div className="px-2 py-3">
              <p className="text-xs text-red-400 break-words">Error: {error}</p>
            </div>
          )}
          {tab === 'files' && connected && files.length === 0 && !error && (
            <p className="px-2 py-3 text-xs text-gray-500">No files found.</p>
          )}
          {tab === 'bookmarks' && bookmarks.length === 0 && (
            <p className="px-2 py-3 text-xs text-gray-500">No bookmarks yet.</p>
          )}

          {displayFiles.map((file) => {
            const shot = shotNum(file.name)
            const label =
              shot > 0 ? `Shot ${shot}` : (file.name.split('/').pop() ?? file.name)
            const isSelected = selectedFile === file.name
            const bookmarked = isBookmarked(file.name)

            return (
              <div key={file.name} className="group relative mb-0.5">
                <button
                  onClick={() => handleSelect(file)}
                  title={file.name}
                  className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors pr-8 ${
                    isSelected
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                  }`}
                >
                  <span className="font-mono">{label}</span>
                  {file.lastModified && (
                    <span className="block text-xs opacity-50 mt-0.5">
                      {new Date(file.lastModified * 1000).toLocaleDateString()}
                    </span>
                  )}
                </button>
                <button
                  onClick={(e) => toggleBookmark(e, file)}
                  title={bookmarked ? 'Remove bookmark' : 'Bookmark'}
                  className={`absolute right-1.5 top-1/2 -translate-y-1/2 px-1 py-0.5 rounded text-xs transition-opacity ${
                    bookmarked
                      ? 'text-yellow-400 opacity-100'
                      : 'text-gray-600 opacity-0 group-hover:opacity-100'
                  }`}
                >
                  {bookmarked ? '★' : '☆'}
                </button>
              </div>
            )
          })}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-gray-800">
          <p className="text-xs text-gray-600">IMAS IDS / HSDS</p>
        </div>
      </aside>

      {showSources && <SourceManager onClose={() => setShowSources(false)} />}
    </>
  )
}

function shotNum(name: string): number {
  const match = name.match(/(\d+)(?:\.h5|\.nc)?$/)
  return match ? parseInt(match[1], 10) : 0
}
