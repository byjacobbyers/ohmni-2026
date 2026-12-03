import { Suspense, useState } from 'react'
import type { SanityConfig } from '@sanity/sdk'
import { SanityApp, type DocumentHandle } from '@sanity/sdk-react'
import { Card, Flex, Spinner, Tab, TabList, Text, ThemeProvider, ToastProvider } from '@sanity/ui'
import { buildTheme } from '@sanity/ui/theme'
import { PROJECT_ID, DATASET } from './config'
import { DOCUMENT_TYPE } from './lib/post-constants'
import { PostList } from './components/PostList'
import { PostEditor } from './components/PostEditor'
import { Performance } from './components/Performance'

const theme = buildTheme()

const config: SanityConfig[] = [
  {
    projectId: PROJECT_ID,
    dataset: DATASET,
  },
]

type View = 'posts' | 'performance'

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
  const [view, setView] = useState<View>('posts')

  function openPost(documentId: string) {
    setSelected({ documentId, documentType: DOCUMENT_TYPE })
    setView('posts')
  }

  return (
    <ThemeProvider theme={theme}>
      <ToastProvider zOffset={9000}>
      <SanityApp config={config} fallback={<Loading label="Connecting to Sanity…" />}>
        <Flex direction="column" style={{ height: '100vh', overflow: 'hidden' }}>
          <Card borderBottom padding={2} style={{ flexShrink: 0 }}>
            <TabList space={1}>
              <Tab
                id="view-posts"
                aria-controls="panel-posts"
                label="Posts"
                fontSize={1}
                selected={view === 'posts'}
                onClick={() => setView('posts')}
              />
              <Tab
                id="view-performance"
                aria-controls="panel-performance"
                label="Performance"
                fontSize={1}
                selected={view === 'performance'}
                onClick={() => setView('performance')}
              />
            </TabList>
          </Card>
          {view === 'posts' ? (
            <Flex flex={1} style={{ overflow: 'hidden' }} id="panel-posts">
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
          ) : (
            <Card
              flex={1}
              style={{ overflowY: 'auto' }}
              tone="transparent"
              id="panel-performance"
            >
              <Suspense fallback={<Loading label="Loading performance…" />}>
                <Performance onOpenPost={openPost} />
              </Suspense>
            </Card>
          )}
        </Flex>
      </SanityApp>
      </ToastProvider>
    </ThemeProvider>
  )
}
