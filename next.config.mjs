import createNextIntlPlugin from 'next-intl/plugin';

/** @type {import('next').NextConfig} */
const nextConfig = {
    eslint: {
      // ESLint v8→v9 migration conflict with eslint-config-next — run lint separately
      ignoreDuringBuilds: true,
    },
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'images.unsplash.com',
                port: '',
                pathname: '/**',
            },
        ],
        formats: ['image/avif', 'image/webp'],
    },
    async redirects() {
        return [
            {
                source: '/',
                destination: '/ka',
                permanent: true,
            },
            // Legacy /services/ mapping to new categories
            {
                source: '/:locale/services/post-renovation-cleaning',
                destination: '/:locale/cleaning/after-repair-cleaning/tbilisi',
                permanent: true,
            },
            {
                source: '/:locale/services/hourly-movers',
                destination: '/:locale/transport/daily-workers/tbilisi',
                permanent: true,
            },
            {
                source: '/:locale/services/garbage-removal',
                destination: '/:locale/transport/garbage-removal/tbilisi',
                permanent: true,
            },
            {
                source: '/:locale/services/moving',
                destination: '/:locale/transport/moving-service/tbilisi',
                permanent: true,
            },
            {
                source: '/:locale/services/plumber',
                destination: '/:locale/repair/plumber/tbilisi',
                permanent: true,
            },
            // Catch-all redirects for any other old paths to avoid 404s
            {
                source: '/:locale/services/:path*',
                destination: '/:locale',
                permanent: true,
            },
            {
                source: '/:locale/districts/:path*',
                destination: '/:locale',
                permanent: true,
            },
        ];
    },
};

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

export default withNextIntl(nextConfig);
