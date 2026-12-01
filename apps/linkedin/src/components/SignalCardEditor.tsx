import { useMemo, useState } from 'react'
import { useDocument, useEditDocument, type DocumentHandle } from '@sanity/sdk-react'
import { Button, Card, Flex, Radio, Stack, Text, TextArea } from '@sanity/ui'
import { DownloadIcon } from '@sanity/icons/Download'
import type { ChangeEvent } from 'react'
import {
  markerTextToPortableText,
  portableTextToMarkerText,
  hasText,
} from '../lib/signal-text'
import { useAuthor } from '../lib/use-author'
import { downloadCard } from '../lib/use-card-preview'

const BACKGROUNDS = [
  { title: 'Black', value: 'black' },
  { title: 'Brand blue', value: 'primary' },
  { title: 'Neutral', value: 'secondary' },
  { title: 'Light', value: 'site' },
] as const

/**
 * Edits `signalCard` without a Portable Text editor: the statement is plain
 * text where `==phrase==` renders as the brand-blue highlight.
 */
export function SignalCardEditor({
  handle,
  title,
}: {
  handle: DocumentHandle
  title: string
}) {
  const { data: heading } = useDocument<unknown>({ ...handle, path: 'signalCard.heading' })
  const editHeading = useEditDocument<unknown>({ ...handle, path: 'signalCard.heading' })
  const { data: background } = useDocument<string | null>({
    ...handle,
    path: 'signalCard.background',
  })
  const editBackground = useEditDocument<string | null>({
    ...handle,
    path: 'signalCard.background',
  })
  const author = useAuthor()

  // Local text mirrors the stored portable text; remote edits refresh it when
  // the local draft is untouched.
  const storedText = useMemo(() => portableTextToMarkerText(heading), [heading])
  const [draft, setDraft] = useState<string | null>(null)
  const text = draft ?? storedText
  const [downloading, setDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState(false)

  function handleTextChange(e: ChangeEvent<HTMLTextAreaElement>) {
    const next = e.currentTarget.value
    setDraft(next)
    editHeading(next.trim() ? markerTextToPortableText(next) : null)
  }

  async function handleDownload() {
    setDownloading(true)
    setDownloadError(false)
    try {
      const filename = `${(title || 'signal-card').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`
      await downloadCard(
        { heading, title, background: background || 'black', author },
        filename
      )
    } catch {
      setDownloadError(true)
    } finally {
      setDownloading(false)
    }
  }

  return (
    <Card padding={3} radius={2} border>
      <Stack space={4}>
        <Flex align="center" justify="space-between" gap={3}>
          <Text size={1} weight="semibold">
            Signal card
          </Text>
          <Button
            icon={DownloadIcon}
            text={downloading ? 'Rendering…' : 'Download PNG'}
            fontSize={1}
            padding={2}
            mode="ghost"
            disabled={downloading || !(hasText(heading) || title.trim())}
            onClick={handleDownload}
          />
        </Flex>
        {downloadError ? (
          <Text size={1} style={{ color: 'var(--card-badge-critical-fg-color, #c33)' }}>
            Could not render the card. Is the site deployed and reachable?
          </Text>
        ) : null}
        <Stack space={2}>
          <Text size={1} weight="medium">
            Statement
          </Text>
          <TextArea
            rows={4}
            value={text}
            placeholder={'Marketers should create content. ==The system should handle everything else.=='}
            onChange={handleTextChange}
          />
          <Text size={0} muted>
            Wrap the key phrase in ==double equals== to render it brand blue. New lines become
            separate lines on the card. Empty statement falls back to the post title.
          </Text>
        </Stack>
        <Stack space={2}>
          <Text size={1} weight="medium">
            Background
          </Text>
          <Flex gap={3} wrap="wrap">
            {BACKGROUNDS.map((bg) => (
              <Flex key={bg.value} align="center" gap={2}>
                <Radio
                  name="signal-background"
                  checked={(background || 'black') === bg.value}
                  onChange={() => editBackground(bg.value)}
                />
                <Text size={1}>{bg.title}</Text>
              </Flex>
            ))}
          </Flex>
        </Stack>
      </Stack>
    </Card>
  )
}
