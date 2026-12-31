import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV === 'development';

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "frame-ancestors 'none'",
].join('; ');

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    // proxy.ts를 거치는 요청 본문은 기본 10MB에서 잘린다. 자료 파일 상한(20MB)보다 크게 둔다
    proxyClientMaxBodySize: '25mb',
  },
  headers: async () => [
    { source: '/:path*', headers: [{ key: 'Content-Security-Policy', value: csp }] },
  ],
};

export default nextConfig;
