import { Suspense, useState } from 'react'
import type { SanityConfig } from '@sanity/sdk'
import { SanityApp, type DocumentHandle } from '@sanity/sdk-react'
import { Card, Flex, Spinner, Text, ThemeProvider } from '@sanity/ui'
import { buildTheme } from '@sanity/ui/theme'
import { PROJECT_ID, DATASET } from './config'
import { PostList } from './components/PostList'
import { PostEditor } from './components/PostEditor'

const theme = buildTheme()

const config: SanityConfig[] = [
  {
    projectId: PROJECT_ID,
    dataset: DATASET,
  },
]

function Loading({ label }: { label: string }) {
  return (
    <Flex align="center" justify="center" padding={6} gap={3} style={{ height: '100%' }}>
      <Spinner muted />
      <Text size={1} muted>
        {label}
      </Text>
    </Flex>
  )
}

export default function App() {
  const [selected, setSelected] = useState<DocumentHandle | null>(null)

  return (
    <ThemeProvider theme={theme}>
      <SanityApp config={config} fallback={<Loading label="Connecting to Sanity…" />}>
        <Flex style={{ height: '100vh', overflow: 'hidden' }}>
          <Card
            borderRight
            style={{ width: 360, minWidth: 300, height: '100%', overflowY: 'auto' }}
          >
            <Suspense fallback={<Loading label="Loading posts…" />}>
              <PostList selected={selected} onSelect={setSelected} />
            </Suspense>
          </Card>
          <Card flex={1} style={{ height: '100%', overflowY: 'auto' }} tone="transparent">
            {selected ? (
              <Suspense key={selected.documentId} fallback={<Loading label="Loading post…" />}>
                <PostEditor handle={selected} onDeleted={() => setSelected(null)} />
              </Suspense>
            ) : (
              <Flex align="center" justify="center" style={{ height: '100%' }} padding={6}>
                <Text muted size={1}>
                  Select a post on the left, or create a new one.
                </Text>
              </Flex>
            )}
          </Card>
        </Flex>
      </SanityApp>
    </ThemeProvider>
  )
}
