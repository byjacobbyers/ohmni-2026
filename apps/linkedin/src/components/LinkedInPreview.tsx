import { useState } from 'react'
import { useDocument, type DocumentHandle } from '@sanity/sdk-react'
import { Avatar, Box, Card, Flex, Spinner, Stack, Text } from '@sanity/ui'
import { HOOK_CHARS } from '../lib/post-constants'
import { useAuthor } from '../lib/use-author'
import { useCardPreview } from '../lib/use-card-preview'
import { hasText } from '../lib/signal-text'

/**
 * Feed-style preview: author header, body with the "…see more" fold where
 * LinkedIn actually cuts, and the live-rendered Signal card when the post's
 * format is `signal`.
 */
export function LinkedInPreview({ handle }: { handle: DocumentHandle }) {
  const { data: body } = useDocument<string | null>({ ...handle, path: 'body' })
  const { data: format } = useDocument<string | null>({ ...handle, path: 'format' })
  const { data: title } = useDocument<string | null>({ ...handle, path: 'title' })
  const { data: heading } = useDocument<unknown>({ ...handle, path: 'signalCard.heading' })
  const { data: background } = useDocument<string | null>({
    ...handle,
    path: 'signalCard.background',
  })
  const author = useAuthor()
  const [expanded, setExpanded] = useState(false)

  const isSignal = format === 'signal'
  const canRenderCard = isSignal && (hasText(heading) || Boolean(title?.trim()))
  const preview = useCardPreview(
    canRenderCard
      ? {
          heading,
          title: title || undefined,
          background: background || 'black',
          author,
        }
      : null
  )

  const text = body || ''
  const folded = !expanded && text.length > HOOK_CHARS
  const visible = folded ? text.slice(0, HOOK_CHARS) : text

  return (
    <Card radius={3} border overflow="hidden" style={{ background: 'white' }}>
      <Box padding={3}>
        <Flex align="center" gap={3}>
          <Avatar size={2} src={author.avatarUrl || undefined} />
          <Stack space={2}>
            <Text size={1} weight="semibold">
              {author.name || 'Your Name'}
            </Text>
            <Text size={0} muted>
              {author.company || 'Company'} · 1h
            </Text>
          </Stack>
        </Flex>
        <Box marginTop={3}>
          <Text size={1} style={{ whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
            {visible || 'Post text appears here…'}
            {folded ? (
              <span
                role="button"
                tabIndex={0}
                onClick={() => setExpanded(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setExpanded(true)
                }}
                style={{ color: 'var(--card-muted-fg-color, #666)', cursor: 'pointer' }}
              >
                {' '}
                …see more
              </span>
            ) : null}
          </Text>
        </Box>
      </Box>
      {canRenderCard ? (
        <Box style={{ position: 'relative', background: '#121117', minHeight: 200 }}>
          {preview.loading && !preview.src ? (
            <Flex align="center" justify="center" padding={6}>
              <Spinner muted />
            </Flex>
          ) : null}
          {preview.src ? (
            <img
              src={preview.src}
              alt=""
              style={{
                width: '100%',
                height: 'auto',
                display: 'block',
                opacity: preview.loading ? 0.6 : 1,
              }}
            />
          ) : preview.error ? (
            <Flex align="center" justify="center" padding={4}>
              <Text size={1} style={{ color: '#fff' }}>
                Card preview unavailable — check that the site is reachable.
              </Text>
            </Flex>
          ) : null}
        </Box>
      ) : null}
    </Card>
  )
}
