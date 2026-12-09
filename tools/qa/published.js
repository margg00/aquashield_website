#!/usr/bin/env node
// Checks _config.yml: internal notes and build inputs must be kept off the
// public site, and nothing the pages load may be on the exclude list.
// Run from the repository root: node tools/qa/published.js
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const root = path.resolve(__dirname, "..", "..");
const config = fs.readFileSync(path.join(root, "_config.yml"), "utf8");
const exclude = [];
let inList = false;
for (const line of config.split("\n")) {
  if (/^exclude:\s*$/.test(line)) { inList = true; continue; }
  if (inList && /^\S/.test(line)) inList = false;
  const m = inList && line.match(/^\s+-\s+"?([^"#]+?)"?\s*$/);
  if (m) exclude.push(m[1]);
}

function isExcluded(file) {
  const top = file.split("/")[0];
  return exclude.some(function (e) {
    if (e === "*.md") return !file.includes("/") && file.endsWith(".md");
    return e === file || e === top;
  });
}

const tracked = execSync("git ls-files", { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
  .split("\n").filter(Boolean);
const problems = [];

// 1. No Markdown file and no build input may be published.
const INTERNAL = /\.md$|^build\.js$|^(content|data|locales|src|tools)\//;
for (const f of tracked) {
  if (f.startsWith(".")) continue; // dot files and folders are never published
  if (INTERNAL.test(f) && !isExcluded(f)) problems.push("would be published: " + f);
}

// 2. Nothing a page loads may be excluded.
const pages = tracked.filter(function (f) { return f.endsWith(".html") && !isExcluded(f); });
const seen = new Set();
for (const p of pages) {
  const html = fs.readFileSync(path.join(root, p), "utf8");
  const re = /(?:src|href|poster)="\/([^"#?]*)/g;
  let m;
  while ((m = re.exec(html))) {
    const target = m[1];
    if (!target || target.startsWith("/") || seen.has(target)) continue;
    seen.add(target);
    if (isExcluded(target)) problems.push("page " + p + " loads an excluded file: /" + target);
  }
}

// 3. The files search engines and AI assistants need must stay public.
for (const f of ["robots.txt", "llms.txt", "sitemap.xml", "sitemap-en.xml", "sitemap-de.xml", "index.html", "script.js", "CNAME"]) {
  if (isExcluded(f)) problems.push("must stay public but is excluded: " + f);
}

problems.forEach(function (p) { console.log(p); });
console.log("exclude entries: " + exclude.length + ", pages checked: " + pages.length +
  ", files the pages load: " + seen.size + ", problems: " + problems.length);
process.exit(problems.length ? 1 : 0);
