import {getPublicationStatus} from '@/lib/publication-status';
import type {MetadataRoute} from 'next';

const PUBLIC_PAGES = ['/', '/about', '/subthemes', '/venue', '/partners', '/committees', '/participation', '/contact', '/programme', '/pre-conference', '/register', '/submit', '/privacy'];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const publication = await getPublicationStatus();
  const pages = [...PUBLIC_PAGES];
  if (publication.speakers) pages.push('/speakers');
  if (publication.abstracts) pages.push('/abstracts');
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  return pages.map(path => ({url: base + path, changeFrequency: path === '/' ? 'weekly' : 'monthly', priority: path === '/' ? 1 : 0.7}));
}
