import { readFileSync } from "node:fs";
const html = readFileSync("demo.html", "utf8");
const css = readFileSync("public/card.css", "utf8");
const classes = new Set();
for (const m of html.matchAll(/class="([^"]+)"/g)) m[1].split(/\s+/).forEach((c) => c && classes.add(c));
const esc = (c) => c.replace(/[^a-zA-Z0-9_-]/g, (m) => "\\" + m);
const missing = [...classes].filter(
  (c) => !css.includes("." + esc(c)) && !c.startsWith("lucide") && c !== "wm-belt-preview",
);
console.log("classes:", classes.size, "missing:", missing);
