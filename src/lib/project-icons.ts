import { slugOf, type Project } from '@lib/content';
import flexHitIcon from '@/assets/icons/flex-hit.png';
import orbsIcon from '@/assets/icons/orbs-of-the-power.png';
import patimaniaIcon from '@/assets/icons/patimania.png';
import stackRunnerIcon from '@/assets/icons/stack-runner.png';
import stillIcon from '@/assets/icons/still.png';

// At small sizes a cover is unreadable, so the app icon comes first. Games without a store icon use a close-up of
// their own cover art. These live here, not in the frontmatter: they have no /download tile, and touching a
// project's files moves it to the top of /projects.
const ICONS: Record<string, ImageMetadata> = {
  'flex-hit': flexHitIcon,
  'orbs-of-the-power': orbsIcon,
  patimania: patimaniaIcon,
  'stack-runner': stackRunnerIcon,
  still: stillIcon,
};

/** The project's app icon, if it has one. */
export const iconOf = (p: Project): ImageMetadata | undefined => p.data.icon ?? ICONS[slugOf(p.id)];
