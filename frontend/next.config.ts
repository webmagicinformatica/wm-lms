import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  devIndicators: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "webmagicprodobject.blob.core.windows.net",
        pathname: "/lms-files/**",
      },
    ],
  },
  async redirects() {
    return [
      {
        source: "/programs/:path*",
        destination: "/classrooms/:path*",
        permanent: true,
      },
      {
        source: "/admin/programs/:path*",
        destination: "/admin/classrooms/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
