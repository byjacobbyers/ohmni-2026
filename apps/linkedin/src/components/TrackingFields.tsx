import { type DocumentHandle } from '@sanity/sdk-react'
import { Card, Grid, Stack, Text } from '@sanity/ui'
import {
  BooleanField,
  DateField,
  NumberField,
  StringField,
  TextAreaField,
} from './fields'

/** Post-publish tracking, mirroring the Notion Post Database columns. */
export function TrackingFields({ handle }: { handle: DocumentHandle }) {
  return (
    <Card padding={3} radius={2} border>
      <Stack space={4}>
        <Text size={1} weight="semibold">
          Tracking
        </Text>
        <StringField
          handle={handle}
          path="postUrl"
          label="Post URL"
          placeholder="https://www.linkedin.com/posts/…"
        />
        <Grid columns={2} gap={3}>
          <DateField handle={handle} path="publishedDate" label="Published date" />
          <DateField handle={handle} path="repostDate" label="Repost date" />
        </Grid>
        <Grid columns={3} gap={3}>
          <NumberField handle={handle} path="impressions" label="Impressions" min={0} />
          <NumberField handle={handle} path="likes" label="Likes" min={0} />
          <NumberField handle={handle} path="comments" label="Comments" min={0} />
        </Grid>
        <BooleanField
          handle={handle}
          path="boosted"
          label="Boosted (paid reach)"
          description="Impressions include paid distribution — kept out of the organic baselines"
        />
        <Grid columns={2} gap={3}>
          <NumberField
            handle={handle}
            path="engagementScore"
            label="Engagement score (1-5)"
            min={1}
            max={5}
          />
          <NumberField
            handle={handle}
            path="qualityScore"
            label="Quality score (1-5)"
            min={0}
            max={5}
          />
        </Grid>
        <Text size={0} muted>
          Quality: signal checklist items met — flip, gap, lived anchor, standalone closer,
          arguable.
        </Text>
        <TextAreaField handle={handle} path="ratingNotes" label="Rating notes" rows={3} />
        <Stack space={3}>
          <BooleanField handle={handle} path="reviewed" label="Reviewed" />
          <BooleanField
            handle={handle}
            path="repostCandidate"
            label="Repost candidate"
            description="Performance 4+ and Quality 3+"
          />
          <BooleanField handle={handle} path="outlier" label="Outlier" />
        </Stack>
      </Stack>
    </Card>
  )
}
