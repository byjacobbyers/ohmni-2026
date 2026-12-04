import { defineField, defineType } from 'sanity'
import { adminOnly } from '../lib/roles'
import {DocumentIcon} from '@sanity/icons/Document'
import HomeSeoNoticeField from '../inputs/home-seo-notice'
import { isUniqueWithinLanguage, languageField } from '../lib/language'

export default defineType({
  name: 'page',
  title: 'Page',
  type: 'document',
  icon: DocumentIcon,
  groups: [
    { title: 'Page content', name: 'page', default: true },
    { title: 'SEO & Settings', name: 'seo' },
    { title: 'JSON-LD', name: 'jsonLd', hidden: adminOnly },
  ],
  fields: [
    defineField({
      title: 'Title',
      name: 'title',
      type: 'string',
      group: 'page',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      title: 'Slug',
      name: 'slug',
      type: 'slug',
      group: 'page',
      options: { source: 'title', maxLength: 96, isUnique: isUniqueWithinLanguage },
      validation: (Rule) => Rule.required(),
    }),
    { ...languageField, group: 'page' },
    defineField({
      title: 'Background Color',
      name: 'backgroundColor',
      type: 'string',
      group: 'page',
      options: {
        list: [
          { title: 'Primary', value: 'primary' },
          { title: 'Secondary', value: 'secondary' },
        ],
      },
      initialValue: 'primary',
    }),
    defineField({
      name: 'sections',
      type: 'sections',
      group: 'page',
      title: 'Page sections',
      description: 'Add, edit, and reorder sections',
    }),
    defineField({
      name: 'homeSeoNotice',
      title: 'SEO',
      type: 'string',
      group: 'seo',
      readOnly: true,
      hidden: ({ document }) =>
        (document?.slug as { current?: string } | undefined)?.current !== 'home',
      components: { field: HomeSeoNoticeField },
    }),
    defineField({
      title: 'SEO / Share Settings',
      name: 'seo',
      type: 'seo',
      group: 'seo',
      options: { collapsible: true, collapsed: false },
      hidden: ({ document }) =>
        (document?.slug as { current?: string } | undefined)?.current === 'home',
    }),
    defineField({
      name: 'jsonLd',
      title: 'JSON-LD',
      type: 'pageJsonLd',
      group: 'jsonLd',
      hidden: adminOnly,
      description:
        'Optional structured-data overrides. FAQ schema is still generated automatically from FAQ blocks.',
      options: { collapsible: true, collapsed: false },
    }),
  ],
  preview: {
    select: { title: 'title', slug: 'slug.current', language: 'language' },
    prepare({ title, slug, language }) {
      const prefix = language && language !== 'en' ? `/${language}` : ''
      return {
        title,
        subtitle:
          slug === 'home'
            ? `Home Page${prefix ? ` (${prefix})` : ''}`
            : slug === 'posts'
              ? 'Posts index (/posts)'
              : slug === 'events'
                ? 'Events index (/events)'
                : `${prefix}/${slug}`,
      }
    },
  },
})
