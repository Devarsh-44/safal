import { SITE_URL } from '@/lib/site';

/** Lets search engines read the public pages, and keeps the staff area and the API out of results. */
export default function robots() {
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/'] }], sitemap: `${SITE_URL}/sitemap.xml` };
}
