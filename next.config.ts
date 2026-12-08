import type { NextConfig } from "next";
const shop = "https://unrush.lojavirtualnuvem.com.br/";
const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "wp.unrush.com.br" },
      { protocol: "https", hostname: "unrush.com.br" },
      { protocol: "https", hostname: "www.unrush.com.br" },
      { protocol: "https", hostname: "dcdn-us.mitiendanube.com" }
    ]
  },
  async redirects() {
    return [
      { source: "/loja", destination: shop, permanent: true },
      { source: "/carrinho", destination: shop, permanent: true },
      { source: "/checkout", destination: shop, permanent: true },
      { source: "/produto/:slug", destination: shop, permanent: true }
    ];
  }
};
export default nextConfig;
