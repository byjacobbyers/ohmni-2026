import { Suspense, useState } from 'react'
import {
  useDocuments,
  useDocumentProjection,
  useApplyDocumentActions,
  createDocument,
  type DocumentHandle,
} from '@sanity/sdk-react'
import { Box, Button, Card, Flex, Stack, Tab, TabList, Text } from '@sanity/ui'
import { AddIcon } from '@sanity/icons/Add'
import { DOCUMENT_TYPE, STATUSES, formatTitle, type Status } from '../lib/post-constants'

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
  }>({
    ...handle,
    projection: `{ title, format, publishedDate }`,
  })

  return (
    <Card
      as="button"
      onClick={() => onSelect(handle)}
      padding={3}
      radius={2}
      pressed={isSelected}
      tone={isSelected ? 'primary' : 'default'}
      style={{ textAlign: 'left', width: '100%' }}
    >
      <Stack space={2}>
        <Text size={1} weight="medium" textOverflow="ellipsis">
          {data?.title || 'Untitled post'}
        </Text>
        <Text size={0} muted>
          {[formatTitle(data?.format || undefined), data?.publishedDate]
            .filter(Boolean)
            .join(' · ') || '—'}
        </Text>
      </Stack>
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
    orderings: [{ field: '_createdAt', direction: 'desc' }],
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
      await apply(createDocument(handle))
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
