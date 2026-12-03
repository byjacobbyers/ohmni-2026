import type { StructureBuilder } from 'sanity/structure'
import {EarthAmericasIcon} from '@sanity/icons/EarthAmericas'

export default function SiteSettings(S: StructureBuilder) {
  return S.listItem().singleton('site').title('Site Settings').icon(EarthAmericasIcon)
}
