import { defineType, defineField } from 'sanity'
import {UserIcon} from '@sanity/icons/User'

/**
 * Singleton (`linkedinSettings`) — the author header rendered on generated
 * Signal cards: avatar, display name, company line. One place to update, no
 * code change. Created/edited only through the LinkedIn structure entry.
 */
export default defineType({
  title: 'LinkedIn Settings',
  name: 'linkedinSettings',
  type: 'document',
  icon: UserIcon,
  fields: [
    defineField({
      title: 'Display Name',
      name: 'displayName',
      type: 'string',
      description: 'Name shown on generated Signal cards (e.g. “Jacob Byers”).',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      title: 'Company Line',
      name: 'companyLine',
      type: 'string',
      description: 'Muted line under the name (e.g. “Ohmni Web Technologies”).',
    }),
    defineField({
      title: 'Avatar',
      name: 'avatar',
      type: 'defaultImage',
      description: 'Rendered as a circle on Signal cards. Square crops work best.',
    }),
  ],
  preview: {
    select: { title: 'displayName', media: 'avatar' },
    prepare({ title, media }) {
      return { title: title || 'LinkedIn Settings', subtitle: 'Signal card author', media }
    },
  },
})
