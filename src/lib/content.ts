/**
 * Collection helpers shared by the EN and TR page trees.
 *
 * TR entries live next to their EN counterpart with a `-tr` filename suffix
 * (`welcome.md` + `welcome-tr.md`; Astro strips dots from ids, so the suffix
 * uses a dash). Both languages share one URL slug: the suffix is dropped.
 */
import { execSync } from 'node:child_process';
import { getCollection, type CollectionEntry } from 'astro:content';
import type { Lang } from '@lib/i18n';

export type Project = CollectionEntry<'projects'>;
export type Post = CollectionEntry<'blog'>;

/** Collection id → URL slug (`welcome-tr` → `welcome`). */
export const slugOf = (id: string) => id.replace(/-tr$/, '');

/** Projects of one locale, in their `order` (unordered ones last). */
export async function getProjects(lang: Lang): Promise<Project[]> {
  const projects = await getCollection('projects', ({ data }) => data.lang === lang);
  return projects.sort((a, b) => (a.data.order ?? 99) - (b.data.order ?? 99));
}

/**
 * When a project last changed on the site: the newest commit touching its
 * EN or TR page or its images. Read from git at build time (the deploy
 * workflow checks out the full history); 0 when git can't tell, so those
 * projects keep their `order` at the end.
 */
const updatedCache = new Map<string, number>();
export function projectUpdatedAt(id: string): number {
  const slug = slugOf(id);
  if (!updatedCache.has(slug)) {
    let t = 0;
    try {
      const out = execSync(
        `git log -1 --format=%ct -- src/content/projects/${slug}.md src/content/projects/${slug}-tr.md src/assets/projects/${slug}`,
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
      ).trim();
      t = Number(out) || 0;
    } catch {
      t = 0;
    }
    updatedCache.set(slug, t);
  }
  return updatedCache.get(slug)!;
}

/** Published (non-draft) posts of one locale, newest first. */
export async function getPosts(lang: Lang): Promise<Post[]> {
  const posts = await getCollection('blog', ({ data }) => !data.draft && data.lang === lang);
  return posts.sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime());
}

