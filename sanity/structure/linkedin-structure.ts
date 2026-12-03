import type { ComponentType } from 'react'
import type { StructureBuilder } from 'sanity/structure'
import {ThLargeIcon} from '@sanity/icons/ThLarge'
import {UserIcon} from '@sanity/icons/User'
import {BulbOutlineIcon} from '@sanity/icons/BulbOutline'
import {ClockIcon} from '@sanity/icons/Clock'
import {RocketIcon} from '@sanity/icons/Rocket'
import {CheckmarkCircleIcon} from '@sanity/icons/CheckmarkCircle'
import {StarIcon} from '@sanity/icons/Star'
import { LINKEDIN_STATUSES } from '../schemas/documents/linkedin-post-schema'

const API_VERSION = '2025-02-19'

const STATUS_ICONS: Record<string, ComponentType> = {
  idea: BulbOutlineIcon,
  inProgress: ClockIcon,
  readyToPost: RocketIcon,
  published: CheckmarkCircleIcon,
}

// The ids below are part of the dashboard app's deep-link URLs
// (apps/linkedin studioEditUrl): /studio/structure/linkedin;<status>;<docId>.
export default function LinkedIn(S: StructureBuilder) {
  return S.listItem()
    .id('linkedin')
    .title('LinkedIn')
    .icon(ThLargeIcon)
    .child(
      S.list()
        .id('linkedin')
        .title('LinkedIn')
        .items([
          S.listItem().singleton('linkedinSettings').title('LinkedIn Settings').icon(UserIcon),
          S.divider(),
          ...LINKEDIN_STATUSES.map((status) =>
            S.listItem()
              .id(status.value)
              .title(status.title)
              .icon(STATUS_ICONS[status.value] ?? ThLargeIcon)
              .child(
                S.documentList()
                  .apiVersion(API_VERSION)
                  .title(status.title)
                  .schemaType('linkedinPost')
                  .filter('_type == "linkedinPost" && status == $status')
                  .params({ status: status.value })
                  .defaultOrdering([{ field: '_createdAt', direction: 'desc' }])
              )
          ),
          S.divider(),
          S.listItem()
            .id('repostCandidates')
            .title('Repost Candidates')
            .icon(StarIcon)
            .child(
              S.documentList()
                .apiVersion(API_VERSION)
                .title('Repost Candidates')
                .schemaType('linkedinPost')
                .filter('_type == "linkedinPost" && repostCandidate == true')
                .defaultOrdering([{ field: 'engagementScore', direction: 'desc' }])
            ),
          S.listItem()
            .id('allPosts')
            .title('All Posts')
            .icon(ThLargeIcon)
            .child(
              S.documentTypeList('linkedinPost')
                .title('All Posts')
                .defaultOrdering([{ field: 'publishedDate', direction: 'desc' }])
            ),
        ])
    )
}
