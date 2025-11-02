import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Оптимизация для Bun с Turbopack
  turbopack: {
    resolveAlias: {
      // Оптимизация для Bun runtime
    },
  },

  // Отключить строгий режим для лучшей производительности в dev
  reactStrictMode: false,

  // Оптимизация изображений для dev режима
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
