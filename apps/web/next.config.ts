import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // O @projeto-web/ui é consumido direto do código-fonte (TSX + CSS Modules).
  transpilePackages: ['@projeto-web/ui'],
};

export default nextConfig;
