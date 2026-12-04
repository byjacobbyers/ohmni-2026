'use client'

/**
 * One config, two hosts: the Studio embedded at `/studio` in the Next app
 * (`app/(studio)`), and the standalone Studio the Sanity CLI builds
 * (`sanity dev` / `sanity build` / `sanity deploy`). See `sanity/studio-site.ts`.
 */

import {visionTool} from '@sanity/vision'
import {defineConfig, defineSingleton} from 'sanity'
import {structureTool} from 'sanity/structure'
import {codeInput} from '@sanity/code-input'
import {defineDocuments, presentationTool} from 'sanity/presentation'
import {muxInput} from 'sanity-plugin-mux-input'
import {media} from 'sanity-plugin-media'

import {apiVersion, dataset, projectId} from './sanity/env'
import {schema} from './sanity/schemas'
import {structure} from './sanity/structure'
import { browseSectionGalleryAction } from './sanity/actions/browse-section-gallery-action'
import { TranslateAction } from './sanity/actions/translate-action'
import { I18N_TYPES } from './sanity/schemas/lib/language'
import { isAdmin } from './sanity/schemas/lib/roles'
import { resolveLocations } from './sanity/presentation/locations'
import { brand } from '@/lib/brand'
import { siteOrigin, studioBasePath } from './sanity/studio-site'

// Prefer explicit preview origin; otherwise local in next dev, production URL in prod.
// Do NOT fall back to NEXT_PUBLIC_SITE_URL while developing — Presentation would
// try to talk to production from a localhost Studio and hang on “Resolving locations…”.
const previewOrigin = siteOrigin

const SECTION_DOC_TYPES = new Set(['page', 'post', 'event'])
const TRANSLATABLE_TYPES = new Set<string>(I18N_TYPES)

// Every singleton document in the dataset. Registering them here gives each
// the Studio singleton treatment: no "create new" template, no entry in the
// default type lists, and the structure files reference them by id via
// S.listItem().singleton(<id>). The string shorthand expands to
// {id, documentId, schemaType} all equal to the string. The Spanish twins
// (`<id>--es`, see .claude/rules/internationalization.md) share the English
// schema type, so they need explicit definitions — and `language: 'es'` as
// the initial value, because languageField defaults to 'en' and is read-only.
const esSingleton = (base: string, schemaType: string, title: string) =>
  defineSingleton({
    documentId: `${base}--es`,
    schemaType,
    title,
    initialValue: {language: 'es'},
  })

const singletons = [
  'site',
  defineSingleton({documentId: 'header', schemaType: 'navigation', title: 'Header'}),
  defineSingleton({documentId: 'footer', schemaType: 'navigation', title: 'Footer'}),
  esSingleton('header', 'navigation', 'Header (Español)'),
  esSingleton('footer', 'navigation', 'Footer (Español)'),
  'formSettings',
  esSingleton('formSettings', 'formSettings', 'Form Settings (Español)'),
  'postCtaSettings',
  esSingleton('postCtaSettings', 'postCtaSettings', 'Post CTA Settings (Español)'),
  'announcement',
  esSingleton('announcement', 'announcement', 'Announcement (Español)'),
  // Not translated (off-site content, see .claude/rules/linkedin-posts.md).
  'linkedinSettings',
]

export default defineConfig({
  name: 'default',
  title: brand.name,
  basePath: studioBasePath,
  projectId,
  dataset,
  schema,
  plugins: [
    structureTool({structure}),
    codeInput(),
    media(),
    muxInput(),
    presentationTool({
      previewUrl: {
        origin: previewOrigin,
        preview: '/',
        draftMode: { enable: '/api/draft-mode/enable' },
      },
      resolve: {
        // Map preview URLs → documents so Presentation opens the right editor.
        mainDocuments: defineDocuments([
          { route: '/', filter: `_type == "page" && slug.current == "home" && coalesce(language, "en") == "en"` },
          { route: '/posts', filter: `_type == "page" && slug.current == "posts" && coalesce(language, "en") == "en"` },
          { route: '/posts/:slug', filter: `_type == "post" && slug.current == $slug && coalesce(language, "en") == "en"` },
          { route: '/events', filter: `_type == "page" && slug.current == "events"` },
          { route: '/events/:slug', filter: `_type == "event" && slug.current == $slug` },
          { route: '/present/:slug', filter: `_type == "presentation" && slug.current == $slug` },
          { route: '/present/:slug/:screen', filter: `_type == "presentation" && slug.current == $slug` },
          { route: '/es', filter: `_type == "page" && slug.current == "home" && language == "es"` },
          { route: '/es/posts', filter: `_type == "page" && slug.current == "posts" && language == "es"` },
          { route: '/es/posts/:slug', filter: `_type == "post" && slug.current == $slug && language == "es"` },
          { route: '/es/:slug', filter: `_type == "page" && slug.current == $slug && language == "es"` },
          { route: '/:slug', filter: `_type == "page" && slug.current == $slug && coalesce(language, "en") == "en"` },
        ]),
        locations: resolveLocations,
      },
    }),
    visionTool({defaultApiVersion: apiVersion}),
  ],
  // Simple view: Vision (raw GROQ) is an administrator tool.
  tools: (prev, {currentUser}) =>
    isAdmin(currentUser) ? prev : prev.filter((tool) => tool.name !== 'vision'),
  document: {
    singletons,
    actions: (prev, context) => {
      const extra = [
        ...(TRANSLATABLE_TYPES.has(context.schemaType) ? [TranslateAction] : []),
        ...(SECTION_DOC_TYPES.has(context.schemaType) ? [browseSectionGalleryAction] : []),
      ]
      return extra.length ? [...prev, ...extra] : prev
    },
    // Singleton templates are suppressed by the registry above; only the Mux
    // asset template still needs filtering out of the global "create" menu.
    newDocumentOptions: (prev, { creationContext }) => {
      if (creationContext.type === 'global') {
        return prev.filter((template) => template.templateId !== 'mux.videoAsset')
      }
      return prev
    },
  },
})
