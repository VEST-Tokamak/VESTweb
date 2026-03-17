import { App, HsdsProvider, buildBasicAuthHeader, createBasicFetcher } from '@h5web/app'
import '@h5web/app/styles.css'
import { HSDS_PASSWORD, HSDS_URL, HSDS_USERNAME } from '../config'

interface ViewerProps {
  filepath: string
}

/**
 * Wraps the H5Web <App> in an HsdsProvider configured for the VEST HSDS server.
 * Basic Auth is injected via createBasicFetcher so every HSDS request carries
 * the Authorization header. The provider handles all HDF5 data fetching;
 * <App> renders the IDS tree and visualization panel.
 */
export default function Viewer({ filepath }: ViewerProps) {
  const fetcher = createBasicFetcher({
    headers: buildBasicAuthHeader(HSDS_USERNAME, HSDS_PASSWORD),
  })

  return (
    <div style={{ height: '100%' }}>
      <HsdsProvider url={HSDS_URL} filepath={filepath} fetcher={fetcher}>
        <App />
      </HsdsProvider>
    </div>
  )
}
