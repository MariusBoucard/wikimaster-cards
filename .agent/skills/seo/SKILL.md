---
name: seo
description: Use when building, auditing, or deploying a website and you need search engine optimization — page titles and snippets, canonical URLs, Open Graph/Twitter cards, structured data, robots.txt, sitemaps, crawlability, Core Web Vitals, mobile-first indexing, or JavaScript/SPA rendering.
---

# SEO

## Core principle

Make the page **crawlable, indexable, understandable, fast, and shareable**.
Rankings come from helpful content and links; technical SEO removes the reasons
a good page cannot be found or shown properly. Never add markup that the visible
page does not support.

## Start here

Before touching tags, establish:

1. **Canonical origin** — one public HTTPS domain, with or without `www`, and
   the deployment subpath if any. Every absolute URL (canonical, Open Graph,
   JSON-LD, sitemap) must use it.
2. **Language** — the language of the visible content. Set `<html lang>` for
   accessibility; Google detects language from the text but still uses it for
   pronunciation and translation features.
3. **Indexable pages** — usually the home/landing page and real content pages.
   Exclude demos, admin screens, thank-you pages, and duplicates.
4. **Primary intent** — the one thing the page helps a searcher do. Put it in the
   title, H1, first paragraph, and description.

## Non-negotiables

- Serve real HTML for public content. Do not make the title, main copy, or
  canonical depend on JavaScript that social and non-rendering crawlers never
  execute.
- One canonical URL per page. Use an absolute `rel="canonical"` that points to
  itself on the canonical page.
- No `noindex` on pages that should rank. No `robots.txt` `Disallow` used as a
  substitute for `noindex`: a blocked page can still be indexed without content.
- Every page gets a unique, descriptive `<title>` and meta description.
- Exactly one meaningful `<h1>`; headings then follow a logical order.
- `og:url` must equal the canonical URL. Use absolute URLs for `og:image` and
  `twitter:image`.
- Structured data must describe visible content and must not fake reviews,
  ratings, prices, authors, or affiliations.
- HTTPS, mobile-first layout, no horizontal overflow, no intrusive
  interstitials.
- Images: descriptive `alt` text (or empty `alt` when decorative), modern format,
  compressed, and dimensions reserved so the layout does not shift.
- Pass Core Web Vitals at the 75th percentile: LCP ≤ 2.5 s, INP ≤ 200 ms,
  CLS ≤ 0.1.

## 1. Crawl and index

- `/robots.txt` must allow CSS, JS, images, and the pages Google needs to render.
  Put only crawl-control rules there; use `noindex` (meta tag or header) to keep
  pages out of results.
- Reference the absolute sitemap URL from `robots.txt`:
  `Sitemap: https://example.com/sitemap.xml`.
- `/sitemap.xml` lists only canonical, indexable, 200-status URLs. `lastmod` is
  useful only when it is accurate; `changefreq` and `priority` are ignored by
  Google.
- Return real 404/410 statuses for missing pages and 301/308 redirects for moved
  pages. Do not serve a 200 "not found" shell.
- Choose one protocol and host version. Redirect `http` → `https` and
  non-canonical `www` → canonical host.
- Keep navigation links as real `<a href>` elements. Crawlers do not follow
  `onclick` handlers or `javascript:` URLs.

## 2. Head metadata

Write for the search result and for humans. Google has no fixed character limit,
but snippets are truncated by device width; keep titles roughly 50–60 characters
and descriptions roughly 140–160 characters, with the useful part first.

```html
<title>Primary topic — Brand</title>
<meta
  name="description"
  content="One accurate, specific sentence about what this page offers and why it is useful."
/>
<meta name="robots" content="index, follow, max-image-preview:large" />
<link rel="canonical" href="https://example.com/page/" />
<meta name="theme-color" content="#0c0d0c" />
```

Rules:

- Title: unique, descriptive, no keyword stuffing, no vague "Home".
- Description: unique, accurate, benefit-led; it is not a ranking factor but
  shapes clicks. Google may rewrite the snippet from page text.
- Do not use `<meta name="keywords">`; Google ignores it.
- Do not add `hreflang` unless there are real translated alternates that each
  self-canonicalize.
- Keep `<meta charset>` first in `<head>` and the viewport tag present.
- For SPAs, put working defaults in the HTML template. Add per-route tags only
  after prerendering/SSR, otherwise every route shares the same tags.

## 3. Content and semantics

- Answer the search intent in the title, H1, and first paragraph.
- Use descriptive `<h2>`/`<h3>` sections and short paragraphs; do not skip levels
  for styling.
- Use landmarks: `<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`.
- Write link text that makes sense out of context ("export a card as PNG", not
  "click here").
- Add internal links between related pages; they spread authority and help
  discovery.
- Include original evidence: screenshots, examples, limits, prices, dates,
  authors. Experience and specificity beat padded word counts.
- Keep visible copy consistent with the title, description, and structured data.

## 4. Structured data

Use JSON-LD in `<head>`. Mark up only what users can see. Validate with the
Rich Results Test and the Schema Markup Validator.

Choose the most specific type:

| Page | Type |
| --- | --- |
| Whole site | `WebSite` with `name`, `url`, `inLanguage` |
| Web tool / app | `WebApplication` or `SoftwareApplication` |
| Article / guide | `Article` or `BlogPosting` with author and dates |
| Product | `Product` + `Offer` |
| Local business | `LocalBusiness` + address and hours |
| Documentation | `TechArticle` / `HowTo` where genuinely applicable |

```json
{
  "@context": "https://schema.org",
  "@type": "WebApplication",
  "name": "Example Card Studio",
  "url": "https://example.com/",
  "description": "Create and export cards in the browser.",
  "applicationCategory": "DesignApplication",
  "operatingSystem": "Any",
  "browserRequirements": "Requires JavaScript",
  "isAccessibleForFree": true,
  "offers": { "@type": "Offer", "price": 0, "priceCurrency": "USD" }
}
```

Cautions:

- `SoftwareApplication` rich results require a genuine rating or review. Do not
  invent one; the markup is still useful without it.
- FAQ rich results were retired by Google in May 2026. `FAQPage` is optional
  vocabulary, not a rich-result strategy.
- No special schema is required for AI Overviews or AI Mode.
- Keep `@id` values stable and reuse them instead of creating competing entities.

## 5. Social preview

Social crawlers usually read the raw HTML and do not run JavaScript.

```html
<meta property="og:type" content="website" />
<meta property="og:site_name" content="Example" />
<meta property="og:title" content="Example — short social title" />
<meta property="og:description" content="One compelling sentence." />
<meta property="og:url" content="https://example.com/page/" />
<meta property="og:image" content="https://example.com/og-image.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="What the image shows" />
<meta property="og:locale" content="en_US" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="Example — short social title" />
<meta name="twitter:description" content="One compelling sentence." />
<meta name="twitter:image" content="https://example.com/og-image.png" />
<meta name="twitter:image:alt" content="What the image shows" />
```

- `og:image` should be 1200×630 (1.91:1), under a few hundred KB, with the
  important content inside a centered safe zone.
- `twitter:card` has no fallback; set it explicitly.
- Test with the Facebook debugger, LinkedIn Post Inspector, and X card validator.

## 6. Performance and Core Web Vitals

- Preload the fonts and hero image needed for the first paint; avoid preloading
  many competing resources.
- Use `font-display: swap` and self-hosted WOFF2.
- Size and compress images (WebP/AVIF), set `width`/`height`, and lazy-load
  offscreen images. Never lazy-load the LCP image.
- Defer non-critical JavaScript; keep the critical CSS small.
- Avoid layout shifts: reserve media dimensions, do not inject banners above
  existing content, and load fonts with matched fallback metrics.
- Reduce third-party scripts; each one costs main-thread time and privacy.
- Serve from a CDN with HTTPS and long-lived caching for hashed assets.

## 7. JavaScript apps and SPAs

Google can render JavaScript, but rendering is delayed, expensive, and not
shared by social bots. The reliable pattern:

1. Keep useful site-wide metadata in the HTML template.
2. For each public route, generate a static HTML file at build time (SSG,
   prerender, or SSR) with the real title, description, canonical, OG tags, H1,
   and main copy.
3. Make sure the host serves the generated file for its route before the SPA
   fallback; an unconditional rewrite to `/index.html` defeats prerendering.
4. Keep client-side head updates for in-app navigation, but never rely on them
   for the first response.
5. Put meaningful fallback content inside the app mount point so non-JS visitors
   and crawlers see an H1 and explanation, not a blank page.

For a single-page tool, static head tags plus a visible HTML fallback can be
enough. Add prerendering when the page has indexable content that must appear in
the raw response.

## 8. Verify before shipping

- `curl -s https://example.com/ | head -60` shows the title, description,
  canonical, OG tags, and H1 **in the response HTML**.
- `curl -s https://example.com/robots.txt` and `/sitemap.xml` return 200 with
  absolute URLs on the canonical host.
- Rich Results Test and Schema Markup Validator report no errors.
- PageSpeed Insights / Lighthouse: LCP, INP, CLS in the green on mobile.
- Check the mobile layout at 360–390 px: no horizontal scroll, tap targets
  ≥ 44 px, readable text.
- Check every canonical, `og:url`, and sitemap URL matches the final domain.
- Check that no staging `noindex`, placeholder domain, or `localhost` URL is in
  the production output.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Canonical points to a placeholder or `localhost` | Build from one `SITE_URL` variable and fail loudly if it is missing in production |
| `og:url` differs from canonical | Use the canonical URL in both |
| `robots.txt` blocks a page that must be deindexed | Allow crawling and send `noindex` |
| Sitemap contains redirects, 404s, or `noindex` pages | List only canonical 200 URLs |
| Every SPA route shares the home title | Prerender per-route HTML |
| Keywords meta tag | Remove it |
| Fake aggregateRating | Remove it unless real reviews exist |
| Decorative images with keyword-stuffed alt text | Use `alt=""` for decoration, describe real content otherwise |
| Fixed character-count obsession | Preview the rendered snippet; truncation depends on device |
| `FAQPage` added for rich results | FAQ rich results are retired; use it only as optional vocabulary |

## Definition of done

- [ ] Canonical origin and language are configured once.
- [ ] Every indexable page has a unique title, description, canonical, and H1.
- [ ] Open Graph and Twitter tags use absolute URLs and a real 1200×630 image.
- [ ] JSON-LD matches visible content and validates.
- [ ] `robots.txt` allows rendering resources and points to the sitemap.
- [ ] `sitemap.xml` lists only canonical indexable URLs.
- [ ] Non-public pages are `noindex`; missing pages return 404.
- [ ] The production build contains no placeholder domain or staging flags.
- [ ] Core Web Vitals and mobile layout are verified, not assumed.
