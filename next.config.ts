import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "wp.unrush.com.br" },
      { protocol: "https", hostname: "unrush.com.br" },
      { protocol: "https", hostname: "www.unrush.com.br" }
    ]
  },
  async redirects() {
    return [
      // Legacy WooCommerce paths indexed or shared on the storefront domain.
      { source: "/shop", destination: "/loja", permanent: true },
      { source: "/product/:slug", destination: "/produto/:slug", permanent: true },
      { source: "/cart", destination: "/carrinho", permanent: true },
      // Customer accounts remain on the existing WooCommerce implementation
      // until a separate headless authentication flow is built and validated.
      { source: "/my-account/:path*", destination: "https://wp.unrush.com.br/my-account/:path*", permanent: false }
    ];
  }
};

export default nextConfig;
