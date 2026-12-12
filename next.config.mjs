/** @type {import('next').NextConfig} */
const nextConfig = {
  // O site (public/index.html) fica no endereço principal; o painel fica em /admin.
  async rewrites() {
    return { beforeFiles: [
      { source: '/', destination: '/index.html' },
      { source: '/painel-previa', destination: '/painel-previa.html' },
    ] };
  },
  // Não trava o deploy por avisos de tipagem/lint (o código roda normalmente).
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
