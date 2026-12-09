import { SITE_URL } from '@/lib/site';

/** Every public page, so Google finds them all. */
export default function sitemap() {
  const pages = ['', '/about', '/academics', '/admissions', '/campus', '/life', '/careers', '/contact'];
  return pages.map((p) => ({ url: SITE_URL + p, changeFrequency: p === '/life' || p === '/careers' ? 'weekly' : 'monthly', priority: p === '' ? 1 : p === '/admissions' ? 0.9 : 0.7 }));
}
