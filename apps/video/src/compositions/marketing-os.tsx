import {loadFont} from '@remotion/google-fonts/Inter'
import {StrikeThrough} from '@remotion/rough-notation'
import React from 'react'
import {
  AbsoluteFill,
  CanvasImage,
  Easing,
  Sequence,
  interpolate,
  spring,
  staticFile,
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
  osLabel: z.string().describe('Label on the central OS bar'),
  moduleLabels: z.object({
    designSystem: z.string(),
    sections: z.string(),
    database: z.string(),
    localization: z.string(),
  }),
  outputLabels: z.object({
    page: z.string(),
    post: z.string(),
    email: z.string(),
  }),
  payoffBefore: z.string(),
  payoffHighlight: z.string(),
  payoffAfter: z.string(),
  outputs: z.array(z.string()).describe('Output chips in the payoff scene'),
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
  osLabel: 'Marketing OS',
  moduleLabels: {
    designSystem: 'design system',
    sections: 'section library',
    database: 'content database',
    localization: 'localization',
  },
  outputLabels: {
    page: 'pages',
    post: 'posts',
    email: 'emails',
  },
  payoffBefore: 'AI doesn’t start from scratch. It builds on',
  payoffHighlight: 'your system.',
  payoffAfter: '',
  outputs: ['pages', 'posts', 'emails', 'decks', 'videos'],
}

/** Scene timing (at 30 fps): hook 0–3.5s, system 3.5–11.8s, payoff 11.8–16.1s */
const HOOK_DUR = 105
const SYSTEM_DUR = 250
const PAYOFF_DUR = 130
export const MARKETING_OS_DURATION = HOOK_DUR + SYSTEM_DUR + PAYOFF_DUR

const ink = brandPalette.foreground
const blue = brandPalette.primary
const line = brandPalette.border
const mutedText = brandPalette.mutedForeground
const mutedFill = brandPalette.muted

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
        color: ink,
      }}
    >
      {parts.map((word, i) => (
        <span
          key={i}
          style={{
            color: word.accent && accentStyle === 'color' ? blue : ink,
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

const SceneHook: React.FC<{props: MarketingOsProps; headlineSize: number}> = ({
  props,
  headlineSize,
}) => {
  const frame = useCurrentFrame()
  const {fps} = useVideoConfig()
  return (
    <Headline
      before={props.hookBefore}
      accent=""
      after=""
      accentStyle="none"
      startFrame={0.25 * fps}
      size={headlineSize}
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
          color={blue}
          strokeWidth={Math.max(4, headlineSize * 0.07)}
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

/* ------------------------------------------------------------------ */
/* Pipeline diagram                                                    */
/* ------------------------------------------------------------------ */

/** Pop-in wrapper for a diagram element. */
const Pop: React.FC<{at: number; children: React.ReactNode; style?: React.CSSProperties}> = ({
  at,
  children,
  style,
}) => {
  const frame = useCurrentFrame()
  const {fps} = useVideoConfig()
  return (
    <div
      style={{
        ...style,
        opacity: spring({frame: frame - at, fps, config: {damping: 200}}),
        translate: `0 ${(1 - spring({frame: frame - at, fps, config: {damping: 18, mass: 0.8}})) * 26}px`,
      }}
    >
      {children}
    </div>
  )
}

/** Vertical connector that grows downward, then runs looping pulse dots. */
const Connector: React.FC<{
  x: number
  top: number
  height: number
  growAt: number
  pulseAt: number
  pulsePhase: number
}> = ({x, top, height, growAt, pulseAt, pulsePhase}) => {
  const frame = useCurrentFrame()
  const cycle = 50
  const p = ((frame - pulseAt + pulsePhase) % cycle) / cycle
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: x - 1.5,
          top,
          width: 3,
          height,
          backgroundColor: line,
          transformOrigin: 'top',
          scale: `1 ${interpolate(frame, [growAt, growAt + 14], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          })}`,
        }}
      />
      {frame >= pulseAt ? (
        <div
          style={{
            position: 'absolute',
            left: x - 5,
            top: top - 5,
            width: 10,
            height: 10,
            backgroundColor: blue,
            translate: `0 ${p * height}px`,
            opacity: p < 0.12 ? p / 0.12 : p > 0.82 ? (1 - p) / 0.18 : 1,
          }}
        />
      ) : null}
    </>
  )
}

const CardShell: React.FC<{w: number; h: number; children: React.ReactNode}> = ({
  w,
  h,
  children,
}) => (
  <div
    style={{
      width: w,
      height: h,
      border: `3px solid ${line}`,
      backgroundColor: brandPalette.background,
      padding: w * 0.08,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      gap: h * 0.09,
      boxSizing: 'border-box',
    }}
  >
    {children}
  </div>
)

/** Design system: real token swatches + type specimen. */
const DesignSystemCard: React.FC<{w: number; h: number}> = ({w, h}) => (
  <CardShell w={w} h={h}>
    <div style={{display: 'flex', gap: w * 0.045}}>
      {[blue, ink, mutedFill, line].map((c) => (
        <div
          key={c}
          style={{width: w * 0.165, height: w * 0.165, backgroundColor: c, flexShrink: 0}}
        />
      ))}
    </div>
    <div style={{display: 'flex', alignItems: 'baseline', gap: w * 0.06}}>
      <span style={{fontSize: h * 0.3, fontWeight: 700, color: ink, lineHeight: 1}}>Aa</span>
      <span style={{fontSize: h * 0.13, fontWeight: 500, color: mutedText}}>Inter · r0</span>
    </div>
  </CardShell>
)

/** Section library: real thumbnails from /design (public/section-previews). */
const SectionsCard: React.FC<{w: number; h: number}> = ({w, h}) => {
  const imgW = w - w * 0.16
  const imgH = imgW * (480 / 1280)
  return (
    <CardShell w={w} h={h}>
      <CanvasImage
        src={staticFile('section-previews/heroBlock.png')}
        style={{width: imgW, height: imgH, border: `2px solid ${line}`}}
      />
      <CanvasImage
        src={staticFile('section-previews/statsBlock.png')}
        style={{width: imgW, height: imgH, border: `2px solid ${line}`}}
      />
    </CardShell>
  )
}

/** Content database: document rows, like the Studio list. */
const DatabaseCard: React.FC<{w: number; h: number}> = ({w, h}) => (
  <CardShell w={w} h={h}>
    {[0.78, 0.6, 0.7].map((len, i) => (
      <div key={i} style={{display: 'flex', alignItems: 'center', gap: w * 0.05}}>
        <div style={{width: w * 0.07, height: w * 0.07, backgroundColor: blue, flexShrink: 0}} />
        <div style={{flex: 1, display: 'flex', flexDirection: 'column', gap: h * 0.045}}>
          <div style={{width: `${len * 100}%`, height: h * 0.07, backgroundColor: ink}} />
          <div style={{width: `${len * 62}%`, height: h * 0.05, backgroundColor: mutedFill}} />
        </div>
      </div>
    ))}
  </CardShell>
)

/** Localization: EN ⇄ ES. */
const LocalizationCard: React.FC<{w: number; h: number}> = ({w, h}) => (
  <CardShell w={w} h={h}>
    <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: w * 0.07}}>
      <span
        style={{
          fontSize: h * 0.2,
          fontWeight: 700,
          color: brandPalette.primaryForeground,
          backgroundColor: ink,
          padding: `${h * 0.08}px ${w * 0.08}px`,
        }}
      >
        EN
      </span>
      <svg width={w * 0.14} height={h * 0.18} viewBox="0 0 28 18">
        <path d="M2 5h20M18 1l4 4-4 4" stroke={mutedText} strokeWidth="2.4" fill="none" />
        <path d="M26 13H6M10 9l-4 4 4 4" stroke={mutedText} strokeWidth="2.4" fill="none" />
      </svg>
      <span
        style={{
          fontSize: h * 0.2,
          fontWeight: 700,
          color: brandPalette.primaryForeground,
          backgroundColor: blue,
          padding: `${h * 0.08}px ${w * 0.08}px`,
        }}
      >
        ES
      </span>
    </div>
    <div style={{textAlign: 'center', fontSize: h * 0.13, fontWeight: 500, color: mutedText}}>
      same slug · /es
    </div>
  </CardShell>
)

/** A block inside an output mock that appears at its own time. */
const Block: React.FC<{at: number; style: React.CSSProperties}> = ({at, style}) => {
  const frame = useCurrentFrame()
  const {fps} = useVideoConfig()
  return (
    <div
      style={{
        ...style,
        opacity: spring({frame: frame - at, fps, config: {damping: 200}}),
        scale: `${interpolate(spring({frame: frame - at, fps, config: {damping: 16, mass: 0.7}}), [0, 1], [0.6, 1])}`,
        transformOrigin: 'left top',
      }}
    />
  )
}

/** Page mock: browser chrome, dark hero, text, CTA — assembles from sections. */
const PageMock: React.FC<{w: number; h: number; at: number}> = ({w, h, at}) => (
  <div
    style={{
      width: w,
      height: h,
      border: `3px solid ${line}`,
      backgroundColor: brandPalette.background,
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
    }}
  >
    <div
      style={{
        display: 'flex',
        gap: w * 0.025,
        padding: w * 0.04,
        borderBottom: `2px solid ${line}`,
      }}
    >
      {[0, 1, 2].map((i) => (
        <div key={i} style={{width: w * 0.04, height: w * 0.04, backgroundColor: mutedFill}} />
      ))}
    </div>
    <div style={{padding: w * 0.06, display: 'flex', flexDirection: 'column', gap: h * 0.045, flex: 1}}>
      <Block at={at} style={{width: '100%', height: h * 0.3, backgroundColor: ink}} />
      <Block at={at + 6} style={{width: '82%', height: h * 0.055, backgroundColor: mutedFill}} />
      <Block at={at + 10} style={{width: '64%', height: h * 0.055, backgroundColor: mutedFill}} />
      <Block at={at + 14} style={{width: '46%', height: h * 0.11, backgroundColor: blue}} />
    </div>
  </div>
)

/** Post mock: author header + statement lines with a blue highlight (a mini Signal). */
const PostMock: React.FC<{w: number; h: number; at: number}> = ({w, h, at}) => (
  <div
    style={{
      width: w,
      height: h,
      border: `3px solid ${line}`,
      backgroundColor: brandPalette.background,
      boxSizing: 'border-box',
      padding: w * 0.06,
      display: 'flex',
      flexDirection: 'column',
      gap: h * 0.05,
    }}
  >
    <div style={{display: 'flex', alignItems: 'center', gap: w * 0.04}}>
      <Block at={at} style={{width: w * 0.14, height: w * 0.14, backgroundColor: ink, borderRadius: '50%'}} />
      <div style={{display: 'flex', flexDirection: 'column', gap: h * 0.03, flex: 1}}>
        <Block at={at + 3} style={{width: '55%', height: h * 0.05, backgroundColor: ink}} />
        <Block at={at + 5} style={{width: '38%', height: h * 0.04, backgroundColor: mutedFill}} />
      </div>
    </div>
    <div style={{display: 'flex', flexDirection: 'column', gap: h * 0.04}}>
      <Block at={at + 9} style={{width: '92%', height: h * 0.065, backgroundColor: ink}} />
      <div style={{display: 'flex', gap: w * 0.03}}>
        <Block at={at + 12} style={{width: '34%', height: h * 0.065, backgroundColor: ink}} />
        <Block at={at + 14} style={{width: '40%', height: h * 0.065, backgroundColor: blue}} />
      </div>
      <Block at={at + 17} style={{width: '70%', height: h * 0.065, backgroundColor: ink}} />
    </div>
  </div>
)

/** Email mock: subject, body lines, CTA button. */
const EmailMock: React.FC<{w: number; h: number; at: number}> = ({w, h, at}) => (
  <div
    style={{
      width: w,
      height: h,
      border: `3px solid ${line}`,
      backgroundColor: brandPalette.background,
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
    }}
  >
    <div style={{padding: w * 0.05, borderBottom: `2px solid ${line}`}}>
      <Block at={at} style={{width: '72%', height: h * 0.06, backgroundColor: ink}} />
    </div>
    <div style={{padding: w * 0.06, display: 'flex', flexDirection: 'column', gap: h * 0.05, flex: 1}}>
      <Block at={at + 5} style={{width: '90%', height: h * 0.05, backgroundColor: mutedFill}} />
      <Block at={at + 8} style={{width: '78%', height: h * 0.05, backgroundColor: mutedFill}} />
      <Block at={at + 11} style={{width: '84%', height: h * 0.05, backgroundColor: mutedFill}} />
      <Block at={at + 15} style={{width: '52%', height: h * 0.12, backgroundColor: blue}} />
    </div>
  </div>
)

const diagramLabel = (size: number): React.CSSProperties => ({
  fontSize: size,
  fontWeight: 600,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  color: mutedText,
  textAlign: 'center',
  marginTop: size * 0.55,
})

/**
 * The pipeline: module cards → Marketing OS bar → generated outputs.
 * Width-driven; total height ≈ 0.98 × width.
 */
const PipelineDiagram: React.FC<{
  props: MarketingOsProps
  w: number
}> = ({props, w}) => {
  const frame = useCurrentFrame()
  const {fps} = useVideoConfig()

  const gap = w * 0.028
  const cardW = (w - 3 * gap) / 4
  const cardH = cardW * 0.78
  const labelSize = w * 0.0215
  const labelZone = labelSize * 2.4
  const lineH = w * 0.062
  const barH = w * 0.085
  const outW = (w - 2 * gap) / 3
  const outH = outW * 0.92

  const cardsTop = 0
  const topLinesTop = cardsTop + cardH + labelZone
  const barTop = topLinesTop + lineH
  const botLinesTop = barTop + barH
  const outputsTop = botLinesTop + lineH

  const cardXs = [0, 1, 2, 3].map((i) => i * (cardW + gap) + cardW / 2)
  const outXs = [0, 1, 2].map((i) => i * (outW + gap) + outW / 2)

  const CARDS_AT = 18
  const TOP_LINES_AT = 52
  const BAR_AT = 66
  const BOT_LINES_AT = 82
  const OUTPUTS_AT = 98
  const PULSE_AT = 120

  const modules = [
    {label: props.moduleLabels.designSystem, card: <DesignSystemCard w={cardW} h={cardH} />},
    {label: props.moduleLabels.sections, card: <SectionsCard w={cardW} h={cardH} />},
    {label: props.moduleLabels.database, card: <DatabaseCard w={cardW} h={cardH} />},
    {label: props.moduleLabels.localization, card: <LocalizationCard w={cardW} h={cardH} />},
  ]
  const outputs = [
    {label: props.outputLabels.page, mock: <PageMock w={outW} h={outH} at={OUTPUTS_AT + 10} />},
    {label: props.outputLabels.post, mock: <PostMock w={outW} h={outH} at={OUTPUTS_AT + 16} />},
    {label: props.outputLabels.email, mock: <EmailMock w={outW} h={outH} at={OUTPUTS_AT + 22} />},
  ]

  return (
    <div style={{position: 'relative', width: w, height: outputsTop + outH + labelZone}}>
      {modules.map((module, i) => (
        <Pop
          key={module.label + i}
          at={CARDS_AT + i * 7}
          style={{position: 'absolute', left: i * (cardW + gap), top: cardsTop}}
        >
          {module.card}
          <div style={diagramLabel(labelSize)}>{module.label}</div>
        </Pop>
      ))}
      {cardXs.map((x, i) => (
        <Connector
          key={x}
          x={x}
          top={topLinesTop}
          height={lineH}
          growAt={TOP_LINES_AT + i * 3}
          pulseAt={PULSE_AT}
          pulsePhase={i * 13}
        />
      ))}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: barTop,
          width: w,
          height: barH,
          backgroundColor: blue,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: barH * 0.25,
          opacity: spring({frame: frame - BAR_AT, fps, config: {damping: 200}}),
          scale: `${interpolate(
            spring({frame: frame - BAR_AT, fps, config: {damping: 16, mass: 0.8}}),
            [0, 1],
            [0.92, 1],
          )} 1`,
        }}
      >
        <div
          style={{
            width: barH * 0.28,
            height: barH * 0.28,
            backgroundColor: brandPalette.primaryForeground,
          }}
        />
        <span
          style={{
            fontSize: barH * 0.38,
            fontWeight: 700,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: brandPalette.primaryForeground,
          }}
        >
          {props.osLabel}
        </span>
      </div>
      {outXs.map((x, i) => (
        <Connector
          key={x}
          x={x}
          top={botLinesTop}
          height={lineH}
          growAt={BOT_LINES_AT + i * 3}
          pulseAt={PULSE_AT + 25}
          pulsePhase={i * 17}
        />
      ))}
      {outputs.map((output, i) => (
        <Pop
          key={output.label + i}
          at={OUTPUTS_AT + i * 6}
          style={{position: 'absolute', left: i * (outW + gap), top: outputsTop}}
        >
          {output.mock}
          <div style={diagramLabel(labelSize)}>{output.label}</div>
        </Pop>
      ))}
    </div>
  )
}

const SceneSystem: React.FC<{
  props: MarketingOsProps
  headlineSize: number
  diagramWidth: number
  row: boolean
}> = ({props, headlineSize, diagramWidth, row}) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: row ? 'row' : 'column',
        alignItems: row ? 'center' : 'stretch',
        gap: row ? diagramWidth * 0.12 : headlineSize * 0.75,
      }}
    >
      <div style={{flex: row ? 1 : undefined}}>
        <Headline
          before={props.thesisBefore}
          accent={props.thesisHighlight}
          after={props.thesisAfter}
          accentStyle="color"
          startFrame={0}
          size={headlineSize}
        />
      </div>
      <PipelineDiagram props={props} w={diagramWidth} />
    </div>
  )
}

const ScenePayoff: React.FC<{
  props: MarketingOsProps
  headlineSize: number
  chipSize: number
}> = ({props, headlineSize, chipSize}) => {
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
        size={headlineSize}
      />
      <div style={{height: headlineSize * 0.9}} />
      <div style={{display: 'flex', flexWrap: 'wrap', gap: chipSize * 0.6}}>
        {props.outputs.map((output, i) => (
          <span
            key={output}
            style={{
              fontSize: chipSize,
              fontWeight: 600,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: ink,
              border: `3px solid ${line}`,
              padding: `${chipSize * 0.45}px ${chipSize * 0.8}px`,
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
  const pad = portrait ? 88 : 110

  return (
    <AbsoluteFill
      style={{
        backgroundColor: brandPalette.background,
        fontFamily,
      }}
    >
      {/* Kicker and baseline bar persist across scenes; fade at both ends for a clean loop */}
      <div
        style={{
          position: 'absolute',
          top: pad,
          left: pad,
          fontSize: 34,
          fontWeight: 600,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
          color: mutedText,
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
          left: pad,
          bottom: pad,
          width: 120,
          height: 8,
          backgroundColor: blue,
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
          <div style={{padding: pad}}>
            <SceneHook props={props} headlineSize={portrait ? 92 : 96} />
          </div>
        </SceneFade>
      </Sequence>
      <Sequence name="System" from={HOOK_DUR} durationInFrames={SYSTEM_DUR}>
        <SceneFade durationInFrames={SYSTEM_DUR} fadeIn={8} fadeOut={10}>
          <div style={{padding: portrait ? pad : pad * 0.8}}>
            <SceneSystem
              props={props}
              headlineSize={portrait ? 64 : 58}
              diagramWidth={portrait ? 1080 - 2 * pad : 880}
              row={!portrait}
            />
          </div>
        </SceneFade>
      </Sequence>
      <Sequence name="Payoff" from={HOOK_DUR + SYSTEM_DUR} durationInFrames={PAYOFF_DUR}>
        <SceneFade durationInFrames={PAYOFF_DUR} fadeIn={8} fadeOut={14}>
          <div style={{padding: pad}}>
            <ScenePayoff props={props} headlineSize={portrait ? 76 : 80} chipSize={30} />
          </div>
        </SceneFade>
      </Sequence>
    </AbsoluteFill>
  )
}
