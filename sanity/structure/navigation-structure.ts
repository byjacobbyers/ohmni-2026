import type { StructureBuilder } from 'sanity/structure'
import {LinkIcon} from '@sanity/icons/Link'

export default function Navigation(S: StructureBuilder) {
  return S.listItem()
    .title('Navigation')
    .icon(LinkIcon)
    .child(
      S.list()
        .title('Navigation')
        .items([
          S.listItem().singleton('header'),
          S.listItem().singleton('footer'),
          S.divider(),
          S.listItem().singleton('header--es'),
          S.listItem().singleton('footer--es'),
        ])
    )
}
