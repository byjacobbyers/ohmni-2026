import {loadFont} from '@remotion/google-fonts/Inter'
import {StrikeThrough} from '@remotion/rough-notation'
import React from 'react'
import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion'
import {z} from 'zod'
import {brandPalette} from '../lib/brand'

const {fontFamily} = loadFont('normal', {weights: ['500', '600', '700']})

export const marketingOsSchema = z.object({
  kicker: z.string(),
  hookBefore: z.string().describe('Hook text before the struck word'),
  hookStruck: z.string().describe('The word that gets struck through'),
  hookAfter: z.string().describe('Hook text after the struck word'),
  thesisBefore: z.string(),
  thesisHighlight: z.string().describe('Phrase rendered in brand blue'),
  thesisAfter: z.string(),
  modules: z.array(z.string()).describe('System modules that boot with a check'),
  payoffBefore: z.string(),
  payoffHighlight: z.string(),
  payoffAfter: z.string(),
  outputs: z.array(z.string()).describe('What the system produces'),
})

export type MarketingOsProps = z.infer<typeof marketingOsSchema>

export const marketingOsDefaults: MarketingOsProps = {
  kicker: 'Ohmni',
  hookBefore: 'Your website is not a',
  hookStruck: 'brochure.',
  hookAfter: '',
  thesisBefore: 'It’s an',
  thesisHighlight: 'operating system',
  thesisAfter: 'for marketing.',
  modules: [
    'design tokens',
    'section library',
    'brand palette',
    'past content',
    'llms.txt',
    '/es translations',
  ],
  payoffBefore: 'AI doesn’t start from scratch. It builds on',
  payoffHighlight: 'your system.',
  payoffAfter: '',
  outputs: ['pages', 'posts', 'emails', 'decks', 'videos'],
}

/** Scene timing (at 30 fps): hook 0–3.8s, system 3.8–9.5s, payoff 9.5–14.3s */
const HOOK_DUR = 115
const SYSTEM_DUR = 170
const PAYOFF_DUR = 145
export const MARKETING_OS_DURATION = HOOK_DUR + SYSTEM_DUR + PAYOFF_DUR

type Scale = {
  pad: number
  kicker: number
  headline: number
  module: number
  chip: number
}

/** Word-by-word headline with an optional phrase in brand blue. */
const Headline: React.FC<{
  before: string
  accent: string
  after: string
  accentStyle: 'color' | 'none'
  startFrame: number
  size: number
  children?: React.ReactNode
}> = ({before, accent, after, accentStyle, startFrame, size, children}) => {
  const frame = useCurrentFrame()
  const {fps} = useVideoConfig()
  const parts: {text: string; accent: boolean}[] = [
    ...before.split(/\s+/).filter(Boolean).map((text) => ({text, accent: false})),
    ...accent.split(/\s+/).filter(Boolean).map((text) => ({text, accent: true})),
    ...after.split(/\s+/).filter(Boolean).map((text) => ({text, accent: false})),
  ]
  return (
    <h1
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        columnGap: '0.28em',
        rowGap: '0.08em',
        margin: 0,
        fontSize: size,
        fontWeight: 700,
        lineHeight: 1.12,
        letterSpacing: '-0.02em',
        color: brandPalette.foreground,
      }}
    >
      {parts.map((word, i) => (
        <span
          key={i}
          style={{
            color:
              word.accent && accentStyle === 'color'
                ? brandPalette.primary
                : brandPalette.foreground,
            opacity: spring({frame: frame - startFrame - i * 2, fps, config: {damping: 200}}),
            translate: `0 ${(1 - spring({frame: frame - startFrame - i * 2, fps, config: {damping: 200}})) * 22}px`,
          }}
        >
          {word.text}
        </span>
      ))}
      {children}
    </h1>
  )
}

const SceneHook: React.FC<{
  props: MarketingOsProps
  scale: Scale
}> = ({props, scale}) => {
  const frame = useCurrentFrame()
  const {fps} = useVideoConfig()
  return (
    <Headline
      before={props.hookBefore}
      accent=""
      after=""
      accentStyle="none"
      startFrame={0.25 * fps}
      size={scale.headline}
    >
      <span
        style={{
          opacity: spring({
            frame: frame - 0.25 * fps - (props.hookBefore.split(/\s+/).length + 1) * 2,
            fps,
            config: {damping: 200},
          }),
        }}
      >
        <StrikeThrough
          color={brandPalette.primary}
          strokeWidth={Math.max(4, scale.headline * 0.07)}
          progress={interpolate(frame, [1.4 * fps, 2.1 * fps], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.bezier(0.65, 0, 0.35, 1),
          })}
        >
          {props.hookStruck}
        </StrikeThrough>
      </span>
      {props.hookAfter ? <span>{props.hookAfter}</span> : null}
    </Headline>
  )
}

const SceneSystem: React.FC<{
  props: MarketingOsProps
  scale: Scale
}> = ({props, scale}) => {
  const frame = useCurrentFrame()
  const {fps} = useVideoConfig()
  return (
    <div>
      <Headline
        before={props.thesisBefore}
        accent={props.thesisHighlight}
        after={props.thesisAfter}
        accentStyle="color"
        startFrame={0}
        size={scale.headline}
      />
      <div style={{height: scale.headline * 0.7}} />
      <div style={{display: 'flex', flexDirection: 'column', rowGap: scale.module * 0.55}}>
        {props.modules.map((module, i) => (
          <div
            key={module}
            style={{
              display: 'flex',
              alignItems: 'center',
              columnGap: scale.module * 0.5,
              fontSize: scale.module,
              fontWeight: 500,
              color: brandPalette.foreground,
              opacity: interpolate(frame, [1 * fps + i * 9, 1 * fps + i * 9 + 8], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
              translate: `0 ${interpolate(frame, [1 * fps + i * 9, 1 * fps + i * 9 + 10], [16, 0], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: Easing.bezier(0.16, 1, 0.3, 1),
              })}px`,
            }}
          >
            <svg
              width={scale.module * 0.75}
              height={scale.module * 0.75}
              viewBox="0 0 24 24"
              style={{
                flexShrink: 0,
                scale: spring({frame: frame - 1 * fps - i * 9 - 4, fps, config: {damping: 14, mass: 0.6}}),
              }}
            >
              <rect width="24" height="24" fill={brandPalette.primary} />
              <path
                d="M6 12.5l4 4L18 8.5"
                stroke={brandPalette.primaryForeground}
                strokeWidth="2.6"
                fill="none"
              />
            </svg>
            <span>{module}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

const ScenePayoff: React.FC<{
  props: MarketingOsProps
  scale: Scale
}> = ({props, scale}) => {
  const frame = useCurrentFrame()
  const {fps} = useVideoConfig()
  return (
    <div>
      <Headline
        before={props.payoffBefore}
        accent={props.payoffHighlight}
        after={props.payoffAfter}
        accentStyle="color"
        startFrame={0}
        size={scale.headline * 0.82}
      />
      <div style={{height: scale.headline * 0.8}} />
      <div style={{display: 'flex', flexWrap: 'wrap', gap: scale.chip * 0.6}}>
        {props.outputs.map((output, i) => (
          <span
            key={output}
            style={{
              fontSize: scale.chip,
              fontWeight: 600,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: brandPalette.foreground,
              border: `3px solid ${brandPalette.border}`,
              padding: `${scale.chip * 0.45}px ${scale.chip * 0.8}px`,
              opacity: spring({frame: frame - 1.4 * fps - i * 4, fps, config: {damping: 200}}),
              scale: `${spring({frame: frame - 1.4 * fps - i * 4, fps, config: {damping: 15, mass: 0.7}})}`,
            }}
          >
            {output}
          </span>
        ))}
      </div>
    </div>
  )
}

/** Fades its children in at the start and out at the end of the local sequence. */
const SceneFade: React.FC<{
  durationInFrames: number
  fadeIn: number
  fadeOut: number
  children: React.ReactNode
}> = ({durationInFrames, fadeIn, fadeOut, children}) => {
  const frame = useCurrentFrame()
  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        opacity:
          interpolate(frame, [0, fadeIn], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }) *
          interpolate(frame, [durationInFrames - fadeOut, durationInFrames - 1], [1, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
      }}
    >
      {children}
    </AbsoluteFill>
  )
}

export const MarketingOs: React.FC<MarketingOsProps> = (props) => {
  const frame = useCurrentFrame()
  const {fps, width, height, durationInFrames} = useVideoConfig()
  const portrait = height > width
  const scale: Scale = portrait
    ? {pad: 88, kicker: 34, headline: 92, module: 42, chip: 30}
    : {pad: 120, kicker: 34, headline: 96, module: 40, chip: 28}

  return (
    <AbsoluteFill
      style={{
        backgroundColor: brandPalette.background,
        fontFamily,
        padding: scale.pad,
      }}
    >
      {/* Kicker and baseline bar persist across scenes; fade at both ends for a clean loop */}
      <div
        style={{
          position: 'absolute',
          top: scale.pad,
          left: scale.pad,
          fontSize: scale.kicker,
          fontWeight: 600,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
          color: brandPalette.mutedForeground,
          opacity:
            interpolate(frame, [0, 0.4 * fps], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }) *
            interpolate(frame, [durationInFrames - 0.5 * fps, durationInFrames - 2], [1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
        }}
      >
        {props.kicker}
      </div>
      <div
        style={{
          position: 'absolute',
          left: scale.pad,
          bottom: scale.pad,
          width: 120,
          height: 8,
          backgroundColor: brandPalette.primary,
          transformOrigin: 'left',
          scale: `${
            spring({frame: frame - 0.3 * fps, fps, config: {damping: 200}}) *
            interpolate(frame, [durationInFrames - 0.5 * fps, durationInFrames - 2], [1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
          } 1`,
        }}
      />
      <Sequence name="Hook" durationInFrames={HOOK_DUR}>
        <SceneFade durationInFrames={HOOK_DUR} fadeIn={8} fadeOut={10}>
          <div style={{padding: scale.pad}}>
            <SceneHook props={props} scale={scale} />
          </div>
        </SceneFade>
      </Sequence>
      <Sequence name="System" from={HOOK_DUR} durationInFrames={SYSTEM_DUR}>
        <SceneFade durationInFrames={SYSTEM_DUR} fadeIn={8} fadeOut={10}>
          <div style={{padding: scale.pad}}>
            <SceneSystem props={props} scale={scale} />
          </div>
        </SceneFade>
      </Sequence>
      <Sequence name="Payoff" from={HOOK_DUR + SYSTEM_DUR} durationInFrames={PAYOFF_DUR}>
        <SceneFade durationInFrames={PAYOFF_DUR} fadeIn={8} fadeOut={14}>
          <div style={{padding: scale.pad}}>
            <ScenePayoff props={props} scale={scale} />
          </div>
        </SceneFade>
      </Sequence>
    </AbsoluteFill>
  )
}
