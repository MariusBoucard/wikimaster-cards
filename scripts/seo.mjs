export const DEFAULT_SITE_URL = "https://wikimasters-card-studio.example";

/** Normalize a public origin, dropping queries, hashes and trailing slashes. */
export function normalizeSiteUrl(raw) {
  if (typeof raw !== "string" || !raw.trim()) return "";

  let value = raw.trim();
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) value = `https://${value}`;

  let url;
  try {
    url = new URL(value);
  } catch {
    return "";
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return "";

  const path = url.pathname.replace(/\/+$/, "");
  return `${url.origin}${path}`;
}

export function resolveSiteUrl(raw) {
  return normalizeSiteUrl(raw) || DEFAULT_SITE_URL;
}

export function absoluteUrl(siteUrl, path = "/") {
  const origin = resolveSiteUrl(siteUrl);
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${origin}${suffix}`;
}

export function robotsTxt(siteUrl) {
  return [
    "User-agent: *",
    "Allow: /",
    "",
    `Sitemap: ${absoluteUrl(siteUrl, "/sitemap.xml")}`,
    "",
  ].join("\n");
}

export function sitemapXml(siteUrl) {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    "  <url>",
    `    <loc>${absoluteUrl(siteUrl, "/")}</loc>`,
    "  </url>",
    "</urlset>",
    "",
  ].join("\n");
}
