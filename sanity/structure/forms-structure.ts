import type { StructureBuilder } from 'sanity/structure'
import {ClipboardIcon} from '@sanity/icons/Clipboard'

export default function Forms(S: StructureBuilder) {
  return S.listItem()
    .title('Forms')
    .icon(ClipboardIcon)
    .child(
      S.list()
        .title('Forms')
        .items([
          S.listItem().singleton('formSettings'),
          S.listItem().singleton('formSettings--es'),
          S.divider(),
          S.listItem()
            .title('All Forms')
            .icon(ClipboardIcon)
            .child(S.documentTypeList('form').title('Forms')),
        ])
    )
}
