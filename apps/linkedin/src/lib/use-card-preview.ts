import { useEffect, useRef, useState } from 'react'
import { CARD_ENDPOINT } from '../config'

export type CardPayload = {
  heading?: unknown
  title?: string
  background?: string | null
  author?: { name?: string; company?: string; avatarUrl?: string | null } | null
}

const DEBOUNCE_MS = 420

/**
 * Debounced live Signal card preview: POSTs the current form state to the
 * site's `/api/og/linkedin` and returns a blob URL for the rendered PNG.
 */
export function useCardPreview(payload: CardPayload | null): {
  src: string | null
  loading: boolean
  error: boolean
} {
  const [src, setSrc] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const blobRef = useRef<string | null>(null)
  const json = payload ? JSON.stringify(payload) : null

  useEffect(() => {
    return () => {
      if (blobRef.current) URL.revokeObjectURL(blobRef.current)
    }
  }, [])

  useEffect(() => {
    if (!json) {
      setSrc((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        blobRef.current = null
        return null
      })
      setLoading(false)
      setError(false)
      return
    }

    let cancelled = false
    let abort: AbortController | null = null
    const timer = window.setTimeout(() => {
      abort = new AbortController()
      setLoading(true)
      setError(false)
      fetch(CARD_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: json,
        signal: abort.signal,
      })
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`)
          return res.blob()
        })
        .then((blob) => {
          if (cancelled) return
          const url = URL.createObjectURL(blob)
          setSrc((prev) => {
            if (prev) URL.revokeObjectURL(prev)
            blobRef.current = url
            return url
          })
        })
        .catch((e) => {
          if (cancelled || (e instanceof Error && e.name === 'AbortError')) return
          setError(true)
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }, DEBOUNCE_MS)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
      abort?.abort()
    }
  }, [json])

  return { src, loading, error }
}

/** Fetches the card as a PNG and triggers a browser download. */
export async function downloadCard(payload: CardPayload, filename: string): Promise<void> {
  const res = await fetch(CARD_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, download: true }),
  })
  if (!res.ok) throw new Error(`Card render failed (HTTP ${res.status})`)
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  try {
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
  } finally {
    // Give the click a tick before revoking.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}
