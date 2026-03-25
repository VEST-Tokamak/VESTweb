/**
 * HSDS REST API client factory.
 *
 * Usage:
 *   const client = createHsdsClient(config)
 *   const domains = await client.getDomains('/public')
 *   const value = await client.getDatasetValue('/public/39915.h5', datasetId)
 */

import type { HsdsConfig } from '../contexts/HsdsContext'
import type {
  HsdsAboutResponse,
  HsdsAttribute,
  HsdsAttributesResponse,
  HsdsDataset,
  HsdsDatasetValueResponse,
  HsdsDomain,
  HsdsDomainsResponse,
  HsdsGroup,
  HsdsLink,
  HsdsLinksResponse,
  HsdsRootResponse,
} from '../types'

export function createHsdsClient(config: HsdsConfig) {
  const { url, authHeader } = config

  async function request<T>(
    path: string,
    domain?: string,
    options?: RequestInit,
  ): Promise<T> {
    const headers: Record<string, string> = {
      Authorization: authHeader,
      ...(domain ? { 'X-Hdf-Domain': domain } : {}),
      ...(options?.body ? { 'Content-Type': 'application/json' } : {}),
    }
    const res = await fetch(`${url}${path}`, { ...options, headers })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      throw new Error(`HSDS ${res.status}: ${text || path}`)
    }
    return res.json() as Promise<T>
  }

  return {
    /** Read general server information. */
    async getAbout(): Promise<HsdsAboutResponse> {
      return request<HsdsAboutResponse>('/about')
    },

    /** List domains (files and folders) under a folder path. */
    async getDomains(folder: string): Promise<HsdsDomain[]> {
      const folderPath = folder.endsWith('/') ? folder : `${folder}/`
      const data = await request<HsdsDomainsResponse>(
        `/domains?domain=${encodeURIComponent(folderPath)}`,
      )
      return data.domains
    },

    /** Get the root group id of a domain. */
    async getRootGroupId(domain: string): Promise<string> {
      const data = await request<HsdsRootResponse>('/', domain)
      return data.root
    },

    /** Get group metadata by id. */
    async getGroup(domain: string, groupId: string): Promise<HsdsGroup> {
      return request<HsdsGroup>(`/groups/${groupId}`, domain)
    },

    /** List links inside a group. */
    async getLinks(domain: string, groupId: string): Promise<HsdsLink[]> {
      const data = await request<HsdsLinksResponse>(
        `/groups/${groupId}/links`,
        domain,
      )
      return data.links
    },

    /** Get dataset metadata by id. */
    async getDataset(domain: string, datasetId: string): Promise<HsdsDataset> {
      return request<HsdsDataset>(`/datasets/${datasetId}`, domain)
    },

    /**
     * Read dataset values.
     * @param select  Optional HDF5 hyperslab selection string, e.g. "[0:10]"
     */
    async getDatasetValue<T = unknown>(
      domain: string,
      datasetId: string,
      select?: string,
    ): Promise<T> {
      const query = select ? `?select=${encodeURIComponent(select)}` : ''
      const data = await request<HsdsDatasetValueResponse<T>>(
        `/datasets/${datasetId}/value${query}`,
        domain,
      )
      return data.value
    },

    /** Write dataset values (requires write permission). */
    async putDatasetValue(
      domain: string,
      datasetId: string,
      value: unknown,
      select?: string,
    ): Promise<void> {
      const query = select ? `?select=${encodeURIComponent(select)}` : ''
      await request<unknown>(`/datasets/${datasetId}/value${query}`, domain, {
        method: 'PUT',
        body: JSON.stringify({ value }),
      })
    },

    /** List attributes of a group. */
    async getGroupAttributes(
      domain: string,
      groupId: string,
    ): Promise<HsdsAttribute[]> {
      const data = await request<HsdsAttributesResponse>(
        `/groups/${groupId}/attributes`,
        domain,
      )
      return data.attributes
    },

    /** List attributes of a dataset. */
    async getDatasetAttributes(
      domain: string,
      datasetId: string,
    ): Promise<HsdsAttribute[]> {
      const data = await request<HsdsAttributesResponse>(
        `/datasets/${datasetId}/attributes`,
        domain,
      )
      return data.attributes
    },
  }
}

export type HsdsClient = ReturnType<typeof createHsdsClient>
