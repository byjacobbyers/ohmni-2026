import { Suspense, useRef, useState } from 'react'
import {
  useClient,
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
  useToast,
} from '@sanity/ui'
import { CopyIcon } from '@sanity/icons/Copy'
import { LaunchIcon } from '@sanity/icons/Launch'
import { PublishIcon } from '@sanity/icons/Publish'
import { TrashIcon } from '@sanity/icons/Trash'
import { UploadIcon } from '@sanity/icons/Upload'
import type { ChangeEvent } from 'react'
import {
  FORMATS,
  PILLARS,
  HOOK_CHARS,
  MAX_CHARS,
  STATUSES,
} from '../lib/post-constants'
import { studioEditUrl } from '../config'
import { fileUrlFromRef, imagePreviewUrlFromRef } from '../lib/image-url'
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

type ImageItem = {
  _key: string
  _type?: string
  alt?: string
  asset?: { _type?: string; _ref?: string }
}
type FileValue = { _type?: string; asset?: { _type?: string; _ref?: string } } | null

function randomKey(): string {
  return Math.random().toString(36).slice(2, 10)
}

function MediaSection({ handle, format }: { handle: DocumentHandle; format: string }) {
  const client = useClient({ apiVersion: '2025-02-19' })
  const toast = useToast()
  const { data: images } = useDocument<ImageItem[] | null>({ ...handle, path: 'images' })
  const editImages = useEditDocument<ImageItem[] | null>({ ...handle, path: 'images' })
  const { data: video } = useDocument<FileValue>({ ...handle, path: 'video' })
  const editVideo = useEditDocument<FileValue>({ ...handle, path: 'video' })
  const fileInput = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  const isVideo = format === 'video'
  const imageUrls = (images || [])
    .map((image) => ({
      key: image._key,
      alt: image.alt || '',
      url: imagePreviewUrlFromRef(image.asset?._ref, 640),
    }))
    .filter((image) => image.url)
  const videoUrl = isVideo ? fileUrlFromRef(video?.asset?._ref) : null
  const hasMedia = imageUrls.length > 0 || Boolean(videoUrl)

  async function handleFiles(list: FileList | null) {
    if (!list || list.length === 0) return
    setUploading(true)
    try {
      if (isVideo) {
        const file = list[0]
        const asset = await client.assets.upload('file', file, { filename: file.name })
        editVideo({ _type: 'file', asset: { _type: 'reference', _ref: asset._id } })
        toast.push({ status: 'success', title: 'Video uploaded', description: file.name })
      } else {
        const added: ImageItem[] = []
        for (const file of Array.from(list)) {
          const asset = await client.assets.upload('image', file, { filename: file.name })
          added.push({
            _key: randomKey(),
            _type: 'defaultImage',
            asset: { _type: 'reference', _ref: asset._id },
          })
        }
        editImages([...(images || []), ...added])
        toast.push({
          status: 'success',
          title: added.length > 1 ? `${added.length} images uploaded` : 'Image uploaded',
        })
      }
    } catch (err) {
      toast.push({
        status: 'error',
        title: 'Upload failed',
        description: err instanceof Error ? err.message : String(err),
      })
    } finally {
      setUploading(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  function removeImage(key: string) {
    const next = (images || []).filter((image) => image._key !== key)
    editImages(next.length > 0 ? next : null)
  }

  return (
    <Card padding={3} radius={2} border tone={hasMedia ? 'default' : 'caution'}>
      <Stack space={3}>
        <Flex align="center" justify="space-between">
          <Text size={1} weight="medium">
            {isVideo ? 'Video' : 'Image(s)'}
          </Text>
          <Button
            icon={UploadIcon}
            text={
              uploading
                ? 'Uploading…'
                : isVideo
                  ? videoUrl
                    ? 'Replace video'
                    : 'Upload video'
                  : imageUrls.length > 0
                    ? 'Add image'
                    : 'Upload image'
            }
            fontSize={1}
            padding={2}
            mode="ghost"
            tone="primary"
            disabled={uploading}
            onClick={() => fileInput.current?.click()}
          />
        </Flex>
        <input
          ref={fileInput}
          type="file"
          accept={isVideo ? 'video/*' : 'image/*'}
          multiple={!isVideo}
          style={{ display: 'none' }}
          onChange={(e: ChangeEvent<HTMLInputElement>) => handleFiles(e.currentTarget.files)}
        />
        {imageUrls.length > 0 ? (
          <Flex gap={2} wrap="wrap" align="flex-start">
            {imageUrls.map((image) => (
              <Stack key={image.key} space={1}>
                <img
                  src={image.url || undefined}
                  alt={image.alt}
                  style={{
                    maxWidth: imageUrls.length > 1 ? 150 : 310,
                    maxHeight: 310,
                    borderRadius: 3,
                    display: 'block',
                    border: '1px solid var(--card-border-color)',
                  }}
                />
                <Button
                  text="Remove"
                  fontSize={0}
                  padding={1}
                  mode="bleed"
                  tone="critical"
                  disabled={uploading}
                  onClick={() => removeImage(image.key)}
                />
              </Stack>
            ))}
          </Flex>
        ) : null}
        {videoUrl ? (
          <Stack space={1}>
            <video
              controls
              preload="metadata"
              src={videoUrl}
              style={{ maxWidth: 310, borderRadius: 3, display: 'block' }}
            />
            <Button
              text="Remove"
              fontSize={0}
              padding={1}
              mode="bleed"
              tone="critical"
              disabled={uploading}
              onClick={() => editVideo(null)}
            />
          </Stack>
        ) : null}
        <Text size={0} muted>
          {hasMedia
            ? 'Media changes save to the draft — hit Publish changes to make them live.'
            : `No ${isVideo ? 'video' : 'image'} attached yet — upload one right here.`}
        </Text>
      </Stack>
    </Card>
  )
}

function FormatAwareSections({ handle }: { handle: DocumentHandle }) {
  const { data: format } = useDocument<string | null>({ ...handle, path: 'format' })
  const { data: title } = useDocument<string | null>({ ...handle, path: 'title' })

  if (format === 'signal') {
    return <SignalCardEditor handle={handle} title={title || ''} />
  }
  if (format === 'image' || format === 'carousel' || format === 'meme' || format === 'video') {
    return <MediaSection handle={handle} format={format} />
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
  const toast = useToast()
  const [busy, setBusy] = useState<'publish' | 'delete' | null>(null)
  const { data: status } = useDocument<string | null>({ ...handle, path: 'status' })

  async function handlePublish() {
    setBusy('publish')
    try {
      // apply() resolves with the optimistic local result; submitted() is the
      // server outcome — without awaiting it, a reverted transaction looks like success.
      const result = await apply(publishDocument(handle))
      await result.submitted()
      toast.push({
        status: 'success',
        title: 'Post published',
        description: 'The live document now matches your edits.',
      })
    } catch (err) {
      toast.push({
        status: 'error',
        title: 'Publish failed',
        description: err instanceof Error ? err.message : String(err),
      })
    } finally {
      setBusy(null)
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this post? This cannot be undone.')) return
    setBusy('delete')
    try {
      const result = await apply(deleteDocument(handle))
      await result.submitted()
      toast.push({ status: 'success', title: 'Post deleted' })
      onDeleted()
    } catch (err) {
      toast.push({
        status: 'error',
        title: 'Delete failed',
        description: err instanceof Error ? err.message : String(err),
      })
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
              href={studioEditUrl(handle.documentId, handle.documentType, status)}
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
              path="pillar"
              label="Pillar"
              options={PILLARS}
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
