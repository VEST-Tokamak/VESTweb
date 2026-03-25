import { App, HsdsProvider, buildBasicAuthHeader, createBasicFetcher } from '@h5web/app'
import '@h5web/app/styles.css'
import type { HsdsConfig } from '../contexts/HsdsContext'

interface ViewerProps {
  config: HsdsConfig
  filepath: string
}

/**
 * Wraps the H5Web <App> in an HsdsProvider configured for the VEST HSDS server.
 * Basic Auth is injected via createBasicFetcher so every HSDS request carries
 * the Authorization header. The provider handles all HDF5 data fetching;
 * <App> renders the IDS tree and visualization panel.
 */
export default function Viewer({ config, filepath }: ViewerProps) {
  const fetcher = createBasicFetcher({
    headers: buildBasicAuthHeader(config.username, config.password),
  })

  return (
    <div style={{ height: '100%' }}>
      <HsdsProvider url={config.url} filepath={filepath} fetcher={fetcher}>
        <App />
      </HsdsProvider>
    </div>
  )
}
