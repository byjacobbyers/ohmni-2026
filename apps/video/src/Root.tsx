import React from 'react'
import {Composition} from 'remotion'
import {
  MARKETING_OS_DURATION,
  MarketingOs,
  marketingOsDefaults,
  marketingOsSchema,
} from './compositions/marketing-os'
import {
  Statement,
  statementDefaults,
  statementSchema,
} from './compositions/statement'

const FPS = 30

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* 4:5 portrait — LinkedIn feed loop */}
      <Composition
        id="marketing-os"
        component={MarketingOs}
        schema={marketingOsSchema}
        defaultProps={marketingOsDefaults}
        durationInFrames={MARKETING_OS_DURATION}
        fps={FPS}
        width={1080}
        height={1350}
      />
      <Composition
        id="marketing-os-wide"
        component={MarketingOs}
        schema={marketingOsSchema}
        defaultProps={marketingOsDefaults}
        durationInFrames={MARKETING_OS_DURATION}
        fps={FPS}
        width={1920}
        height={1080}
      />
      {/* 16:9 — site embeds, YouTube */}
      <Composition
        id="statement"
        component={Statement}
        schema={statementSchema}
        defaultProps={statementDefaults}
        durationInFrames={5 * FPS}
        fps={FPS}
        width={1920}
        height={1080}
      />
      {/* 4:5 portrait — LinkedIn feed, same frame as the Signal card */}
      <Composition
        id="statement-portrait"
        component={Statement}
        schema={statementSchema}
        defaultProps={statementDefaults}
        durationInFrames={5 * FPS}
        fps={FPS}
        width={1080}
        height={1350}
      />
    </>
  )
}
