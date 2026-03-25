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

export interface HsdsAboutResponse {
  state?: string
  username?: string
  [key: string]: unknown
}

// ── Group ────────────────────────────────────────────────────────────────────

export interface HsdsGroup {
  id: string
  root: string
  domain: string
  created: number
  lastModified: number
  attributeCount: number
  linkCount: number
}

export interface HsdsRootResponse {
  root: string   // root group id
}

// ── Link ─────────────────────────────────────────────────────────────────────

export interface HsdsLink {
  class: 'H5L_TYPE_HARD' | 'H5L_TYPE_SOFT' | 'H5L_TYPE_EXTERNAL'
  id?: string      // for hard links
  title: string
  target?: string  // for soft/external links
  collection?: 'groups' | 'datasets' | 'datatypes'
  href: string
}

export interface HsdsLinksResponse {
  links: HsdsLink[]
}

// ── Dataset ──────────────────────────────────────────────────────────────────

export interface HsdsTypeInfo {
  class: string
  base?: string
  length?: number
}

export interface HsdsShape {
  class: string
  dims: number[]
}

export interface HsdsDataset {
  id: string
  type: HsdsTypeInfo
  shape: HsdsShape
  attributeCount: number
  created: number
  lastModified: number
}

export interface HsdsDatasetValueResponse<T = unknown> {
  value: T
}

// ── Attribute ────────────────────────────────────────────────────────────────

export interface HsdsAttribute {
  name: string
  type: HsdsTypeInfo
  shape: HsdsShape
  value: unknown
}

export interface HsdsAttributesResponse {
  attributes: HsdsAttribute[]
}
