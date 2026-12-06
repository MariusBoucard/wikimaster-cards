import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";
import {
  DEFAULT_SITE_URL,
  normalizeSiteUrl,
  resolveSiteUrl,
  robotsTxt,
  sitemapXml,
} from "./scripts/seo.mjs";

function seoPlugin() {
  let siteUrl = DEFAULT_SITE_URL;
  let outDir = resolve(import.meta.dirname, "dist");

  return {
    name: "wikimasters-seo",

    configResolved(config) {
      const env = loadEnv(config.mode, config.root, "");
      const configured = normalizeSiteUrl(env.VITE_SITE_URL || process.env.VITE_SITE_URL);
      siteUrl = resolveSiteUrl(configured);
      outDir = resolve(config.root, config.build.outDir);

      if (config.command === "build" && !configured) {
        config.logger.warn(
          `[seo] VITE_SITE_URL is not set; canonical, Open Graph and sitemap URLs use ${DEFAULT_SITE_URL}`,
        );
      }
    },

    transformIndexHtml(html) {
      return html.replaceAll("%SITE_URL%", siteUrl);
    },

    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = (request.url ?? "").split(/[?#]/)[0];

        if (path === "/robots.txt") {
          response.statusCode = 200;
          response.setHeader("Content-Type", "text/plain; charset=utf-8");
          response.setHeader("Cache-Control", "no-store");
          response.end(robotsTxt(siteUrl));
          return;
        }

        if (path === "/sitemap.xml") {
          response.statusCode = 200;
          response.setHeader("Content-Type", "application/xml; charset=utf-8");
          response.setHeader("Cache-Control", "no-store");
          response.end(sitemapXml(siteUrl));
          return;
        }

        next();
      });
    },

    async closeBundle() {
      await mkdir(outDir, { recursive: true });
      await Promise.all([
        writeFile(resolve(outDir, "robots.txt"), robotsTxt(siteUrl)),
        writeFile(resolve(outDir, "sitemap.xml"), sitemapXml(siteUrl)),
      ]);
    },
  };
}

export default defineConfig({
  plugins: [vue(), seoPlugin()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        demo: resolve(import.meta.dirname, "demo.html"),
      },
    },
  },
  test: {
    environment: "jsdom",
    environmentOptions: {
      jsdom: {
        url: "http://localhost:5173/",
      },
    },
  },
});
