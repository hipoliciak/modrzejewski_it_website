import { getCollection } from 'astro:content';
import { tagToSlug } from './tags';

const DEFAULT_SITE_URL = 'https://modrzejewski.it';

const normalizeBaseUrl = (site?: URL): string =>
  (site?.toString() ?? DEFAULT_SITE_URL).replace(/\/$/, '');

const toSlug = (entryId: string): string => entryId.replace(/\.(md|mdx)$/, '');

const formatDate = (date: Date): string => date.toISOString().slice(0, 10);

const getPublishedContent = async () => {
  const [rawPosts, rawProjects] = await Promise.all([
    getCollection('blog', ({ data }) => !(data as { draft?: boolean }).draft),
    getCollection('projects'),
  ]);

  const posts = [...rawPosts].sort(
    (a, b) =>
      b.data.pubDate.getTime() - a.data.pubDate.getTime() ||
      a.id.localeCompare(b.id),
  );

  const projects = [...rawProjects].sort(
    (a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id),
  );

  const tagCounts = new Map<string, number>();
  for (const post of posts) {
    for (const tag of post.data.tags) {
      const slug = tagToSlug(tag);
      if (slug) {
        tagCounts.set(slug, (tagCounts.get(slug) ?? 0) + 1);
      }
    }
  }
  for (const project of projects) {
    for (const tag of project.data.tags) {
      const slug = tagToSlug(tag);
      if (slug) {
        tagCounts.set(slug, (tagCounts.get(slug) ?? 0) + 1);
      }
    }
  }

  const topTagSlugs = [...tagCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 5)
    .map(([slug]) => slug);

  return { posts, projects, topTagSlugs };
};

export const generateLlmsTxt = async (site?: URL): Promise<string> => {
  const baseUrl = normalizeBaseUrl(site);
  const { posts, topTagSlugs } = await getPublishedContent();
  const exampleTagSlug = topTagSlugs[0] ?? 'salesforce';

  const blogLines = posts.map(
    (post) => `- [${post.data.title}](${baseUrl}/blog/${toSlug(post.id)})`,
  );

  return [
    '# Modrzejewski.IT - Portfolio and Technical Content',
    '> Salesforce Solution Architect focused on enterprise architecture, integration patterns, and CRM/data activation.',
    '',
    '## Key Sections',
    `- [Home](${baseUrl}/): Profile overview and featured highlights.`,
    `- [Blog](${baseUrl}/blog): Visitor-oriented technical articles.`,
    `- [Tags](${baseUrl}/tags): Tag cloud with topic-based navigation.`,
    `- [Blog Index (Machine)](${baseUrl}/llm/blog): Plain links to all published blog posts.`,
    `- [Project Index (Machine)](${baseUrl}/llm/projects): Plain links to project case studies.`,
    `- [About Me](${baseUrl}/about-me): Experience and credentials.`,
    `- [Contact](${baseUrl}/contact): Contact form.`,
    '',
    '## Tag Navigation Pattern',
    `- Tag detail pages follow: \`${baseUrl}/tags/<tag-slug>\``,
    `- Example: \`${baseUrl}/tags/${exampleTagSlug}\``,
    '',
    '## Content Focus',
    '- Salesforce architecture and delivery',
    '- Integration design and API patterns',
    '- Data platform activation and governance',
    '',
    '## Blog Posts',
    ...blogLines,
    '',
    '## Extended Index',
    `- [Detailed LLM Index](${baseUrl}/llms-full.txt): Expanded metadata for blog posts and projects.`,
    '',
  ].join('\n');
};

export const generateLlmsFullTxt = async (site?: URL): Promise<string> => {
  const baseUrl = normalizeBaseUrl(site);
  const { posts, projects, topTagSlugs } = await getPublishedContent();

  const exampleTagLines = topTagSlugs.map(
    (slug) => `\t- ${baseUrl}/tags/${slug}`,
  );

  const blogSections = posts.map((post) => {
    const published = formatDate(post.data.pubDate);
    const updated = post.data.updatedDate
      ? formatDate(post.data.updatedDate)
      : undefined;
    const summary = (post.data.llmSummary ?? post.data.description).trim();

    const lines = [
      `### ${post.data.title}`,
      `- URL: ${baseUrl}/blog/${toSlug(post.id)}`,
      `- Category: ${post.data.category}`,
      `- Published: ${published}`,
    ];

    if (updated && updated !== published) {
      lines.push(`- Updated: ${updated}`);
    }

    lines.push(`- Author: ${post.data.author}`);

    if (post.data.tags.length > 0) {
      lines.push(`- Tags: ${post.data.tags.join(', ')}`);
    }

    lines.push(`- Summary: ${summary}`);

    return lines.join('\n');
  });

  const projectSections = projects.map((project) => {
    const summary = (project.data.llmSummary ?? project.data.description).trim();

    const lines = [
      `### ${project.data.title}`,
      `- URL: ${baseUrl}/projects/${toSlug(project.id)}`,
    ];

    if (project.data.tags.length > 0) {
      lines.push(`- Tags: ${project.data.tags.join(', ')}`);
    }

    lines.push(`- Summary: ${summary}`);

    return lines.join('\n');
  });

  return [
    '# Modrzejewski.IT - Detailed LLM Index',
    '',
    `Base URL: ${baseUrl}`,
    'Primary topic: Salesforce solution architecture, integration, and enterprise data activation.',
    '',
    '## Navigation',
    `- Home: ${baseUrl}/`,
    `- Blog: ${baseUrl}/blog`,
    `- Tags: ${baseUrl}/tags`,
    `- Blog Index (Machine): ${baseUrl}/llm/blog`,
    `- Projects Index (Machine): ${baseUrl}/llm/projects`,
    `- About Me: ${baseUrl}/about-me`,
    `- Contact: ${baseUrl}/contact`,
    '',
    '## Tag Pages',
    `- Tag hub: ${baseUrl}/tags`,
    `- Tag route pattern: ${baseUrl}/tags/<tag-slug>`,
    '- Example tags:',
    ...exampleTagLines,
    '',
    '## Blog Entries',
    blogSections.join('\n\n'),
    '',
    '## Project Case Studies',
    projectSections.join('\n\n'),
    '',
  ].join('\n');
};
