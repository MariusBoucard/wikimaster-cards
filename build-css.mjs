// Build a minimal card.css from the site's own stylesheets.
// Keeps the theme + preflight layers intact and only the utilities used by the card.
import { readFileSync, writeFileSync } from "node:fs";

const css = readFileSync("raw/b.css", "utf8");

/** Parse a CSS fragment into top-level nodes. */
function parse(css) {
  const nodes = [];
  let i = 0;
  const n = css.length;
  const skipString = (q) => {
    i++; // opening quote
    while (i < n) {
      if (css[i] === "\\") { i += 2; continue; }
      if (css[i] === q) { i++; return; }
      i++;
    }
  };
  const findBlockEnd = (start) => {
    let depth = 0;
    for (let j = start; j < n; j++) {
      const ch = css[j];
      if (ch === '"' || ch === "'") {
        const save = i; i = j; skipString(ch); j = i - 1; i = save;
        continue;
      }
      if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) return j;
      }
    }
    return n;
  };
  while (i < n) {
    const brace = css.indexOf("{", i);
    const semi = css.indexOf(";", i);
    if (brace === -1) break;
    if (semi !== -1 && semi < brace) {
      nodes.push({ type: "statement", raw: css.slice(i, semi + 1).trim() });
      i = semi + 1;
      continue;
    }
    const prelude = css.slice(i, brace).trim();
    const end = findBlockEnd(brace);
    const body = css.slice(brace + 1, end);
    if (prelude.startsWith("@")) {
      const name = prelude.slice(1).split(/[\s(]/)[0].toLowerCase();
      if (["media", "supports", "layer", "container", "scope", "starting-style"].includes(name)) {
        nodes.push({ type: "at", prelude, name, children: parse(body) });
      } else {
        nodes.push({ type: "atraw", prelude, name, body });
      }
    } else {
      nodes.push({ type: "rule", selector: prelude, body });
    }
    i = end + 1;
  }
  return nodes;
}

const nodes = parse(css);

const layers = {};
for (const node of nodes) {
  if (node.type === "at" && node.name === "layer") {
    const layerName = node.prelude.replace(/^@layer\s+/, "").trim();
    layers[layerName] = node;
  }
}

const used = [
  "wm-belt", "wm-belt-track", "wm-belt-card",
  "w-[11rem]", "shrink-0", "px-1.5", "sm:w-[13rem]", "sm:px-2", "lg:w-[14rem]",
  "relative", "aspect-[5/7]", "w-full", "overflow-hidden", "rounded-2xl",
  "shadow-[0_16px_38px_-12px_rgba(0,0,0,0.78)]", "scale-[1.8]", "object-cover",
  "absolute", "inset-x-0", "top-0", "z-20", "h-[45%]", "bg-black/20",
  "left-2", "top-2", "z-30", "rounded-md", "px-2", "py-0.5", "text-[11px]", "font-bold",
  "leading-none", "bg-gradient-to-t", "from-black/50", "to-transparent", "h-10",
  "bottom-0", "top-[45%]", "flex", "flex-col", "p-3", "line-clamp-2",
  "text-[13.5px]", "leading-tight", "text-black", "mt-1", "text-[10.5px]",
  "leading-snug", "text-neutral-900/85", "mt-auto", "items-center",
  "justify-between", "border-t", "border-black/20", "pt-1.5", "gap-1",
  "size-[1em]", "text-red-800", "text-blue-800",
];

const escapeClass = (c) => c.replace(/[^a-zA-Z0-9_-]/g, (m) => "\\" + m);
const usedSelectors = used.map((c) => "." + escapeClass(c));

function selectorUsed(selector) {
  return usedSelectors.some((u) => selector.includes(u));
}

function filterUtilities(children) {
  const out = [];
  for (const node of children) {
    if (node.type === "rule") {
      if (node.selector.includes("wm-belt") || selectorUsed(node.selector)) out.push(node);
    } else if (node.type === "at") {
      const kids = filterUtilities(node.children);
      if (kids.length) out.push({ ...node, children: kids });
    } else if (node.type === "atraw") {
      if (node.prelude.includes("wm-belt")) out.push(node);
    } else {
      out.push(node);
    }
  }
  return out;
}

function serialize(nodes) {
  return nodes
    .map((node) => {
      if (node.type === "rule") return `${node.selector}{${node.body}}`;
      if (node.type === "statement") return node.raw;
      if (node.type === "atraw") return `${node.prelude}{${node.body}}`;
      if (node.type === "at") {
        const inner = serialize(node.type === "at" ? node.children : []);
        return `${node.prelude}{${inner}}`;
      }
      return "";
    })
    .join("");
}

const utilities = filterUtilities(layers.utilities.children);

// Tailwind emits custom CSS, @property rules and keyframes after the layer blocks.
const layerNodes = new Set(Object.values(layers));
const extras = [];
for (const node of nodes) {
  if (layerNodes.has(node)) continue;
  if (node.type === "rule" && (node.selector.includes("wm-belt") || selectorUsed(node.selector))) {
    extras.push(node);
  } else if (node.type === "atraw" && (node.prelude.includes("wm-belt") || node.prelude.startsWith("@property"))) {
    extras.push(node);
  } else if (node.type === "at") {
    const kids = filterUtilities(node.children).filter(
      (k) => (k.type === "rule" && k.selector.includes("wm-belt")) ||
        (k.type === "atraw" && k.prelude.includes("wm-belt"))
    );
    if (kids.length) extras.push({ ...node, children: kids });
  }
}

const fontFace = `
@font-face{font-family:Outfit;font-style:normal;font-weight:100 900;font-display:swap;src:url(assets/fonts/outfit-latin.woff2) format("woff2");unicode-range:U+??,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+304,U+308,U+329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:"Outfit Fallback";src:local(Arial);ascent-override:100.18%;descent-override:26.05%;line-gap-override:0.0%;size-adjust:99.82%}
@font-face{font-family:Inter;font-style:normal;font-weight:100 900;font-display:swap;src:url(assets/fonts/inter-latin.woff2) format("woff2");unicode-range:U+??,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+304,U+308,U+329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:"Inter Fallback";src:local(Arial);ascent-override:90.44%;descent-override:22.52%;line-gap-override:0.0%;size-adjust:107.12%}
`.trim();

const supplement = `
/* Page chrome used only by the demo, not part of the card itself. */
html {
  font-family: Inter, "Inter Fallback", sans-serif;
  --font-heading: "Outfit", "Outfit Fallback";
  --font-body: "Inter", "Inter Fallback";
}
body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: var(--color-background);
  color: var(--color-foreground);
  -webkit-font-smoothing: antialiased;
  font-family: Inter, "Inter Fallback", sans-serif;
}
.wm-belt-preview { width: min(100%, 24rem); padding: 3rem 1rem; }
`.trim();

const output = [
  "/* WikiMasters card styles — extracted from the site CSS */",
  fontFace,
  `@layer properties{${serialize(layers.properties.children)}}`,
  `@layer theme{${serialize(layers.theme.children)}}`,
  `@layer base{${serialize(layers.base.children)}}`,
  `@layer utilities{${serialize(utilities)}}`,
  serialize(extras),
  supplement,
  "",
].join("\n");

writeFileSync("card.css", output);
console.log("card.css:", output.length, "bytes; utilities:", utilities.length);
