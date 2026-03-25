import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { HsdsContextProvider, useHsds } from './contexts/HsdsContext'
import { SourcesContextProvider, useSources } from './contexts/SourcesContext'
import LoginPage from './components/LoginPage'
import Sidebar from './components/Sidebar'
import { resolveEffectiveHsdsConfig } from './lib/effectiveHsdsConfig'

const Viewer = lazy(() => import('./components/Viewer'))

export default function App() {
  return (
    <HsdsContextProvider>
      <SourcesContextProvider>
        <AppInner />
      </SourcesContextProvider>
    </HsdsContextProvider>
  )
}

function AppInner() {
  const { config, setConfig } = useHsds()
  const { activeSource } = useSources()
  const [selectedFile, setSelectedFile] = useState<string | null>(null)
  const effectiveConfig = useMemo(
    () => resolveEffectiveHsdsConfig(config, activeSource),
    [activeSource, config],
  )

  useEffect(() => {
    setSelectedFile(null)
  }, [effectiveConfig?.baseDir, effectiveConfig?.url, effectiveConfig?.username])

  if (!config || !effectiveConfig) {
    return <LoginPage onLogin={setConfig} />
  }

  return (
    <div className="flex h-full bg-gray-950 text-white">
      <Sidebar
        effectiveConfig={effectiveConfig}
        selectedFile={selectedFile}
        onSelect={setSelectedFile}
      />

      <main className="flex-1 overflow-hidden">
        {selectedFile ? (
          <Suspense fallback={<ViewerLoadingState />}>
            <Viewer config={effectiveConfig} filepath={selectedFile} />
          </Suspense>
        ) : (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-gray-500">
            <svg
              className="w-16 h-16 opacity-30"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            >
              <ellipse cx="12" cy="12" rx="10" ry="4" />
              <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)" />
              <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)" />
            </svg>
            <p className="text-sm">Select a pulse file from the sidebar</p>
          </div>
        )}
      </main>
    </div>
  )
}

function ViewerLoadingState() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 text-gray-500">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-gray-700 border-t-blue-500" />
      <p className="text-sm">Loading viewer…</p>
    </div>
  )
}
