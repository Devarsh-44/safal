/** @type {import('next').NextConfig} */
const nextConfig = {
  images: { unoptimized: true },
  // Basic protection on every page: the site cannot be framed by another site (stops click-jacking
  // on the staff sign-in), browsers do not guess file types, and other sites get no full referrer.
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    }];
  },
  // Optional alternate build folder (e.g. NEXT_DIST_DIR=.next-build) when another process holds .next open.
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  // Set STATIC_EXPORT=1 to produce a static `out/` folder (demo mode only, no server needed).
  ...(process.env.STATIC_EXPORT ? { output: 'export', trailingSlash: true } : {}),
};

export default nextConfig;
