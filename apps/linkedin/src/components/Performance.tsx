import {
  Fragment,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react'
import { useQuery } from '@sanity/sdk-react'
import { Box, Card, Flex, Grid, Stack, Text } from '@sanity/ui'
import { DOCUMENT_TYPE, PILLARS, formatTitle } from '../lib/post-constants'

/**
 * Performance view over published posts.
 *
 * Forms (per the data's job, not decoration):
 * - KPI tiles for the headline numbers.
 * - Impressions per post over time (columns) with a trailing-median line as
 *   the moving baseline — outliers only mean something against it.
 * - Comments per post on the same timeline (comments are the strongest
 *   distribution signal on LinkedIn now; separate chart, never a second axis).
 * - Median impressions by pillar and by format (ranked bars; median, not
 *   mean, so one 13K outlier doesn't rewrite the story).
 * - A ranked table as the always-available, hover-free reading of the data.
 */

export type Row = {
  _id: string
  title: string | null
  publishedDate: string
  impressions: number | null
  likes: number | null
  comments: number | null
  pillar: string | null
  format: string | null
  engagementScore: number | null
  qualityScore: number | null
  boosted: boolean | null
}

const QUERY = `*[_type == "${DOCUMENT_TYPE}" && status == "published" && defined(publishedDate)] | order(publishedDate asc) {
  _id, title, publishedDate, impressions, likes, comments, pillar, format,
  engagementScore, qualityScore, boosted
}`

const SERIES = '#3265fd' // brand primary; passes contrast on light + dark surfaces
const BOOSTED = '#98a1b3' // de-emphasis gray: paid reach is context, organic is the story
const INK = 'var(--card-fg-color)'
const INK_MUTED = 'var(--card-muted-fg-color)'
const GRID = 'var(--card-border-color)'
const SURFACE = 'var(--card-bg-color)'

const TRAILING_WINDOW = 10
const BASELINE_WINDOW = 20

function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2
    ? sorted[mid]
    : Math.round((sorted[mid - 1] + sorted[mid]) / 2)
}

function niceCeil(value: number): number {
  if (value <= 0) return 1
  const power = 10 ** Math.floor(Math.log10(value))
  for (const step of [1, 2, 2.5, 5, 10]) {
    if (value <= step * power) return step * power
  }
  return 10 * power
}

function fmt(n: number): string {
  if (n >= 10000) return `${(n / 1000).toFixed(n >= 100000 ? 0 : 1)}K`
  return n.toLocaleString()
}

function useWidth(initial = 880): [RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(initial)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width
      if (w) setWidth(w)
    })
    observer.observe(el)
    setWidth(el.clientWidth || initial)
    return () => observer.disconnect()
  }, [initial])
  return [ref, width]
}

function monthLabel(date: string): string {
  const d = new Date(`${date}T12:00:00Z`)
  return d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })
}

function StatTile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <Card padding={3} radius={2} border>
      <Stack space={3}>
        <Text size={1} muted>
          {label}
        </Text>
        <Text size={4} weight="semibold">
          {value}
        </Text>
        {note ? (
          <Text size={0} muted>
            {note}
          </Text>
        ) : null}
      </Stack>
    </Card>
  )
}

type TooltipState = { index: number; x: number; y: number } | null

function PostTooltip({ row, x, y }: { row: Row; x: number; y: number }) {
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: 'translate(-50%, -100%)',
        pointerEvents: 'none',
        background: SURFACE,
        border: `1px solid ${GRID}`,
        borderRadius: 4,
        boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
        padding: '8px 10px',
        zIndex: 5,
        minWidth: 180,
        maxWidth: 260,
      }}
    >
      <Stack space={2}>
        <Text size={1} weight="semibold">
          {`${(row.impressions ?? 0).toLocaleString()} impressions`}
        </Text>
        <Text size={0} textOverflow="ellipsis">
          {row.title || 'Untitled post'}
        </Text>
        <Text size={0} muted>
          {[
            row.publishedDate,
            `${row.likes ?? 0} reactions`,
            `${row.comments ?? 0} comments`,
          ].join(' · ')}
        </Text>
        <Text size={0} muted>
          {[
            PILLARS.find((p) => p.value === row.pillar)?.title,
            formatTitle(row.format || undefined),
          ]
            .filter(Boolean)
            .join(' · ') || '—'}
        </Text>
      </Stack>
    </div>
  )
}

function TimelineChart({
  rows,
  metric,
  height,
  clipValue,
  trailing,
  hoverIndex,
  onHover,
  labelExtremes,
}: {
  rows: Row[]
  metric: (row: Row) => number
  height: number
  /** Values above this are drawn clipped with their true value printed. */
  clipValue?: number
  /** Optional trailing-median overlay, one value per row (NaN = not defined). */
  trailing?: number[]
  hoverIndex: number | null
  onHover: (state: TooltipState) => void
  labelExtremes?: number
}) {
  const [ref, width] = useWidth()
  const pad = { top: 26, right: 8, bottom: 22, left: 40 }
  const innerW = Math.max(120, width - pad.left - pad.right)
  const innerH = height - pad.top - pad.bottom
  const values = rows.map(metric)

  const maxValue = Math.max(1, ...values)
  let yMax: number
  let ticks: number[]
  if (clipValue && maxValue > clipValue) {
    yMax = clipValue
    const step = niceCeil(clipValue / 4)
    ticks =
      clipValue % step === 0
        ? Array.from({ length: clipValue / step + 1 }, (_, i) => i * step)
        : [0, Math.round(clipValue / 2), clipValue]
  } else {
    const step = niceCeil(maxValue / 3)
    yMax = Math.ceil(maxValue / step) * step
    ticks = Array.from({ length: yMax / step + 1 }, (_, i) => i * step)
  }

  const band = innerW / Math.max(1, rows.length)
  const barW = Math.max(3, Math.min(24, band - 2))
  const yOf = (v: number) => pad.top + innerH - (Math.min(v, yMax) / yMax) * innerH

  // Direct-label only the extremes (clipped bars always; else the single max).
  const labelCount = labelExtremes ?? 0
  const labeled = new Set<number>()
  if (labelCount > 0) {
    ;[...values.keys()]
      .sort((a, b) => values[b] - values[a])
      .slice(0, labelCount)
      .forEach((i) => {
        if (values[i] > 0) labeled.add(i)
      })
  }
  values.forEach((v, i) => {
    if (clipValue && v > clipValue) labeled.add(i)
  })

  // Month boundaries for the x axis.
  const monthTicks: { index: number; label: string }[] = []
  rows.forEach((row, i) => {
    const label = monthLabel(row.publishedDate)
    if (i === 0 || label !== monthLabel(rows[i - 1].publishedDate)) {
      monthTicks.push({ index: i, label })
    }
  })

  const trailingPath = useMemo(() => {
    if (!trailing) return null
    let path = ''
    trailing.forEach((v, i) => {
      if (!Number.isFinite(v)) return
      const x = pad.left + i * band + band / 2
      const y = yOf(v)
      path += path ? ` L ${x.toFixed(1)} ${y.toFixed(1)}` : `M ${x.toFixed(1)} ${y.toFixed(1)}`
    })
    return path || null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trailing, band, innerH, yMax])

  return (
    <div ref={ref} style={{ position: 'relative', width: '100%' }}>
      <svg
        width={width}
        height={height}
        role="img"
        style={{ display: 'block', fontFamily: 'inherit' }}
      >
        {ticks.map((t) => (
          <Fragment key={t}>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={yOf(t)}
              y2={yOf(t)}
              stroke={GRID}
              strokeWidth={1}
            />
            <text
              x={pad.left - 6}
              y={yOf(t) + 3}
              textAnchor="end"
              fontSize={10}
              fill={INK_MUTED}
            >
              {fmt(t)}
            </text>
          </Fragment>
        ))}
        {monthTicks.map((m) => (
          <text
            key={m.index}
            x={pad.left + m.index * band + band / 2}
            y={height - 6}
            textAnchor="middle"
            fontSize={10}
            fill={INK_MUTED}
          >
            {m.label}
          </text>
        ))}
        {rows.map((row, i) => {
          const v = values[i]
          const clipped = Boolean(clipValue && v > clipValue)
          const x = pad.left + i * band + (band - barW) / 2
          const y = yOf(v)
          const h = pad.top + innerH - y
          if (v <= 0) return null
          const fill = row.boosted ? BOOSTED : SERIES
          return (
            <Fragment key={row._id}>
              {/* rounded data-end, square baseline */}
              <path
                d={`M ${x} ${pad.top + innerH}
                    L ${x} ${y + 4}
                    Q ${x} ${y} ${x + 4} ${y}
                    L ${x + barW - 4} ${y}
                    Q ${x + barW} ${y} ${x + barW} ${y + 4}
                    L ${x + barW} ${pad.top + innerH} Z`}
                fill={fill}
                style={hoverIndex === i ? { filter: 'brightness(1.18)' } : undefined}
              />
              {clipped ? (
                <>
                  <line
                    x1={x - 2}
                    x2={x + barW + 2}
                    y1={y + 11}
                    y2={y + 7}
                    stroke={SURFACE}
                    strokeWidth={2.5}
                  />
                  <line
                    x1={x - 2}
                    x2={x + barW + 2}
                    y1={y + 17}
                    y2={y + 13}
                    stroke={SURFACE}
                    strokeWidth={2.5}
                  />
                </>
              ) : null}
              {labeled.has(i) ? (
                <text
                  x={x + barW / 2}
                  y={y - 5}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={600}
                  fill={INK}
                >
                  {v.toLocaleString()}
                </text>
              ) : null}
            </Fragment>
          )
        })}
        {trailingPath ? (
          <path
            d={trailingPath}
            fill="none"
            stroke={INK_MUTED}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
        {/* hover hit targets: the full band, not the painted bar */}
        {rows.map((row, i) => (
          <rect
            key={`hit-${row._id}`}
            x={pad.left + i * band}
            y={pad.top}
            width={band}
            height={innerH}
            fill="transparent"
            tabIndex={0}
            style={{ outline: 'none', cursor: 'default' }}
            onPointerMove={() =>
              onHover({
                index: i,
                x: pad.left + i * band + band / 2,
                y: yOf(values[i]) - 8,
              })
            }
            onFocus={() =>
              onHover({
                index: i,
                x: pad.left + i * band + band / 2,
                y: yOf(values[i]) - 8,
              })
            }
            onPointerLeave={() => onHover(null)}
            onBlur={() => onHover(null)}
          />
        ))}
      </svg>
    </div>
  )
}

function RankedBars({
  items,
}: {
  items: { label: string; count: number; value: number }[]
}) {
  const max = Math.max(1, ...items.map((item) => item.value))
  return (
    <Stack space={3}>
      {items.map((item) => (
        <Flex key={item.label} align="center" gap={2}>
          <Box style={{ width: 104, flexShrink: 0 }}>
            <Text size={1} textOverflow="ellipsis">
              {item.label}{' '}
              <span style={{ color: INK_MUTED }}>({item.count})</span>
            </Text>
          </Box>
          <Box flex={1}>
            <div
              style={{
                width: `${Math.max(2, (item.value / max) * 100)}%`,
                height: 12,
                background: SERIES,
                borderRadius: '0 4px 4px 0',
              }}
            />
          </Box>
          <Box style={{ width: 52, flexShrink: 0, textAlign: 'right' }}>
            <Text size={1} style={{ fontVariantNumeric: 'tabular-nums' }}>
              {item.value.toLocaleString()}
            </Text>
          </Box>
        </Flex>
      ))}
    </Stack>
  )
}

function LegendKey({ kind, color, label }: { kind: 'rect' | 'line'; color: string; label: string }) {
  return (
    <Flex align="center" gap={2}>
      {kind === 'rect' ? (
        <div style={{ width: 12, height: 12, borderRadius: 3, background: color }} />
      ) : (
        <div style={{ width: 16, height: 2, borderRadius: 1, background: color }} />
      )}
      <Text size={0} muted>
        {label}
      </Text>
    </Flex>
  )
}

export function Performance({
  onOpenPost,
}: {
  onOpenPost: (documentId: string) => void
}) {
  const { data } = useQuery<Row[]>({ query: QUERY })
  return <PerformancePanels rows={data ?? []} onOpenPost={onOpenPost} />
}

/** Presentational half, kept separate so it can be rendered with fixture data. */
export function PerformancePanels({
  rows,
  onOpenPost,
}: {
  rows: Row[]
  onOpenPost: (documentId: string) => void
}) {
  const [tooltip, setTooltip] = useState<TooltipState>(null)
  const [commentsTooltip, setCommentsTooltip] = useState<TooltipState>(null)

  const stats = useMemo(() => {
    // Paid reach is context, not signal: every baseline is organic-only.
    const organic = rows.filter((row) => !row.boosted)
    const organicImpressions = organic.map((row) => row.impressions ?? 0)
    const baseline = median(organicImpressions.slice(-BASELINE_WINDOW))
    const trailing = rows.map((_, i) => {
      const windowValues = rows
        .slice(0, i)
        .filter((row) => !row.boosted)
        .map((row) => row.impressions ?? 0)
        .slice(-TRAILING_WINDOW)
      return windowValues.length >= 3 ? median(windowValues) : NaN
    })
    // Clip the y-axis where a runaway outlier would flatten everything else:
    // use a nice ceiling over the 92nd percentile, but only when the max is
    // far above it. Clipped bars print their true value.
    const impressions = rows.map((row) => row.impressions ?? 0)
    const sorted = [...impressions].sort((a, b) => a - b)
    const p92 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.92))] || 0
    const clipCandidate = niceCeil(p92)
    const maxImpressions = Math.max(0, ...impressions)
    const clipValue = maxImpressions > clipCandidate * 2 ? clipCandidate : undefined
    const commentCounts = organic.map((row) => row.comments ?? 0)
    return {
      organicCount: organic.length,
      baseline,
      trailing,
      clipValue,
      medianComments: median(commentCounts),
      totalComments: rows.reduce((sum, row) => sum + (row.comments ?? 0), 0),
      hasBoosted: organic.length < rows.length,
    }
  }, [rows])

  const organicRows = useMemo(() => rows.filter((row) => !row.boosted), [rows])

  const byPillar = useMemo(() => {
    return PILLARS.map((pillar) => {
      const group = organicRows.filter((row) => row.pillar === pillar.value)
      return {
        label: pillar.title,
        count: group.length,
        value: median(group.map((row) => row.impressions ?? 0)),
      }
    })
      .filter((item) => item.count > 0)
      .sort((a, b) => b.value - a.value)
  }, [organicRows])

  const byFormat = useMemo(() => {
    const formats = [...new Set(organicRows.map((row) => row.format || 'text'))]
    return formats
      .map((format) => {
        const group = organicRows.filter((row) => (row.format || 'text') === format)
        return {
          label: formatTitle(format),
          count: group.length,
          value: median(group.map((row) => row.impressions ?? 0)),
        }
      })
      .sort((a, b) => b.value - a.value)
  }, [organicRows])

  const ranked = useMemo(
    () => [...rows].sort((a, b) => (b.impressions ?? 0) - (a.impressions ?? 0)),
    [rows]
  )

  if (rows.length === 0) {
    return (
      <Flex align="center" justify="center" padding={6} style={{ height: '100%' }}>
        <Text muted size={1}>
          No published posts with a date yet — performance shows up here once they exist.
        </Text>
      </Flex>
    )
  }

  return (
    <Box padding={4} style={{ maxWidth: 1080, margin: '0 auto' }}>
      <Stack space={4}>
        <Grid columns={[2, 2, 4]} gap={3}>
          <StatTile label="Published posts" value={String(rows.length)} />
          <StatTile
            label="Baseline impressions"
            value={fmt(stats.baseline)}
            note={`Median of the last ${Math.min(BASELINE_WINDOW, stats.organicCount)} organic posts`}
          />
          <StatTile
            label="Outlier bar"
            value={fmt(stats.baseline * 2)}
            note="2× baseline — above this is a real outlier"
          />
          <StatTile
            label="Median comments"
            value={String(stats.medianComments)}
            note={`${stats.totalComments.toLocaleString()} total`}
          />
        </Grid>

        <Card padding={4} radius={2} border>
          <Stack space={3}>
            <Flex align="center" justify="space-between" gap={3} wrap="wrap">
              <Text size={1} weight="semibold">
                Impressions per post
              </Text>
              <Flex gap={3}>
                <LegendKey kind="rect" color={SERIES} label="Organic" />
                {stats.hasBoosted ? (
                  <LegendKey kind="rect" color={BOOSTED} label="Boosted (paid)" />
                ) : null}
                <LegendKey
                  kind="line"
                  color={INK_MUTED}
                  label={`Trailing organic median (prev ${TRAILING_WINDOW})`}
                />
              </Flex>
            </Flex>
            <div style={{ position: 'relative' }}>
              <TimelineChart
                rows={rows}
                metric={(row) => row.impressions ?? 0}
                height={240}
                clipValue={stats.clipValue}
                trailing={stats.trailing}
                hoverIndex={tooltip?.index ?? null}
                onHover={setTooltip}
                labelExtremes={1}
              />
              {tooltip ? (
                <PostTooltip row={rows[tooltip.index]} x={tooltip.x} y={tooltip.y} />
              ) : null}
            </div>
            {stats.clipValue ? (
              <Text size={0} muted>
                Axis clipped at {fmt(stats.clipValue)} so the everyday posts stay readable;
                clipped bars print their true value.
              </Text>
            ) : null}
          </Stack>
        </Card>

        <Card padding={4} radius={2} border>
          <Stack space={3}>
            <Text size={1} weight="semibold">
              Comments per post
            </Text>
            <Text size={0} muted>
              Comments count more than reach now — a post that starts conversation gets
              distributed.
            </Text>
            <div style={{ position: 'relative' }}>
              <TimelineChart
                rows={rows}
                metric={(row) => row.comments ?? 0}
                height={150}
                hoverIndex={commentsTooltip?.index ?? null}
                onHover={setCommentsTooltip}
                labelExtremes={1}
              />
              {commentsTooltip ? (
                <PostTooltip
                  row={rows[commentsTooltip.index]}
                  x={commentsTooltip.x}
                  y={commentsTooltip.y}
                />
              ) : null}
            </div>
          </Stack>
        </Card>

        <Grid columns={[1, 1, 2]} gap={3}>
          <Card padding={4} radius={2} border>
            <Stack space={4}>
              <Stack space={2}>
                <Text size={1} weight="semibold">
                  Median impressions by pillar
                </Text>
                <Text size={0} muted>
                  Organic posts only
                </Text>
              </Stack>
              <RankedBars items={byPillar} />
            </Stack>
          </Card>
          <Card padding={4} radius={2} border>
            <Stack space={4}>
              <Stack space={2}>
                <Text size={1} weight="semibold">
                  Median impressions by format
                </Text>
                <Text size={0} muted>
                  Organic posts only
                </Text>
              </Stack>
              <RankedBars items={byFormat} />
            </Stack>
          </Card>
        </Grid>

        <Card padding={4} radius={2} border>
          <Stack space={3}>
            <Text size={1} weight="semibold">
              All published posts, ranked
            </Text>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: 13,
                color: INK,
              }}
            >
              <thead>
                <tr>
                  {['Post', 'Date', 'Pillar', 'Format', 'Impr.', 'Reactions', 'Comments', 'Perf', 'Quality'].map(
                    (heading, i) => (
                      <th
                        key={heading}
                        style={{
                          textAlign: i < 4 ? 'left' : 'right',
                          padding: '6px 8px',
                          color: 'var(--card-muted-fg-color)',
                          fontWeight: 600,
                          borderBottom: `1px solid ${GRID}`,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {heading}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {ranked.map((row) => (
                  <tr
                    key={row._id}
                    onClick={() => onOpenPost(row._id)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td
                      style={{
                        padding: '6px 8px',
                        borderBottom: `1px solid ${GRID}`,
                        maxWidth: 320,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {row.title || 'Untitled post'}
                      {row.boosted ? (
                        <span style={{ color: 'var(--card-muted-fg-color)' }}> · Boosted</span>
                      ) : null}
                    </td>
                    <td style={cellStyle(false)}>{row.publishedDate}</td>
                    <td style={cellStyle(false)}>
                      {PILLARS.find((p) => p.value === row.pillar)?.title || '—'}
                    </td>
                    <td style={cellStyle(false)}>{formatTitle(row.format || undefined)}</td>
                    <td style={cellStyle(true)}>{(row.impressions ?? 0).toLocaleString()}</td>
                    <td style={cellStyle(true)}>{row.likes ?? 0}</td>
                    <td style={cellStyle(true)}>{row.comments ?? 0}</td>
                    <td style={cellStyle(true)}>{row.engagementScore ?? '—'}</td>
                    <td style={cellStyle(true)}>{row.qualityScore ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Text size={0} muted>
              Click a row to open the post.
            </Text>
          </Stack>
        </Card>
      </Stack>
    </Box>
  )
}

function cellStyle(numeric: boolean): CSSProperties {
  return {
    padding: '6px 8px',
    borderBottom: '1px solid var(--card-border-color)',
    whiteSpace: 'nowrap',
    ...(numeric
      ? { textAlign: 'right' as const, fontVariantNumeric: 'tabular-nums' as const }
      : { textAlign: 'left' as const }),
  }
}
