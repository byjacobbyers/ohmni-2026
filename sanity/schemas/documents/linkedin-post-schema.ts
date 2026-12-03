import { defineType, defineField } from 'sanity'
import {ThLargeIcon} from '@sanity/icons/ThLarge'
import SignalCardInput from '../inputs/signal-card-input'

/**
 * A LinkedIn post, drafted in Sanity and posted manually (v1). Mirrors the
 * Notion "Post Database" workflow: status pipeline, format, pillar, then
 * post-publish tracking (metrics, quality rating, repost lineage).
 *
 * Off-site content: no route, no sections, no i18n. The generated Signal card
 * is rendered by `/api/og/linkedin` from `signalCard` + the `linkedinSettings`
 * singleton (author header).
 */

export const LINKEDIN_STATUSES = [
  { title: 'Idea', value: 'idea' },
  { title: 'In Progress', value: 'inProgress' },
  { title: 'Ready To Post', value: 'readyToPost' },
  { title: 'Published', value: 'published' },
] as const

export const LINKEDIN_FORMATS = [
  { title: 'Text', value: 'text' },
  { title: 'Signal (generated card)', value: 'signal' },
  { title: 'Image', value: 'image' },
  { title: 'Video', value: 'video' },
  { title: 'Carousel', value: 'carousel' },
  { title: 'Meme', value: 'meme' },
  { title: 'Live', value: 'live' },
] as const

/** LinkedIn truncates the feed preview around here ("…see more"). */
export const LINKEDIN_HOOK_CHARS = 210
/** LinkedIn hard limit for post body text. */
export const LINKEDIN_MAX_CHARS = 3000

const IMAGE_FORMATS = new Set(['image', 'carousel', 'meme'])

export default defineType({
  title: 'LinkedIn Post',
  name: 'linkedinPost',
  type: 'document',
  icon: ThLargeIcon,
  groups: [
    { name: 'content', title: 'Content', default: true },
    { name: 'tracking', title: 'Tracking' },
  ],
  fields: [
    defineField({
      title: 'Post',
      name: 'title',
      type: 'string',
      description: 'Internal name / hook. Not posted; used in lists and for finding the post again.',
      validation: (Rule) => Rule.required(),
      group: 'content',
    }),
    defineField({
      title: 'Status',
      name: 'status',
      type: 'string',
      initialValue: 'idea',
      options: { list: [...LINKEDIN_STATUSES], layout: 'radio', direction: 'horizontal' },
      validation: (Rule) => Rule.required(),
      group: 'content',
    }),
    defineField({
      title: 'Format',
      name: 'format',
      type: 'string',
      initialValue: 'text',
      options: { list: [...LINKEDIN_FORMATS] },
      validation: (Rule) => Rule.required(),
      group: 'content',
    }),
    defineField({
      title: 'Pillar',
      name: 'pillar',
      type: 'string',
      description:
        'What kind of post this is: Personal (life, broad relatability), Insight (business/technical expertise), Offer (direct pitch).',
      options: {
        list: [
          { title: 'Personal', value: 'personal' },
          { title: 'Insight', value: 'insight' },
          { title: 'Offer', value: 'offer' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      group: 'content',
    }),
    defineField({
      title: 'Body',
      name: 'body',
      type: 'text',
      rows: 14,
      description: `The post text, exactly as it will be pasted into LinkedIn (line breaks preserved). The feed shows roughly the first ${LINKEDIN_HOOK_CHARS} characters before “…see more”, so front-load the hook.`,
      validation: (Rule) =>
        Rule.max(LINKEDIN_MAX_CHARS).warning(
          `LinkedIn cuts posts at ${LINKEDIN_MAX_CHARS} characters`
        ),
      group: 'content',
    }),
    defineField({
      title: 'Signal Card',
      name: 'signalCard',
      type: 'object',
      description:
        'Generated 1080×1350 card: your avatar/name header plus this statement. Use the Highlight mark for the brand-blue phrase.',
      hidden: ({ document }) => document?.format !== 'signal',
      components: { input: SignalCardInput },
      options: { collapsible: true, collapsed: false },
      fields: [
        defineField({
          title: 'Statement',
          name: 'heading',
          type: 'simpleText',
          description:
            'The card’s statement. Highlight the key phrase to render it in brand blue.',
        }),
        defineField({
          title: 'Background',
          name: 'background',
          type: 'string',
          initialValue: 'black',
          options: {
            list: [
              { title: 'Black', value: 'black' },
              { title: 'Primary (brand blue)', value: 'primary' },
              { title: 'Secondary (neutral)', value: 'secondary' },
              { title: 'Site (light)', value: 'site' },
            ],
            layout: 'radio',
          },
        }),
      ],
      group: 'content',
    }),
    defineField({
      title: 'Images',
      name: 'images',
      type: 'array',
      of: [{ type: 'defaultImage' }],
      description: 'Uploaded image(s). One for an image/meme post, several for a carousel.',
      hidden: ({ document }) => !IMAGE_FORMATS.has(String(document?.format)),
      group: 'content',
    }),
    defineField({
      title: 'Video',
      name: 'video',
      type: 'file',
      options: { accept: 'video/*' },
      description: 'The video file to download and attach when posting.',
      hidden: ({ document }) => document?.format !== 'video',
      group: 'content',
    }),
    defineField({
      title: 'Parent Idea',
      name: 'parentIdea',
      type: 'reference',
      to: [{ type: 'linkedinPost' }],
      weak: true,
      description: 'The original post this one reworks or reposts. Child ideas are found via this link.',
      group: 'content',
    }),

    defineField({
      title: 'Post URL',
      name: 'postUrl',
      type: 'url',
      description: 'Link to the live LinkedIn post, pasted back after posting.',
      group: 'tracking',
    }),
    defineField({
      title: 'Published Date',
      name: 'publishedDate',
      type: 'date',
      group: 'tracking',
    }),
    defineField({
      title: 'Repost Date',
      name: 'repostDate',
      type: 'date',
      group: 'tracking',
    }),
    defineField({
      title: 'Impressions',
      name: 'impressions',
      type: 'number',
      group: 'tracking',
    }),
    defineField({
      title: 'Boosted (paid reach)',
      name: 'boosted',
      type: 'boolean',
      description:
        'Impressions include paid distribution. Boosted posts are shown separately and left out of the organic baselines in the dashboard.',
      initialValue: false,
      group: 'tracking',
    }),
    defineField({
      title: 'Likes',
      name: 'likes',
      type: 'number',
      group: 'tracking',
    }),
    defineField({
      title: 'Comments',
      name: 'comments',
      type: 'number',
      group: 'tracking',
    }),
    defineField({
      title: 'Engagement Score (1-5)',
      name: 'engagementScore',
      type: 'number',
      validation: (Rule) => Rule.min(1).max(5).integer(),
      group: 'tracking',
    }),
    defineField({
      title: 'Quality Score (1-5)',
      name: 'qualityScore',
      type: 'number',
      description:
        'Count of signal card checklist items met: flip, gap, lived anchor, standalone closer, arguable.',
      validation: (Rule) => Rule.min(0).max(5).integer(),
      group: 'tracking',
    }),
    defineField({
      title: 'Rating Notes',
      name: 'ratingNotes',
      type: 'text',
      rows: 3,
      group: 'tracking',
    }),
    defineField({
      title: 'Reviewed',
      name: 'reviewed',
      type: 'boolean',
      initialValue: false,
      group: 'tracking',
    }),
    defineField({
      title: 'Repost Candidate',
      name: 'repostCandidate',
      type: 'boolean',
      description: 'Performance 4+ and Quality 3+.',
      initialValue: false,
      group: 'tracking',
    }),
    defineField({
      title: 'Outlier',
      name: 'outlier',
      type: 'boolean',
      initialValue: false,
      group: 'tracking',
    }),
  ],
  orderings: [
    {
      title: 'Published date, newest first',
      name: 'publishedDateDesc',
      by: [{ field: 'publishedDate', direction: 'desc' }],
    },
    {
      title: 'Created, newest first',
      name: 'createdDesc',
      by: [{ field: '_createdAt', direction: 'desc' }],
    },
  ],
  preview: {
    select: {
      title: 'title',
      status: 'status',
      format: 'format',
      media: 'images.0',
    },
    prepare({ title, status, format, media }) {
      const statusTitle = LINKEDIN_STATUSES.find((s) => s.value === status)?.title || status
      const formatTitle = LINKEDIN_FORMATS.find((f) => f.value === format)?.title || format
      return {
        title: title || 'Untitled post',
        subtitle: [statusTitle, formatTitle].filter(Boolean).join(' · '),
        media,
      }
    },
  },
})
