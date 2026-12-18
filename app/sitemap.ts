import type { MetadataRoute } from 'next';
import { READY } from '@/content/curriculum';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';

const PAGES = ['', 'path', 'capstone', 'progress', 'playground', 'labs', 'interview', 'commands', 'certification', 'contact', 'privacy', 'terms'];

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...PAGES.map((p) => ({ url: `${SITE_URL}/${p ? `${p}/` : ''}`, changeFrequency: 'weekly' as const, priority: p ? 0.7 : 1 })),
    ...READY.map(({ track, lesson }) => ({ url: `${SITE_URL}/learn/${track.id}/${lesson.id}/`, changeFrequency: 'monthly' as const, priority: 0.8 })),
  ];
}
