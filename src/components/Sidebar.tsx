import { useEffect, useState } from 'react'
import { HSDS_BASE_DIR, HSDS_PASSWORD, HSDS_URL, HSDS_USERNAME } from '../config'
import type { HsdsDomain, HsdsDomainsResponse } from '../types'

interface SidebarProps {
  selectedFile: string | null
  onSelect: (filepath: string) => void
}

export default function Sidebar({ selectedFile, onSelect }: SidebarProps) {
  const [files, setFiles] = useState<HsdsDomain[]>([])
  const [connected, setConnected] = useState<boolean | null>(null) // null = loading
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const auth = btoa(`${HSDS_USERNAME}:${HSDS_PASSWORD}`)
    const headers = { Authorization: `Basic ${auth}` }

    async function loadFiles() {
      try {
        // 1. Check server connectivity
        const aboutRes = await fetch(`${HSDS_URL}/about`, { headers })
        if (!aboutRes.ok) throw new Error(`Server returned ${aboutRes.status}`)
        setConnected(true)

        // 2. List all domains under the base directory
        const domainsRes = await fetch(
          `${HSDS_URL}/domains?domain=${HSDS_BASE_DIR}/`,
          { headers },
        )
        if (!domainsRes.ok) throw new Error(`Domains fetch returned ${domainsRes.status}`)

        const data: HsdsDomainsResponse = await domainsRes.json()
        const h5Files = data.domains.filter(
          (d) => d.name.endsWith('.h5') || d.name.endsWith('.nc'),
        )
        // Sort by shot number descending (newest first)
        h5Files.sort((a, b) => shotNum(b.name) - shotNum(a.name))
        setFiles(h5Files)
      } catch (err) {
        setConnected(false)
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    }

    loadFiles()
  }, [])

  return (
    <aside className="flex flex-col w-64 shrink-0 bg-gray-900 border-r border-gray-800 h-full">
      {/* Header */}
      <div className="px-4 py-4 border-b border-gray-800">
        <h1 className="text-base font-semibold tracking-wide text-white">VESTweb</h1>
        <p className="text-xs text-gray-500 mt-0.5">Tokamak Data Explorer</p>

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
          <span className="text-xs text-gray-400">
            {connected === null ? 'Connecting…' : connected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
      </div>

      {/* Directory label */}
      <div className="px-4 pt-3 pb-1">
        <span className="text-xs font-medium text-gray-600 uppercase tracking-wider">
          {HSDS_BASE_DIR}
        </span>
      </div>

      {/* File list */}
      <div className="flex-1 overflow-y-auto px-2 pb-4">
        {connected === null && (
          <p className="px-2 py-3 text-xs text-gray-500">Loading files…</p>
        )}

        {error && (
          <div className="px-2 py-3">
            <p className="text-xs text-red-400 break-words">Error: {error}</p>
          </div>
        )}

        {connected && files.length === 0 && !error && (
          <p className="px-2 py-3 text-xs text-gray-500">No files found.</p>
        )}

        {files.map((file) => {
          const shot = shotNum(file.name)
          const label = shot > 0 ? `Shot ${shot}` : (file.name.split('/').pop() ?? file.name)
          const isSelected = selectedFile === file.name

          return (
            <button
              key={file.name}
              onClick={() => onSelect(file.name)}
              title={file.name}
              className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors mb-0.5 ${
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
          )
        })}
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-gray-800">
        <p className="text-xs text-gray-600">IMAS IDS / HSDS</p>
      </div>
    </aside>
  )
}

/** Extract the numeric shot number from a domain name like "/public/39915.h5". */
function shotNum(name: string): number {
  const match = name.match(/(\d+)(?:\.h5|\.nc)?$/)
  return match ? parseInt(match[1], 10) : 0
}
