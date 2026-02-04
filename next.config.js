/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    const jasaUrl = process.env.NEXT_PUBLIC_API_JASA_URL || "http://localhost:8081";
    return [
      { source: "/api/jasa/:path*", destination: `${jasaUrl}/:path*` },
    ];
  },
};

module.exports = nextConfig;
