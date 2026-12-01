import { Suspense, useState } from 'react'
import {
  useDocument,
  useEditDocument,
  useApplyDocumentActions,
  publishDocument,
  deleteDocument,
  type DocumentHandle,
} from '@sanity/sdk-react'
import {
  Box,
  Button,
  Card,
  Flex,
  Grid,
  Stack,
  Text,
  TextArea,
  TextInput,
} from '@sanity/ui'
import { CopyIcon } from '@sanity/icons/Copy'
import { LaunchIcon } from '@sanity/icons/Launch'
import { PublishIcon } from '@sanity/icons/Publish'
import { TrashIcon } from '@sanity/icons/Trash'
import type { ChangeEvent } from 'react'
import {
  FORMATS,
  FUNNELS,
  HOOK_CHARS,
  MAX_CHARS,
  STATUSES,
} from '../lib/post-constants'
import { studioEditUrl } from '../config'
import { SelectField } from './fields'
import { SignalCardEditor } from './SignalCardEditor'
import { LinkedInPreview } from './LinkedInPreview'
import { TrackingFields } from './TrackingFields'

function StatusButtons({ handle }: { handle: DocumentHandle }) {
  const { data: status } = useDocument<string | null>({ ...handle, path: 'status' })
  const editStatus = useEditDocument<string | null>({ ...handle, path: 'status' })
  const { data: publishedDate } = useDocument<string | null>({
    ...handle,
    path: 'publishedDate',
  })
  const editPublishedDate = useEditDocument<string | null>({
    ...handle,
    path: 'publishedDate',
  })

  function setStatus(value: string) {
    editStatus(value)
    if (value === 'published' && !publishedDate) {
      editPublishedDate(new Date().toISOString().slice(0, 10))
    }
  }

  return (
    <Flex gap={2} wrap="wrap">
      {STATUSES.map((s) => (
        <Button
          key={s.value}
          text={s.title}
          fontSize={1}
          padding={2}
          mode={status === s.value ? 'default' : 'ghost'}
          tone={status === s.value ? 'primary' : 'default'}
          onClick={() => setStatus(s.value)}
        />
      ))}
    </Flex>
  )
}

function TitleField({ handle }: { handle: DocumentHandle }) {
  const { data } = useDocument<string | null>({ ...handle, path: 'title' })
  const edit = useEditDocument<string | null>({ ...handle, path: 'title' })
  return (
    <TextInput
      fontSize={3}
      padding={3}
      placeholder="Post name / hook"
      value={data || ''}
      onChange={(e: ChangeEvent<HTMLInputElement>) => edit(e.currentTarget.value || null)}
    />
  )
}

function BodyField({ handle }: { handle: DocumentHandle }) {
  const { data } = useDocument<string | null>({ ...handle, path: 'body' })
  const edit = useEditDocument<string | null>({ ...handle, path: 'body' })
  const [copied, setCopied] = useState(false)

  const text = data || ''
  const over = text.length > MAX_CHARS

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard can be unavailable in iframes; selection fallback not worth it here.
    }
  }

  return (
    <Stack space={2}>
      <Flex align="center" justify="space-between">
        <Text size={1} weight="medium">
          Body
        </Text>
        <Button
          icon={CopyIcon}
          text={copied ? 'Copied!' : 'Copy text'}
          fontSize={1}
          padding={2}
          mode="ghost"
          disabled={!text}
          onClick={copy}
        />
      </Flex>
      <TextArea
        rows={12}
        value={text}
        placeholder="Write the post exactly as it will be pasted into LinkedIn…"
        onChange={(e: ChangeEvent<HTMLTextAreaElement>) => edit(e.currentTarget.value || null)}
      />
      <Flex gap={3}>
        <Text size={0} muted={!over} style={over ? { color: '#c33' } : undefined}>
          {text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters
        </Text>
        <Text size={0} muted>
          Fold at ~{HOOK_CHARS}: {text.length > HOOK_CHARS ? 'hook is truncated in feed' : 'whole text shows in feed'}
        </Text>
      </Flex>
    </Stack>
  )
}

function FormatAwareSections({ handle }: { handle: DocumentHandle }) {
  const { data: format } = useDocument<string | null>({ ...handle, path: 'format' })
  const { data: title } = useDocument<string | null>({ ...handle, path: 'title' })

  if (format === 'signal') {
    return <SignalCardEditor handle={handle} title={title || ''} />
  }
  if (format === 'image' || format === 'carousel' || format === 'meme' || format === 'video') {
    return (
      <Card padding={3} radius={2} border tone="caution">
        <Text size={1} muted>
          Upload {format === 'video' ? 'the video' : 'image(s)'} on this post in Studio (Open in
          Studio, above). Everything else edits fine right here.
        </Text>
      </Card>
    )
  }
  return null
}

export function PostEditor({
  handle,
  onDeleted,
}: {
  handle: DocumentHandle
  onDeleted: () => void
}) {
  const apply = useApplyDocumentActions()
  const [busy, setBusy] = useState<'publish' | 'delete' | null>(null)

  async function handlePublish() {
    setBusy('publish')
    try {
      await apply(publishDocument(handle))
    } finally {
      setBusy(null)
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this post? This cannot be undone.')) return
    setBusy('delete')
    try {
      await apply(deleteDocument(handle))
      onDeleted()
    } finally {
      setBusy(null)
    }
  }

  return (
    <Box padding={4}>
      <Grid columns={[1, 1, 1, 2]} gap={4} style={{ maxWidth: 1280 }}>
        <Stack space={4}>
          <Flex gap={2} justify="flex-end">
            <Button
              icon={LaunchIcon}
              text="Open in Studio"
              fontSize={1}
              padding={2}
              mode="ghost"
              as="a"
              href={studioEditUrl(handle.documentId, handle.documentType)}
              target="_blank"
              rel="noreferrer"
            />
            <Button
              icon={PublishIcon}
              text={busy === 'publish' ? 'Publishing…' : 'Publish changes'}
              fontSize={1}
              padding={2}
              tone="positive"
              disabled={busy !== null}
              onClick={handlePublish}
            />
            <Button
              icon={TrashIcon}
              text="Delete"
              fontSize={1}
              padding={2}
              tone="critical"
              mode="ghost"
              disabled={busy !== null}
              onClick={handleDelete}
            />
          </Flex>
          <TitleField handle={handle} />
          <StatusButtons handle={handle} />
          <Grid columns={2} gap={3}>
            <SelectField handle={handle} path="format" label="Format" options={FORMATS} />
            <SelectField
              handle={handle}
              path="funnel"
              label="Funnel"
              options={FUNNELS}
              allowEmpty
            />
          </Grid>
          <BodyField handle={handle} />
          <FormatAwareSections handle={handle} />
          <TrackingFields handle={handle} />
          <Text size={0} muted>
            Edits save to the draft as you type. “Publish changes” makes them the live document
            version (Sanity publish — posting to LinkedIn stays manual: copy the text, download
            the card, paste the post URL back here).
          </Text>
        </Stack>
        <Stack space={3}>
          <Text size={1} weight="semibold">
            Feed preview
          </Text>
          <Suspense
            fallback={
              <Card padding={4} radius={3} border>
                <Text size={1} muted>
                  Loading preview…
                </Text>
              </Card>
            }
          >
            <LinkedInPreview handle={handle} />
          </Suspense>
        </Stack>
      </Grid>
    </Box>
  )
}
