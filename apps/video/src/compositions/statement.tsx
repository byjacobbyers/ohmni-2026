import {loadFont} from '@remotion/google-fonts/Inter'
import React from 'react'
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion'
import {z} from 'zod'
import {brandPalette} from '../lib/brand'

const {fontFamily} = loadFont('normal', {weights: ['500', '700']})

export const statementSchema = z.object({
  statement: z.string(),
  highlight: z
    .string()
    .describe('Exact phrase inside the statement to render in brand blue'),
  kicker: z.string(),
})

export type StatementProps = z.infer<typeof statementSchema>

export const statementDefaults: StatementProps = {
  statement: 'Most dashboards answer questions nobody asked.',
  highlight: 'nobody asked',
  kicker: 'Ohmni',
}

/**
 * Splits the statement into words so each can animate in on its own, the way
 * the Signal card lays out words as individual flex items. Words inside the
 * highlight phrase render in brand blue.
 */
function toWords(statement: string, highlight: string) {
  const start = highlight ? statement.indexOf(highlight) : -1
  const end = start === -1 ? -1 : start + highlight.length
  const words: {text: string; highlighted: boolean}[] = []
  let cursor = 0
  for (const match of statement.matchAll(/\S+/g)) {
    const wordStart = match.index ?? cursor
    const wordEnd = wordStart + match[0].length
    words.push({
      text: match[0],
      highlighted: start !== -1 && wordStart >= start && wordEnd <= end,
    })
    cursor = wordEnd
  }
  return words
}

export const Statement: React.FC<StatementProps> = ({
  statement,
  highlight,
  kicker,
}) => {
  const frame = useCurrentFrame()
  const {fps, durationInFrames} = useVideoConfig()
  const words = toWords(statement, highlight)

  return (
    <AbsoluteFill
      style={{
        backgroundColor: brandPalette.background,
        fontFamily,
        justifyContent: 'center',
        padding: 96,
        opacity: interpolate(
          frame,
          [durationInFrames - 0.5 * fps, durationInFrames - 0.1 * fps],
          [1, 0],
          {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
        ),
      }}
    >
      <div
        style={{
          color: brandPalette.mutedForeground,
          fontSize: 36,
          fontWeight: 500,
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          marginBottom: 48,
          opacity: interpolate(frame, [0, 0.4 * fps], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        }}
      >
        {kicker}
      </div>
      <h1
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          columnGap: '0.28em',
          rowGap: '0.1em',
          margin: 0,
          fontSize: 96,
          fontWeight: 700,
          lineHeight: 1.15,
          color: brandPalette.foreground,
          maxWidth: 1400,
        }}
      >
        {words.map((word, i) => {
          const progress = spring({
            frame: frame - 8 - i * 3,
            fps,
            config: {damping: 200},
          })
          return (
            <span
              key={i}
              style={{
                color: word.highlighted
                  ? brandPalette.primary
                  : brandPalette.foreground,
                opacity: progress,
                translate: `0 ${(1 - progress) * 24}px`,
              }}
            >
              {word.text}
            </span>
          )
        })}
      </h1>
      <div
        style={{
          position: 'absolute',
          left: 96,
          bottom: 96,
          width: 120,
          height: 8,
          backgroundColor: brandPalette.primary,
          transformOrigin: 'left',
          scale: `${spring({frame: frame - 20, fps, config: {damping: 200}})} 1`,
        }}
      />
    </AbsoluteFill>
  )
}
