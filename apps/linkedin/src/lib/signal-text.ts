/**
 * Signal statement editing without a Portable Text editor: the statement is
 * edited as plain text where `==like this==` marks the brand-blue highlight.
 * These two functions convert between that marker syntax and the `simpleText`
 * portable text stored in `linkedinPost.signalCard.heading`.
 *
 * Only `normal`-style blocks and the `highlight` mark survive a round trip on
 * purpose: a statement authored with richer styles in Studio still renders,
 * but editing it here normalizes it to plain highlighted text.
 */

type PtSpan = {
  _type: 'span'
  _key: string
  text: string
  marks: string[]
}

export type PtBlock = {
  _type: 'block'
  _key: string
  style: string
  markDefs: unknown[]
  children: PtSpan[]
}

let keyCounter = 0
function nextKey(prefix: string): string {
  keyCounter = (keyCounter + 1) % Number.MAX_SAFE_INTEGER
  return `${prefix}-${Date.now().toString(36)}-${keyCounter.toString(36)}`
}

/** `"A ==big== idea"` → simpleText blocks (one block per line). */
export function markerTextToPortableText(text: string): PtBlock[] {
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  const blocks: PtBlock[] = []
  for (const line of lines) {
    const children: PtSpan[] = []
    // Split on ==…== segments; odd indexes are highlighted.
    const segments = line.split(/==([^=]*)==/g)
    segments.forEach((segment, i) => {
      if (!segment) return
      children.push({
        _type: 'span',
        _key: nextKey('s'),
        text: segment,
        marks: i % 2 === 1 ? ['highlight'] : [],
      })
    })
    if (children.length === 0) {
      children.push({ _type: 'span', _key: nextKey('s'), text: '', marks: [] })
    }
    blocks.push({
      _type: 'block',
      _key: nextKey('b'),
      style: 'normal',
      markDefs: [],
      children,
    })
  }
  // Trim trailing fully-empty blocks so a trailing newline doesn't grow the card.
  while (blocks.length > 1 && blocks[blocks.length - 1].children.every((c) => !c.text)) {
    blocks.pop()
  }
  return blocks
}

/** simpleText blocks → `"A ==big== idea"` (one line per block). */
export function portableTextToMarkerText(value: unknown): string {
  if (!Array.isArray(value)) return ''
  const lines: string[] = []
  for (const block of value as Array<Partial<PtBlock>>) {
    if (!block || block._type !== 'block' || !Array.isArray(block.children)) continue
    let line = ''
    for (const child of block.children) {
      const text = typeof child?.text === 'string' ? child.text : ''
      if (!text) continue
      const highlighted = Array.isArray(child.marks) && child.marks.includes('highlight')
      line += highlighted ? `==${text}==` : text
    }
    lines.push(line)
  }
  return lines.join('\n')
}

/** True when the portable text has any non-empty text. */
export function hasText(value: unknown): boolean {
  if (!Array.isArray(value)) return false
  return (value as Array<Partial<PtBlock>>).some(
    (block) =>
      block?._type === 'block' &&
      Array.isArray(block.children) &&
      block.children.some((c) => typeof c?.text === 'string' && c.text.trim().length > 0)
  )
}
