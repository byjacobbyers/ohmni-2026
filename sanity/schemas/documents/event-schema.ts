import { defineField, defineType } from 'sanity'
import { adminOnly } from '../lib/roles'
import {CalendarIcon} from '@sanity/icons/Calendar'

export default defineType({
  name: 'event',
  title: 'Event',
  type: 'document',
  icon: CalendarIcon,
  groups: [
    { title: 'Event Details', name: 'event', default: true },
    { title: 'SEO & Settings', name: 'seo' },
    { title: 'JSON-LD', name: 'jsonLd', hidden: adminOnly },
  ],
  fields: [
    defineField({
      title: 'Event Image',
      name: 'image',
      type: 'defaultImage',
      group: 'event',
    }),
    defineField({
      title: 'Title',
      name: 'title',
      type: 'string',
      group: 'event',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      title: 'Slug',
      name: 'slug',
      type: 'slug',
      group: 'event',
      options: { source: 'title', maxLength: 96 },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      title: 'Category',
      name: 'category',
      type: 'reference',
      to: [{ type: 'eventCategory' }],
      group: 'event',
      description: 'Create categories under Events → Categories in the Studio sidebar.',
    }),
    defineField({
      title: 'Sold Out',
      name: 'soldOut',
      type: 'boolean',
      group: 'event',
      initialValue: false,
    }),
    defineField({ title: 'Location', name: 'location', type: 'string', group: 'event' }),
    defineField({
      title: 'Start Date',
      name: 'startDate',
      type: 'date',
      group: 'event',
      validation: (Rule) => Rule.required(),
    }),
    defineField({ title: 'End Date', name: 'endDate', type: 'date', group: 'event' }),
    defineField({
      title: 'Day & Time',
      name: 'timeString',
      type: 'string',
      group: 'event',
      initialValue: '6:30pm - 8:30pm',
    }),
    defineField({
      name: 'sections',
      type: 'sections',
      group: 'event',
      title: 'Page sections',
    }),
    defineField({
      title: 'SEO / Share Settings',
      name: 'seo',
      type: 'seo',
      group: 'seo',
      options: { collapsible: true, collapsed: false },
    }),
    defineField({
      name: 'jsonLd',
      title: 'Event JSON-LD',
      type: 'eventJsonLd',
      group: 'jsonLd',
      hidden: adminOnly,
      description:
        'Optional overrides for Event structured data. Type stays Event; FAQ blocks still auto-generate FAQPage.',
      options: { collapsible: true, collapsed: false },
    }),
  ],
  preview: {
    select: {
      title: 'title',
      startDate: 'startDate',
      categoryTitle: 'category->title',
    },
    prepare({ title, startDate, categoryTitle }) {
      const date = startDate
        ? new Date(startDate + 'T12:00:00').toLocaleDateString()
        : 'No date'
      return {
        title,
        subtitle: categoryTitle ? `${date} · ${categoryTitle}` : date,
      }
    },
  },
})
