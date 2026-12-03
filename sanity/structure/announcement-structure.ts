import type { StructureBuilder } from 'sanity/structure'
import {BoltIcon} from '@sanity/icons/Bolt'

export default function Announcement(S: StructureBuilder) {
  return S.listItem()
    .title('Announcement')
    .icon(BoltIcon)
    .child(
      S.list()
        .title('Announcement')
        .items([
          S.listItem().singleton('announcement').title('English').icon(BoltIcon),
          S.listItem().singleton('announcement--es').title('Español').icon(BoltIcon),
        ])
    )
}
