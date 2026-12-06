import { describe, expect, it } from "vitest";
import {
  DEFAULT_SITE_URL,
  absoluteUrl,
  normalizeSiteUrl,
  resolveSiteUrl,
  robotsTxt,
  sitemapXml,
} from "./seo.mjs";

describe("normalizeSiteUrl", () => {
  it("keeps the origin and a clean subpath", () => {
    expect(normalizeSiteUrl("https://example.com/")).toBe("https://example.com");
    expect(normalizeSiteUrl("https://example.com/cards/?a=1#top")).toBe(
      "https://example.com/cards",
    );
  });

  it("adds a missing scheme and accepts bare hosts", () => {
    expect(normalizeSiteUrl("example.com")).toBe("https://example.com");
    expect(normalizeSiteUrl("http://localhost:5173/")).toBe("http://localhost:5173");
  });

  it("rejects empty, malformed or non-web values", () => {
    expect(normalizeSiteUrl("")).toBe("");
    expect(normalizeSiteUrl("not a url")).toBe("");
    expect(normalizeSiteUrl("ftp://example.com")).toBe("");
    expect(normalizeSiteUrl(undefined)).toBe("");
  });

  it("falls back to the documented placeholder", () => {
    expect(resolveSiteUrl("")).toBe(DEFAULT_SITE_URL);
  });
});

describe("absoluteUrl", () => {
  it("joins paths without doubling slashes", () => {
    expect(absoluteUrl("https://example.com/", "/og-image.png")).toBe(
      "https://example.com/og-image.png",
    );
    expect(absoluteUrl("https://example.com", "sitemap.xml")).toBe(
      "https://example.com/sitemap.xml",
    );
  });
});

describe("robotsTxt", () => {
  it("allows crawling and points at the absolute sitemap", () => {
    const text = robotsTxt("https://example.com");

    expect(text).toContain("User-agent: *");
    expect(text).toContain("Allow: /");
    expect(text).toContain("Sitemap: https://example.com/sitemap.xml");
  });
});

describe("sitemapXml", () => {
  it("lists only the canonical home URL", () => {
    const xml = sitemapXml("https://example.com");

    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain("<loc>https://example.com/</loc>");
    expect(xml).not.toContain("demo.html");
    expect(xml.match(/<url>/g)).toHaveLength(1);
  });
});
