/** @type {import('next').NextConfig} */
const nextConfig = {
  // O site (public/index.html) fica no endereço principal; o painel fica em /admin.
  async rewrites() {
    return { beforeFiles: [{ source: '/', destination: '/index.html' }] };
  },
};

export default nextConfig;
