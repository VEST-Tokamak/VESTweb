import { useCallback, useEffect, useState } from 'react'

export interface Bookmark {
  path: string
  label: string
  addedAt: number
  note?: string
}

function storageKey(scope: string): string {
  return `vestweb_bookmarks_${scope}`
}

function load(scope: string): Bookmark[] {
  try {
    const raw = localStorage.getItem(storageKey(scope))
    return raw ? (JSON.parse(raw) as Bookmark[]) : []
  } catch {
    return []
  }
}

function save(scope: string, bookmarks: Bookmark[]) {
  localStorage.setItem(storageKey(scope), JSON.stringify(bookmarks))
}

export function useBookmarks(scope: string) {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(() => load(scope))

  useEffect(() => {
    setBookmarks(load(scope))
  }, [scope])

  const addBookmark = useCallback(
    (path: string, label: string) => {
      setBookmarks((prev) => {
        if (prev.some((b) => b.path === path)) return prev
        const next = [{ path, label, addedAt: Date.now() }, ...prev]
        save(scope, next)
        return next
      })
    },
    [scope],
  )

  const removeBookmark = useCallback(
    (path: string) => {
      setBookmarks((prev) => {
        const next = prev.filter((b) => b.path !== path)
        save(scope, next)
        return next
      })
    },
    [scope],
  )

  const isBookmarked = useCallback(
    (path: string) => bookmarks.some((b) => b.path === path),
    [bookmarks],
  )

  return { bookmarks, addBookmark, removeBookmark, isBookmarked }
}
