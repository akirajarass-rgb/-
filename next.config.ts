import type { NextConfig } from "next";

/*
  Приложение публикуется как статический сайт (готовые HTML/JS-файлы без сервера).
  Это возможно, потому что все данные сейчас хранятся в браузере.
  BASE_PATH — подпапка сайта. Для GitHub Pages это "/-" (имя репозитория), локально — пусто.
*/
const basePath = process.env.BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
