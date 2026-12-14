import type { SanityImageSource } from '@/types/components/sanity-image-type'

export type PanelType = {
  _key?: string
  /** Optional 16:9 image above the eyebrow. */
  image?: SanityImageSource
  eyebrow?: string
  title?: string
  tags?: string[]
  body?: unknown[]
  highlight?: boolean
}

export type PanelsBlockProps = {
  active?: boolean
  componentIndex?: number
  anchor?: string
  backgroundColor?: string
  kicker?: string
  heading?: string
  intro?: string
  columnsPerRow?: number
  panels?: PanelType[]
  note?: unknown[]
}
