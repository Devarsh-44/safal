/**
 * The site's public address. Set NEXT_PUBLIC_SITE_URL in Vercel when the school's own domain
 * (safalvidhyalaya.com) is pointed here; links shared on WhatsApp, the sitemap and Google all follow it.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://safal-six.vercel.app').replace(/\/+$/, '');
