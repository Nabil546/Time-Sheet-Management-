import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        // Apply these headers to all routes in your application
        source: '/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: process.env.NODE_ENV === 'development'
              ? [
                  "default-src 'self';",
                  "script-src 'self' 'unsafe-inline' 'unsafe-eval';",
                  "style-src 'self' 'unsafe-inline';",
                  "img-src 'self' data: blob: https:;",
                  "font-src 'self';",
                  "connect-src 'self' https:;",
                  "frame-src 'self';",
                ].join(' ')
              : [
                  "default-src 'self';",
                  "script-src 'self' 'unsafe-inline';",
                  "style-src 'self' 'unsafe-inline';",
                  "img-src 'self' data: blob: https:;",
                  "font-src 'self';",
                  "connect-src 'self' https:;",
                  "frame-src 'self';",
                ].join(' '),
          },
        ],
      },
    ];
  },
  /* config options here */
};

export default nextConfig;
