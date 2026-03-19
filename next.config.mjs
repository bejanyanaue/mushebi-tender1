import createNextIntlPlugin from 'next-intl/plugin';

/** @type {import('next').NextConfig} */
const nextConfig = {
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
            // Legacy /en/ services mapping
            {
                source: '/en/services/post-renovation-cleaning',
                destination: '/en/cleaning/after-repair-cleaning/tbilisi',
                permanent: true,
            },
            {
                source: '/en/services/hourly-movers',
                destination: '/en/transport/daily-workers/tbilisi',
                permanent: true,
            },
            {
                source: '/en/services/garbage-removal',
                destination: '/en/transport/garbage-removal/tbilisi',
                permanent: true,
            },
            // Catch-all legacy services and districts
            {
                source: '/en/services/:path*',
                destination: '/en',
                permanent: true,
            },
            {
                source: '/en/districts/:path*',
                destination: '/en',
                permanent: true,
            },
        ];
    },
};

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

export default withNextIntl(nextConfig);
