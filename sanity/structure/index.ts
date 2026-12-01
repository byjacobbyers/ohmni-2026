import type { StructureResolver } from 'sanity/structure'
import Page from './page-structure'
import Presentation from './presentation-structure'
import Experiment from './experiment-structure'
import Event from './event-structure'
import Post from './post-structure'
import Team from './team-structure'
import Redirect from './redirect-structure'
import Announcement from './announcement-structure'
import SiteSettings from './site-settings-structure'
import Navigation from './navigation-structure'
import LinkedIn from './linkedin-structure'
import Forms from './forms-structure'

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Content')
    .items([
      Page(S),
      Presentation(S),
      Experiment(S),
      Event(S),
      Post(S),
      Team(S),
      Forms(S),
      LinkedIn(S),
      Redirect(S),
      Announcement(S),
      SiteSettings(S),
      Navigation(S),
    ])
