import { Suspense, useState, type ComponentType } from 'react'
import {
  useDocuments,
  useDocumentProjection,
  useApplyDocumentActions,
  createDocument,
  type DocumentHandle,
} from '@sanity/sdk-react'
import { Box, Button, Card, Flex, Stack, Tab, TabList, Text } from '@sanity/ui'
import { AddIcon } from '@sanity/icons/Add'
import { ActivityIcon } from '@sanity/icons/Activity'
import { BoltIcon } from '@sanity/icons/Bolt'
import { DocumentTextIcon } from '@sanity/icons/DocumentText'
import { FaceHappyIcon } from '@sanity/icons/FaceHappy'
import { ImageIcon } from '@sanity/icons/Image'
import { ImagesIcon } from '@sanity/icons/Images'
import { PlayIcon } from '@sanity/icons/Play'
import { DOCUMENT_TYPE, STATUSES, formatTitle, type Status } from '../lib/post-constants'
import { imageUrlFromRef } from '../lib/image-url'

const FORMAT_ICONS: Record<string, ComponentType> = {
  text: DocumentTextIcon,
  signal: BoltIcon,
  image: ImageIcon,
  video: PlayIcon,
  carousel: ImagesIcon,
  meme: FaceHappyIcon,
  live: ActivityIcon,
}

type Props = {
  selected: DocumentHandle | null
  onSelect: (handle: DocumentHandle) => void
}

function PostListItem({
  handle,
  isSelected,
  onSelect,
}: {
  handle: DocumentHandle
  isSelected: boolean
  onSelect: (handle: DocumentHandle) => void
}) {
  const { data } = useDocumentProjection<{
    title: string | null
    format: string | null
    publishedDate: string | null
    impressions: number | null
    engagementScore: number | null
    qualityScore: number | null
    repostCandidate: boolean | null
    imageRef: string | null
  }>({
    ...handle,
    projection: `{ title, format, publishedDate, impressions, engagementScore, qualityScore, repostCandidate, "imageRef": images[0].asset._ref }`,
  })

  const thumbUrl = imageUrlFromRef(data?.imageRef, 96)
  const FormatIcon = FORMAT_ICONS[data?.format || 'text'] || DocumentTextIcon
  const scores =
    typeof data?.engagementScore === 'number' || typeof data?.qualityScore === 'number'
      ? `P${data?.engagementScore ?? '–'} Q${data?.qualityScore ?? '–'}`
      : null
  const subtitle =
    [
      data?.publishedDate,
      typeof data?.impressions === 'number'
        ? `${data.impressions.toLocaleString()} impressions`
        : null,
      scores,
    ]
      .filter(Boolean)
      .join(' · ') ||
    formatTitle(data?.format || undefined) ||
    'Draft'

  return (
    <Card
      as="button"
      onClick={() => onSelect(handle)}
      padding={3}
      radius={2}
      pressed={isSelected}
      tone={isSelected ? 'primary' : data?.repostCandidate ? 'positive' : 'default'}
      style={{ textAlign: 'left', width: '100%' }}
    >
      <Flex align="center" gap={3}>
        <Box flex={1} style={{ minWidth: 0 }}>
          <Stack space={2}>
            <Text size={1} weight="medium" textOverflow="ellipsis">
              {data?.title || 'Untitled post'}
            </Text>
            <Text size={0} muted textOverflow="ellipsis">
              {subtitle}
            </Text>
          </Stack>
        </Box>
        {thumbUrl ? (
          <img
            src={thumbUrl}
            alt=""
            width={40}
            height={40}
            style={{
              width: 40,
              height: 40,
              objectFit: 'cover',
              borderRadius: 3,
              flexShrink: 0,
              display: 'block',
            }}
          />
        ) : (
          <Flex
            align="center"
            justify="center"
            style={{
              width: 40,
              height: 40,
              borderRadius: 3,
              flexShrink: 0,
              border: '1px solid var(--card-border-color)',
            }}
          >
            <Text size={2} muted>
              <FormatIcon />
            </Text>
          </Flex>
        )}
      </Flex>
    </Card>
  )
}

function StatusList({
  status,
  selected,
  onSelect,
}: {
  status: Status
  selected: DocumentHandle | null
  onSelect: (handle: DocumentHandle) => void
}) {
  const { data, hasMore, isPending, loadMore } = useDocuments({
    documentType: DOCUMENT_TYPE,
    filter: 'status == $status',
    params: { status },
    batchSize: 25,
    orderings:
      status === 'published'
        ? [{ field: 'publishedDate', direction: 'desc' }]
        : [{ field: '_createdAt', direction: 'desc' }],
  })

  return (
    <Stack space={1} padding={2}>
      {data.length === 0 && !isPending ? (
        <Box padding={3}>
          <Text size={1} muted>
            Nothing here yet.
          </Text>
        </Box>
      ) : null}
      {data.map((handle) => (
        <Suspense
          key={handle.documentId}
          fallback={
            <Card padding={3} radius={2}>
              <Text size={1} muted>
                Loading…
              </Text>
            </Card>
          }
        >
          <PostListItem
            handle={handle}
            isSelected={selected?.documentId === handle.documentId}
            onSelect={onSelect}
          />
        </Suspense>
      ))}
      {hasMore ? (
        <Button
          mode="ghost"
          text={isPending ? 'Loading…' : 'Load more'}
          disabled={isPending}
          onClick={() => loadMore()}
        />
      ) : null}
    </Stack>
  )
}

export function PostList({ selected, onSelect }: Props) {
  const [status, setStatus] = useState<Status>('idea')
  const apply = useApplyDocumentActions()
  const [creating, setCreating] = useState(false)

  async function handleNewPost() {
    setCreating(true)
    try {
      const handle: DocumentHandle = {
        documentId: crypto.randomUUID(),
        documentType: DOCUMENT_TYPE,
      }
      await apply(
        createDocument(handle, {
          status,
          ...(status === 'published'
            ? { publishedDate: new Date().toISOString().slice(0, 10) }
            : {}),
        })
      )
      onSelect(handle)
    } finally {
      setCreating(false)
    }
  }

  return (
    <Stack>
      <Card padding={3} borderBottom style={{ position: 'sticky', top: 0, zIndex: 2 }}>
        <Flex align="center" justify="space-between" gap={3}>
          <Text weight="bold" size={2}>
            LinkedIn Posts
          </Text>
          <Button
            icon={AddIcon}
            text="New post"
            tone="primary"
            fontSize={1}
            padding={2}
            disabled={creating}
            onClick={handleNewPost}
          />
        </Flex>
        <Box marginTop={3}>
          <TabList space={1}>
            {STATUSES.map((s) => (
              <Tab
                key={s.value}
                id={`tab-${s.value}`}
                aria-controls={`panel-${s.value}`}
                label={s.title}
                fontSize={1}
                selected={status === s.value}
                onClick={() => setStatus(s.value)}
              />
            ))}
          </TabList>
        </Box>
      </Card>
      <Suspense
        fallback={
          <Box padding={3}>
            <Text size={1} muted>
              Loading {STATUSES.find((s) => s.value === status)?.title.toLowerCase()}…
            </Text>
          </Box>
        }
      >
        <StatusList status={status} selected={selected} onSelect={onSelect} />
      </Suspense>
    </Stack>
  )
}
