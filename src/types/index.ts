/** A single domain (file or folder) returned by the HSDS /domains endpoint. */
export interface HsdsDomain {
  name: string           // e.g. "/public/39915.h5"
  owner?: string
  created?: number       // Unix timestamp
  lastModified?: number  // Unix timestamp
  class?: 'domain' | 'folder'
}

export interface HsdsDomainsResponse {
  domains: HsdsDomain[]
}
