/** @type {import('next').NextConfig} */
const backendUrl = process.env.BACKEND_API_URL || 'http://127.0.0.1:5000';

const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: `${backendUrl}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
