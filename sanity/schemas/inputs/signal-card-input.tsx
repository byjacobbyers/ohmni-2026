'use client'

/**
 * Live Signal card preview for `linkedinPost.signalCard`, following the
 * pattern of [`auto-share-image-input.tsx`](./auto-share-image-input.tsx):
 * debounced POST to `/api/og/linkedin` with the **current form** heading and
 * background, so the preview tracks unsaved edits. The author header comes
 * from the `linkedinSettings` singleton, resolved server-side.
 */

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { ObjectInputProps } from 'sanity'
import { useFormValue } from 'sanity'
import { Stack, Text, Box, Spinner } from '@sanity/ui'
import { getPublicSiteUrl } from '@/lib/site-url'
import { appOriginInBrowser } from '../../studio-site'
import { hasPortableHeading } from '@/lib/og-simple-text'

function normalizeOrigin(url: string): string {
  return url.replace(/\/+$/, '')
}

const subscribeToNothing = () => () => {}

/** Prefer the tab's origin so the preview hits the same Next app as Studio. */
function usePreviewOrigin(): string {
  return useSyncExternalStore(
    subscribeToNothing,
    () => normalizeOrigin(appOriginInBrowser()),
    () => normalizeOrigin(getPublicSiteUrl())
  )
}

const PREVIEW_DEBOUNCE_MS = 380

export default function SignalCardInput(props: ObjectInputProps) {
  const { value, renderDefault } = props
  const document = useFormValue([]) as Record<string, unknown> | undefined
  const docTitle = typeof document?.title === 'string' ? document.title : ''
  const docId = typeof document?._id === 'string' ? document._id : ''

  const [previewSrc, setPreviewSrc] = useState<string | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const blobUrlRef = useRef<string | null>(null)

  const origin = usePreviewOrigin()
  const heading = (value as { heading?: unknown } | undefined)?.heading
  const background = (value as { background?: string } | undefined)?.background
  const canPreview = Boolean(origin) && (hasPortableHeading(heading) || docTitle.trim().length > 0)

  useEffect(() => {
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current)
        blobUrlRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (!canPreview) {
      setPreviewSrc((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        blobUrlRef.current = null
        return null
      })
      setPreviewLoading(false)
      return
    }

    let cancelled = false
    let abort: AbortController | null = null
    const timer = window.setTimeout(() => {
      abort = new AbortController()
      setPreviewLoading(true)

      fetch(`${origin}/api/og/linkedin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ heading, background, title: docTitle }),
        signal: abort.signal,
      })
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`)
          return res.blob()
        })
        .then((blob) => {
          if (cancelled) return
          const url = URL.createObjectURL(blob)
          setPreviewSrc((prev) => {
            if (prev) URL.revokeObjectURL(prev)
            blobUrlRef.current = url
            return url
          })
        })
        .catch((e) => {
          if (cancelled || (e instanceof Error && e.name === 'AbortError')) return
          setPreviewSrc((prev) => {
            if (prev) URL.revokeObjectURL(prev)
            blobUrlRef.current = null
            return null
          })
        })
        .finally(() => {
          if (!cancelled) setPreviewLoading(false)
        })
    }, PREVIEW_DEBOUNCE_MS)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
      abort?.abort()
    }
  }, [canPreview, origin, heading, background, docTitle])

  const downloadUrl =
    origin && docId
      ? `${origin}/api/og/linkedin?id=${encodeURIComponent(docId)}&download=1`
      : null

  return (
    <Stack space={4}>
      {!canPreview ? (
        <Text size={1} muted>
          Add a statement (or a post title) to preview the Signal card. Requires the Next site
          running so <code>/api/og/linkedin</code> is available.
        </Text>
      ) : (
        <Box>
          <Text size={1} weight="semibold" style={{ marginBottom: 8 }}>
            Preview (live form, debounced)
          </Text>
          <Text size={1} muted style={{ marginBottom: 8 }}>
            1080×1350, rendered with the author header from LinkedIn Settings.
            {downloadUrl ? (
              <>
                {' '}
                <a href={downloadUrl} target="_blank" rel="noreferrer">
                  Download PNG
                </a>{' '}
                (saved document state).
              </>
            ) : null}
          </Text>
          <Box
            padding={2}
            style={{
              border: '1px solid var(--card-border-color)',
              borderRadius: 4,
              background: 'var(--card-bg-color)',
              position: 'relative',
              minHeight: 120,
            }}
          >
            {previewLoading ? (
              <Box padding={4} style={{ display: 'flex', justifyContent: 'center' }}>
                <Spinner />
              </Box>
            ) : null}
            {previewSrc ? (
              /* eslint-disable-next-line @next/next/no-img-element -- Studio preview blob URL */
              <img
                src={previewSrc}
                alt=""
                width={432}
                height={540}
                style={{
                  width: '100%',
                  maxWidth: 432,
                  height: 'auto',
                  display: 'block',
                  borderRadius: 2,
                  opacity: previewLoading ? 0.55 : 1,
                }}
              />
            ) : !previewLoading ? (
              <Text size={1} muted>
                Could not load preview. Ensure the site is running.
              </Text>
            ) : null}
          </Box>
        </Box>
      )}

      {renderDefault(props)}
    </Stack>
  )
}
