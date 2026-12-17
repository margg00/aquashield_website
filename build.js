#!/usr/bin/env node
/*
  AquaShield site builder. No dependencies. Run: node build.js

  Reads  locales/<lang>.json   (every string on the site)
         src/layout.html       (page shell)
         src/pages/*.html      (one template per page)
         src/partials/*.html   (shared pieces)
         content/blog/<lang>/*.md (blog posts)
  Writes the static pages into the repo root (en) and /de/.

  Template syntax
    {{path.to.string}}            escaped text
    {{{path.to.html}}}            raw HTML
    {{> partialName}}             include src/partials/partialName.html
    {{#each path}} ... {{/each}}  loop, inside use {{this}} or {{field}} and {{@index}}
    {{#if path}} ... {{/if}}      truthy test, {{#unless path}} ... {{/unless}} the inverse
*/

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = __dirname;
const PREVIEW = process.argv.includes("--preview");
const OUT = PREVIEW ? path.join(ROOT, "preview") : ROOT;
const SITE_URL = "https://aquashieldai.com";
const LANGS = ["en", "de"];
const DEFAULT_LANG = "en";

// Route table: page key -> slug per language. Empty string = language root.
const ROUTES = {
  home: { en: "", de: "" },
  product: { en: "product", de: "produkt" },
  "real-estate": { en: "real-estate", de: "immobilien" },
  insurance: { en: "insurance", de: "versicherungen" },
  "data-centers": { en: "data-centers", de: "rechenzentren" },
  team: { en: "team", de: "team" },
  blog: { en: "blog", de: "blog" },
  "book-a-call": { en: "book-a-call", de: "gespraech-buchen" },
  imprint: { en: "imprint", de: "impressum" },
  // Legal pages keep their .html addresses. The English ones are registered with the SMS provider under exactly these addresses.
  privacy: { en: "privacy-policy.html", de: "datenschutz.html" },
  terms: { en: "terms.html", de: "nutzungsbedingungen.html" },
  "404": { en: "404", de: "404" }
};

const LEGAL_PAGES = ["privacy", "terms"];

// --- Hidden for now ------------------------------------------------------
// Pages and blog segments listed here stay in the repository but are not built, not linked and not in the
// sitemap. Their finished pages are removed from the output on every build.
// To publish them again: empty both lists and run the build. Nothing else has to change.
// Data centers hidden on 14 December 2026 (Felix).
const HIDDEN_PAGES = ["data-centers", "blog"];
const HIDDEN_SEGMENTS = ["data-centers"];
// Topics in the company description (structured data) that belong to a hidden page.
const HIDDEN_TOPICS = HIDDEN_PAGES.includes("data-centers") ? [/liquid cooling/i, /flüssig/i] : [];
const isHidden = (key) => HIDDEN_PAGES.includes(key) || HIDDEN_SEGMENTS.includes(key);
// Text that only makes sense while a page is public is wrapped like this, on one line, in posts and in src/llms.txt:
//   <!--only:data-centers-->For liquid cooling, see ...<!--/only-->
// While the page is hidden the wrapped text is left out. Otherwise only the markers are removed.
function applyOnly(text) {
  return text.split("\n").map((line) => {
    const whole = line.match(/^\s*<!--only:([a-z-]+)-->(.*)<!--\/only-->\s*$/);
    if (whole) return isHidden(whole[1]) ? null : whole[2];
    const out = line.replace(/ ?<!--only:([a-z-]+)-->(.*?)<!--\/only-->/g, (m, key, inner) => (isHidden(key) ? "" : (m.startsWith(" ") ? " " : "") + inner));
    return /^<!--only:/.test(line) ? out.replace(/^ +/, "") : out;
  }).filter((line) => line !== null).join("\n");
}

const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const exists = (p) => fs.existsSync(path.join(ROOT, p));

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// [TO CONFIRM: ...] markers become visible amber chips in the draft.
function markConfirm(html) {
  return html.replace(/\[TO CONFIRM:?\s*([^\]]*)\]/g, (_, what) => `<mark class="to-confirm">To confirm${what ? ": " + what.trim() : ""}</mark>`);
}

function lookup(ctxStack, keyPath) {
  if (keyPath === ".") keyPath = "this";
  if (keyPath === "@index") {
    for (let i = ctxStack.length - 1; i >= 0; i--) {
      if (ctxStack[i] && typeof ctxStack[i] === "object" && "@index" in ctxStack[i]) return ctxStack[i]["@index"];
    }
    return undefined;
  }
  const parts = keyPath.split(".");
  for (let i = ctxStack.length - 1; i >= 0; i--) {
    let cur = ctxStack[i];
    let ok = true;
    for (const part of parts) {
      if (cur !== null && typeof cur === "object" && part in cur) cur = cur[part];
      else { ok = false; break; }
    }
    if (ok) return cur;
  }
  return undefined;
}

const partialCache = {};
function partial(name) {
  if (!partialCache[name]) partialCache[name] = read(`src/partials/${name}.html`);
  return partialCache[name];
}

function render(template, ctxStack, trace) {
  let out = "";
  let i = 0;
  const re = /\{\{(\{?)\s*(#each|#if|#unless|>)?\s*([^}\s]+)\s*\}?\}\}/g;
  let m;
  while ((m = re.exec(template)) !== null) {
    out += template.slice(i, m.index);
    const raw = m[1] === "{";
    const op = m[2];
    const key = m[3];
    if (op === ">") {
      out += render(partial(key), ctxStack, trace);
      i = re.lastIndex;
      continue;
    }
    if (op === "#each" || op === "#if" || op === "#unless") {
      const closeTag = op === "#each" ? "{{/each}}" : op === "#if" ? "{{/if}}" : "{{/unless}}";
      const openTagRe = op === "#each" ? /\{\{#each\s/g : op === "#if" ? /\{\{#if\s/g : /\{\{#unless\s/g;
      // find matching close, honouring nesting of the same block type
      let depth = 1;
      let pos = re.lastIndex;
      let bodyEnd = -1;
      while (depth > 0) {
        const nextClose = template.indexOf(closeTag, pos);
        if (nextClose === -1) throw new Error(`Unclosed ${op} ${key} in ${trace}`);
        openTagRe.lastIndex = pos;
        const nextOpen = openTagRe.exec(template);
        if (nextOpen && nextOpen.index < nextClose) {
          depth++;
          pos = nextOpen.index + 1;
        } else {
          depth--;
          if (depth === 0) bodyEnd = nextClose;
          pos = nextClose + closeTag.length;
        }
      }
      const body = template.slice(re.lastIndex, bodyEnd);
      const value = lookup(ctxStack, key);
      if (op === "#each") {
        if (Array.isArray(value)) {
          value.forEach((item, idx) => {
            const scoped = item !== null && typeof item === "object" && !Array.isArray(item)
              ? { ...item, this: item, "@index": idx }
              : { this: item, "@index": idx };
            out += render(body, ctxStack.concat([scoped]), trace);
          });
        }
      } else {
        const truthy = Array.isArray(value) ? value.length > 0 : Boolean(value);
        if ((op === "#if") === truthy) out += render(body, ctxStack, trace);
      }
      i = pos;
      re.lastIndex = pos;
      continue;
    }
    const value = lookup(ctxStack, key);
    if (value === undefined) {
      missing.add(`${trace}: ${key}`);
    } else if (value !== null) {
      out += raw ? String(value) : markConfirm(escapeHtml(value));
    }
    i = re.lastIndex;
  }
  out += template.slice(i);
  return out;
}

const missing = new Set();

// --- Minimal Markdown for blog posts -----------------------------------
function inlineMd(text) {
  return markConfirm(escapeHtml(text))
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
}

function markdownToHtml(md) {
  const lines = md.split(/\r?\n/);
  let html = "";
  let para = [];
  let list = null;
  const flushPara = () => {
    if (para.length) { html += `<p>${inlineMd(para.join(" "))}</p>\n`; para = []; }
  };
  const flushList = () => {
    if (list) { html += `<${list.type}>\n${list.items.map((t) => `<li>${inlineMd(t)}</li>`).join("\n")}\n</${list.type}>\n`; list = null; }
  };
  // pipe tables: a header row, a |---| row, then body rows
  let table = null;
  const cells = (row) => row.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
  const flushTable = () => {
    if (!table) return;
    const head = table.rows[0], body = table.rows.slice(1);
    html += `<div class="table-wrap" tabindex="0" role="region" aria-label="${escapeHtml(head.join(", "))}"><table>\n<thead><tr>${head.map((c) => `<th scope="col">${inlineMd(c)}</th>`).join("")}</tr></thead>\n<tbody>\n` +
      body.map((r) => `<tr>${r.map((c, i) => (i === 0 ? `<th scope="row">${inlineMd(c)}</th>` : `<td>${inlineMd(c)}</td>`)).join("")}</tr>`).join("\n") + `\n</tbody>\n</table></div>\n`;
    table = null;
  };
  for (const line of lines) {
    if (/^\|.*\|\s*$/.test(line)) {
      flushPara(); flushList();
      if (!table) table = { rows: [] };
      if (!/^\|[\s:|-]+\|\s*$/.test(line)) table.rows.push(cells(line));
      continue;
    }
    flushTable();
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    const ol = line.match(/^\d+\.\s+(.*)$/);
    const ul = line.match(/^[-*]\s+(.*)$/);
    if (h) {
      flushPara(); flushList();
      const level = h[1].length;
      html += `<h${level}>${inlineMd(h[2])}</h${level}>\n`;
    } else if (ol || ul) {
      flushPara();
      const type = ol ? "ol" : "ul";
      if (!list || list.type !== type) { flushList(); list = { type, items: [] }; }
      list.items.push((ol || ul)[1]);
    } else if (line.trim() === "") {
      flushPara(); flushList();
    } else {
      flushList();
      para.push(line.trim());
    }
  }
  flushPara(); flushList(); flushTable();
  return html;
}

function parseFrontMatter(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) return { meta: {}, body: src };
  const meta = {};
  m[1].split("\n").forEach((line) => {
    const idx = line.indexOf(":");
    if (idx > 0) meta[line.slice(0, idx).trim()] = line.slice(idx + 1).trim().replace(/^"|"$/g, "");
  });
  return { meta, body: m[2] };
}

// --- Hero building SVG lives in src/hero.js ---------------------------
const heroBuildingSvg = require("./src/hero.js");
const visuals = require("./src/visuals.js");

// Files in a src/ subfolder with the given extension, in filename order. Empty if the folder is missing.
function listDir(dir, ext) {
  if (!exists(dir)) return [];
  return fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith(ext)).sort();
}

// Page-specific SVG generators in src/visuals/*.js. Every exported function fooSvg(t)
// becomes {{{fooSvg}}} in templates. Explicit entries in the render context win.
const extraVisuals = listDir("src/visuals", ".js").map((f) => ({ file: f, mod: require(path.join(ROOT, "src", "visuals", f)) }));
function addExtraVisuals(ctx, t) {
  extraVisuals.forEach(({ file, mod }) => {
    Object.entries(mod).forEach(([name, fn]) => {
      if (typeof fn !== "function" || Object.prototype.hasOwnProperty.call(ctx, name)) return;
      try {
        ctx[name] = fn(t);
      } catch (err) {
        throw new Error(`src/visuals/${file}: ${name}(t) failed: ${err.message}`, { cause: err });
      }
    });
  });
  return ctx;
}

// --- Photo and video slots ---------------------------------------------
// Width and height of a WebP file, read from its header (VP8, VP8L or VP8X). null if unreadable.
function webpSize(file) {
  try {
    const b = fs.readFileSync(file);
    if (b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WEBP") return null;
    const kind = b.toString("ascii", 12, 16);
    if (kind === "VP8X") return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
    if (kind === "VP8 ") return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    if (kind === "VP8L") { const v = b.readUInt32LE(21); return { width: 1 + (v & 0x3fff), height: 1 + ((v >> 14) & 0x3fff) }; }
  } catch (err) { /* unreadable file: no size */ }
  return null;
}

// Field photos: every assets/img/field/NN-short-caption.webp, in file-name order. The caption comes from the
// file name: "01-test-bench.webp" becomes "Test bench". An empty or missing folder gives an empty list.
function fieldPhotos() {
  const dir = "assets/img/field";
  if (!exists(dir)) return [];
  return fs.readdirSync(path.join(ROOT, dir)).filter((f) => /^\d+-[a-z0-9-]+\.webp$/i.test(f)).sort().map((f) => {
    const words = f.replace(/\.webp$/i, "").replace(/^\d+-/, "").replace(/-/g, " ");
    const caption = words.charAt(0).toUpperCase() + words.slice(1);
    const size = webpSize(path.join(ROOT, dir, f)) || { width: 1200, height: 900 };
    return { src: `/${dir}/${f}`, caption, width: size.width, height: size.height };
  });
}

// --- JSON-LD -----------------------------------------------------------
// "Europe and the US", the same wording as on the pages.
// The launch video on YouTube (same id as data-yt in src/pages/home.html)
const VIDEO = { id: "v_sXY5t6ih8", name: "AquaShield Launch Video", uploadDate: "2026-12-08T00:39:56-08:00", duration: "PT45S" };
const AREA_SERVED = [{ "@type": "Place", name: "Europe" }, { "@type": "Country", name: "United States" }];

// Width and height of a PNG file, read from its header. null if unreadable.
function pngSize(file) {
  try {
    const b = fs.readFileSync(file);
    if (b.toString("ascii", 1, 4) !== "PNG") return null;
    return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  } catch (err) { /* unreadable file: no size */ }
  return null;
}

const ORG_ID = `${SITE_URL}/#organization`;
const LOGO = "assets/img/logo-mark.png";
const LINKEDIN = "https://www.linkedin.com/company/aquashieldai";
// The founders are the team entries whose role says so ("Co-Founder", "Mitgründer", "Mitgründerin").
const isFounder = (p) => /co-founder|mitgründer/i.test(p.role || "");
const personPhoto = (id) => (exists(`assets/img/team/people/${id}.webp`) ? `${SITE_URL}/assets/img/team/people/${id}.webp` : "");
// Breadcrumbs carry the menu label of a page, not its long title.
const CRUMB_LABEL = { privacy: (t) => t.footer.privacy, terms: (t) => t.footer.terms, product: (t) => t.nav.product, "real-estate": (t) => t.nav.realEstate, insurance: (t) => t.nav.insurance, "data-centers": (t) => t.nav.dataCenters, team: (t) => t.nav.team, blog: (t) => t.nav.blog, "book-a-call": (t) => t.nav.cta, imprint: (t) => t.footer.imprint };

function organizationLd(t, lang) {
  const teamUrl = SITE_URL + urlFor("team", lang);
  const logo = pngSize(path.join(ROOT, LOGO));
  return {
    "@type": "Organization",
    "@id": ORG_ID,
    name: "AquaShield",
    alternateName: "AquaShield AI",
    legalName: "AquaShield AI Inc.",
    url: SITE_URL + "/",
    logo: { "@type": "ImageObject", url: `${SITE_URL}/${LOGO}`, ...(logo || {}) },
    description: t.canonical,
    email: "founders@aquashieldai.com",
    founder: t.team.people.filter(isFounder).map((p) => ({ "@type": "Person", "@id": `${teamUrl}#${p.id}`, name: p.name, jobTitle: p.role, url: `${teamUrl}#${p.id}` })),
    contactPoint: { "@type": "ContactPoint", contactType: "sales", email: "founders@aquashieldai.com", availableLanguage: ["English", "German"] },
    sameAs: [LINKEDIN],
    address: [
      { "@type": "PostalAddress", streetAddress: "Technoparkstrasse 1", postalCode: "8005", addressLocality: lang === "de" ? "Zürich" : "Zurich", addressCountry: "CH" }
    ],
    areaServed: AREA_SERVED,
    knowsAbout: t.service.topics.filter((topic) => !HIDDEN_TOPICS.some((re) => re.test(topic)))
  };
}

function jsonLdFor(pageKey, t, lang, url, extra) {
  const graph = [organizationLd(t, lang)];
  const org = { "@id": ORG_ID };
  const pageMeta = t.pages[pageKey] || {};
  if (pageKey === "home") {
    // one site in two languages: both home pages describe the same WebSite node
    graph.push({ "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL + "/", name: "AquaShield", alternateName: "AquaShield AI", description: t.canonical, inLanguage: LANGS, publisher: org });
  }
  if (pageKey === "home" && t.home.portfolio.transcript) {
    // the launch video behind "Watch the video" on Home, with its spoken text
    graph.push({ "@type": "VideoObject", "@id": `${url}#video`, name: VIDEO.name, description: t.home.portfolio.videoDesc, thumbnailUrl: `https://i.ytimg.com/vi/${VIDEO.id}/maxresdefault.jpg`, uploadDate: VIDEO.uploadDate, duration: VIDEO.duration, embedUrl: `https://www.youtube-nocookie.com/embed/${VIDEO.id}`, url: `https://www.youtube.com/watch?v=${VIDEO.id}`, inLanguage: "en", transcript: t.home.portfolio.transcript.join(" "), publisher: org });
  }
  if (["home", "real-estate", "insurance", "data-centers"].includes(pageKey)) {
    // Home describes the service as a whole. A sector page names its own kind of service (its page title
    // without the brand) and its audience (the sector name from Home).
    const sector = pageKey === "home" ? null : (t.home.who.items.find((it) => it.key === pageKey) || {}).name;
    const serviceType = pageKey === "home" ? t.service.type : String(pageMeta.title || t.service.type).replace(/\s*\|\s*AquaShield$/, "");
    graph.push({ "@type": "Service", "@id": `${url}#service`, name: t.service.name, serviceType, description: t.canonical, provider: org, areaServed: AREA_SERVED, ...(sector ? { audience: { "@type": "BusinessAudience", audienceType: sector } } : {}), url });
  }
  if (pageKey !== "home" && pageKey !== "404") {
    const crumb = CRUMB_LABEL[pageKey] ? CRUMB_LABEL[pageKey](t) : pageMeta.title || "AquaShield";
    graph.push({ "@type": "BreadcrumbList", "@id": `${url}#breadcrumb`, itemListElement: [
      { "@type": "ListItem", position: 1, name: t.nav.home, item: `${SITE_URL}/${lang === DEFAULT_LANG ? "" : lang + "/"}` },
      { "@type": "ListItem", position: 2, name: crumb, item: url }
    ] });
  }
  if (extra && extra.faq && extra.faq.length) {
    graph.push({ "@type": "FAQPage", "@id": `${url}#faq`, name: extra.faqName || t.blog.faqTitle, url, inLanguage: lang, mainEntity: extra.faq.map((q) => ({ "@type": "Question", name: q.q, acceptedAnswer: { "@type": "Answer", text: q.a } })) });
  }
  if (extra && extra.people) {
    graph.push({ "@type": "AboutPage", "@id": `${url}#webpage`, url, name: pageMeta.title, description: pageMeta.description, inLanguage: lang, about: org });
    extra.people.forEach((p) => {
      const image = personPhoto(p.id);
      graph.push({ "@type": "Person", "@id": `${url}#${p.id}`, name: p.name, jobTitle: p.role, ...(p.line ? { description: p.line } : {}), url: `${url}#${p.id}`, ...(image ? { image } : {}), alumniOf: p.alumni, worksFor: org });
    });
  }
  if (extra && extra.blogPosts) {
    // the blog index lists every post of this language
    graph.push({ "@type": "Blog", "@id": `${url}#blog`, url, name: pageMeta.title, description: pageMeta.description, inLanguage: lang, publisher: org, blogPost: extra.blogPosts.map((p) => ({ "@type": "BlogPosting", "@id": `${p.url}#article`, headline: p.title, description: p.description, url: p.url, datePublished: p.date, dateModified: p.updated || p.date, author: { "@type": "Person", "@id": p.authorUrl, name: p.author, url: p.authorUrl }, ...(p.image ? { image: p.image } : {}) })) });
  }
  if (extra && extra.article) {
    const a = extra.article;
    const blogUrl = SITE_URL + urlFor("blog", lang);
    // A post's breadcrumb is Home > Blog > post, not Home > post.
    const crumbs = graph.find((g) => g["@type"] === "BreadcrumbList");
    if (crumbs) {
      crumbs.itemListElement = [
        crumbs.itemListElement[0],
        { "@type": "ListItem", position: 2, name: t.nav.blog, item: blogUrl },
        { "@type": "ListItem", position: 3, name: a.title, item: url }
      ];
    }
    const image = a.coverImages
      ? a.coverImages.map((im) => ({ "@type": "ImageObject", url: im.url, width: im.width, height: im.height }))
      : `${SITE_URL}/assets/img/og-default.png`;
    // The author is the same node as the person on the Team page. A post may set `keywords:` in its front matter.
    graph.push({ "@type": "Article", "@id": `${url}#article`, headline: a.title, description: a.description, datePublished: a.date, dateModified: a.updated || a.date, inLanguage: lang, articleSection: a.segmentLabel, ...(a.keywords ? { keywords: a.keywords } : {}), wordCount: a.words, author: { "@type": "Person", "@id": a.authorUrl, name: a.author, url: a.authorUrl, ...(a.authorRole ? { jobTitle: a.authorRole } : {}) }, publisher: org, isPartOf: { "@id": `${blogUrl}#blog` }, mainEntityOfPage: url, image });
  }
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
}

// --- Build -------------------------------------------------------------
function urlFor(pageKey, lang, slugOverride) {
  const slug = slugOverride !== undefined ? slugOverride : ROUTES[pageKey][lang];
  const prefix = lang === DEFAULT_LANG ? "" : `${lang}/`;
  if (pageKey === "404") return `/${prefix}404.html`;
  if (/\.html$/.test(slug)) return `/${prefix}${slug}`;
  return `/${prefix}${slug ? slug + "/" : ""}`;
}

function outPathFor(pageKey, lang, slugOverride) {
  const u = urlFor(pageKey, lang, slugOverride);
  if (u.endsWith(".html")) return u.slice(1);
  return `${u.slice(1)}index.html`;
}

function writeOut(rel, content) {
  const full = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
  written.push(rel);
}

// Preview mode: rewrite root-relative links to relative ones so the folder
// works from file://, a subfolder or a hosted preview. index.html is appended
// to folder links.
function relativize(html, outRel) {
  const depth = outRel.split("/").length - 1;
  const prefix = depth ? "../".repeat(depth) : "./";
  const rel = (p) => {
    let target = p;
    if (target === "" || target.endsWith("/")) target += "index.html";
    if (target.includes("/?")) target = target.replace("/?", "/index.html?");
    return prefix + target;
  };
  return html
    .replace(/(href|src|poster)="\/(?!\/)([^"]*)"/g, (_, attr, p) => `${attr}="${rel(p)}"`)
    // font files named in the inlined CSS
    .replace(/url\("\/(?!\/)([^"]*)"\)/g, (_, p) => `url("${rel(p)}")`)
    .replace(/srcset="([^"]*)"/g, (_, list) => `srcset="${list.split(",").map((c) => c.trim().replace(/^\/(?!\/)/, (m) => rel("").replace("index.html", ""))).join(", ")}"`);
}

function copyStatic() {
  const items = ["theme.css", "styles.css", "script.js", "favicon.png", "favicon.ico", "favicon-32.png", "apple-touch-icon.png", "robots.txt", "assets/img", "assets/video", "assets/fonts", "logos", "animations"];
  items.forEach((item) => {
    const from = path.join(ROOT, item);
    if (!fs.existsSync(from)) return;
    const to = path.join(OUT, item);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.cpSync(from, to, { recursive: true });
  });
}

function pascal(key) {
  return key.replace(/(^|-)([a-z])/g, (_, __, c) => c.toUpperCase());
}

// Team and advisor cards: initials, plus a photo when assets/img/team/people/<id>.webp exists.
function withAvatar(p) {
  return { ...p, initials: initials(p.name), photo: fs.existsSync(path.join(ROOT, "assets", "img", "team", "people", `${p.id}.webp`)) };
}

function initials(name) {
  return name.split(/\s+/).map((n) => n[0]).join("").slice(0, 2).toUpperCase();
}

function formatDate(iso, lang) {
  if (!iso) return "";
  const d = new Date(iso + "T00:00:00Z");
  return new Intl.DateTimeFormat(lang === "de" ? "de-DE" : "en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(d);
}

const written = [];
const sitemapEntries = {};

// --- Blog covers -------------------------------------------------------
// Covers live in assets/img/blog/<cover>.webp (1600x900), <cover>-800.webp and
// <cover>-og.jpg (1200x630), made by tools/blog-covers.js. A translation uses the
// cover of the English post with the same id unless its front matter sets `cover`.
const COVER_DIR = "/assets/img/blog/";
function attachCovers(posts) {
  const enById = {};
  (posts[DEFAULT_LANG] || []).forEach((p) => { enById[p.id] = p.slug; });
  Object.values(posts).forEach((list) => list.forEach((p) => {
    const name = p.cover || enById[p.id] || p.slug;
    if (!exists(`assets/img/blog/${name}.webp`)) return;
    p.cover = {
      src: `${COVER_DIR}${name}.webp`,
      src800: `${COVER_DIR}${name}-800.webp`,
      og: `${COVER_DIR}${name}-og.jpg`,
      alt: p.coverAlt || p.title
    };
    p.coverImages = [
      { url: SITE_URL + p.cover.og, width: 1200, height: 630 },
      { url: SITE_URL + p.cover.src, width: 1600, height: 900 }
    ];
  }));
}

// A hyphen inside a word ("Clamp-on") becomes a no-break hyphen so titles wrap whole words.
function displayTitle(title) {
  return title.replace(/(\p{L})-(?=\p{L})/gu, "$1\u2011");
}

function readingMinutes(words) {
  return Math.max(1, Math.round(words / 220));
}

// Pages without their own cover: size and Twitter copy of the default share image.
function defaultHeadMeta(html) {
  return html.replace(/<meta property="og:image" content="([^"]*)">/, (tag, src) => [
    tag,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:image" content="${src}">`
  ].join("\n  "));
}

// Per-post head tags: the layout carries the site defaults, posts swap in their own.
function postHeadMeta(html, post) {
  if (!post.cover) return html;
  const abs = (p) => SITE_URL + p;
  const alt = escapeHtml(post.cover.alt);
  const tags = [
    `<meta property="og:image" content="${abs(post.cover.og)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${alt}">`,
    `<meta property="article:published_time" content="${post.dateIso}">`,
    `<meta property="article:modified_time" content="${post.updatedIso}">`,
    `<meta name="twitter:image" content="${abs(post.cover.og)}">`,
    `<meta name="twitter:image:alt" content="${alt}">`
  ].join("\n  ");
  return html
    .replace('<meta property="og:type" content="website">', '<meta property="og:type" content="article">')
    .replace(/<meta property="og:image" content="[^"]*">/, tags);
}

// Output folders of hidden pages and posts, removed at the end of the build.
const hiddenOutputs = [];

function loadPosts(lang) {
  const dir = path.join(ROOT, "content", "blog", lang);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith(".md")).map((f) => {
    const parsed = parseFrontMatter(fs.readFileSync(path.join(dir, f), "utf8"));
    const meta = parsed.meta;
    const body = applyOnly(parsed.body);
    const slug = meta.slug || f.replace(/\.md$/, "");
    if (HIDDEN_SEGMENTS.includes(meta.segment)) { hiddenOutputs.push(`${lang === DEFAULT_LANG ? "" : lang + "/"}${ROUTES.blog[lang]}/${slug}`); return null; }
    const html = markdownToHtml(body);
    const faq = [];
    for (let i = 1; i <= 5; i++) {
      if (meta[`faq${i}q`]) faq.push({ q: meta[`faq${i}q`], a: meta[`faq${i}a`] });
    }
    return { ...meta, slug, html, faq, words: body.split(/\s+/).length };
  }).filter(Boolean).sort((a, b) =>
    // Newest first. Posts of the same day follow their "order" number, then the address,
    // so the list comes out the same on every build.
    String(b.date).localeCompare(String(a.date)) ||
    (parseInt(a.order, 10) || 999) - (parseInt(b.order, 10) || 999) ||
    String(a.slug).localeCompare(String(b.slug)));
}

// --- Links between pages and posts -------------------------------------
// The guide post that every main page and most posts link to.
const GUIDE_ID = "methods-compared";

// "Read more" row on the main pages: post ids per page, in the order shown. This is the one place to change them.
// The row shows the posts of the page's own language. An id without a post in that language is left out.
const READ_MORE = {
  home: [GUIDE_ID, "non-invasive", "digital-twin"],
  product: [GUIDE_ID, "integrations", "riser-level"],
  "real-estate": ["apartment-checklist", "business-case", GUIDE_ID],
  insurance: ["reduce-claims", "claim-cost", "insurer-data"],
  "data-centers": ["liquid-cooling", "cable-vs-flow", GUIDE_ID]
};

// Related posts under a post, from the list of the same language (newest first). Order of choice:
// 1. posts of the same segment: the guide first if it is one of them, then the next older ones in turn,
//    starting over at the newest, so every post of a segment is linked from its neighbours,
// 2. the guide, 3. the newest other posts. A post never links to itself.
function relatedPosts(post, list, count = 3) {
  const picked = [];
  const add = (p) => { if (p && p.id !== post.id && !picked.includes(p) && picked.length < count) picked.push(p); };
  const segment = list.filter((p) => p.segment === post.segment);
  const at = segment.findIndex((p) => p.id === post.id);
  add(segment.find((p) => p.id === GUIDE_ID));
  for (let k = 1; k < segment.length; k++) add(segment[(at + k) % segment.length]);
  add(list.find((p) => p.id === GUIDE_ID));
  list.forEach(add);
  return picked;
}

// --- Sitemap dates for the main pages ----------------------------------
// The day a main page last changed: the last git commit date of the files it is built from (its template,
// the partials it includes, the layout, the copy of its language, and the posts where the page lists them).
// If one of these files has changes that are not committed yet, the page is changing now and gets today's date.
// Without git (or without history for the files) the page gets no date.
const lastmodCache = {};
function git(args) {
  return execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
}
function partialsOf(file, seen = new Set()) {
  if (seen.has(file) || !exists(file)) return seen;
  seen.add(file);
  for (const m of read(file).matchAll(/\{\{>\s*([^}\s]+)\s*\}\}/g)) partialsOf(`src/partials/${m[1]}.html`, seen);
  return seen;
}
function pageLastmod(pageKey, lang) {
  const files = [...partialsOf(`src/pages/${pageKey}.html`), ...partialsOf("src/layout.html"), `locales/${lang}.json`];
  if (pageKey === "blog" || READ_MORE[pageKey]) files.push(`content/blog/${lang}`);
  if (LEGAL_PAGES.includes(pageKey)) files.push(`content/legal/${lang}/${pageKey}.md`);
  const key = files.join("|");
  if (!(key in lastmodCache)) {
    try {
      const d = new Date();
      const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      lastmodCache[key] = git(["status", "--porcelain", "--", ...files]) ? today : git(["log", "-1", "--format=%cs", "--", ...files]);
    } catch (err) { lastmodCache[key] = ""; }
  }
  return /^\d{4}-\d{2}-\d{2}$/.test(lastmodCache[key]) ? lastmodCache[key] : "";
}

// theme.css and styles.css are inlined into every page so nothing render-blocking
// is fetched. Comments and runs of whitespace are stripped. Page-specific files in
// src/css/*.css are appended after styles.css in filename order.
function inlineCss() {
  const extra = listDir("src/css", ".css").map((f) => "\n" + read(`src/css/${f}`)).join("");
  return (read("theme.css") + "\n" + read("styles.css") + extra)
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s*\n\s*/g, "\n")
    .replace(/\n+/g, "\n")
    .replace(/:\s+/g, ":")
    .replace(/\s*([{};,>])\s*/g, "$1")
    .trim();
}

function build() {
  const layout = read("src/layout.html");
  const css = inlineCss();
  const partners = JSON.parse(read("data/partners.json")).groups;
  const locales = {};
  LANGS.forEach((l) => { if (exists(`locales/${l}.json`)) locales[l] = JSON.parse(read(`locales/${l}.json`)); });
  const langsBuilt = Object.keys(locales);
  const posts = {};
  langsBuilt.forEach((l) => {
    posts[l] = loadPosts(l);
    // Blog archived (HIDDEN_PAGES has "blog"): the posts stay in content/blog, but none is built, listed or linked.
    if (HIDDEN_PAGES.includes("blog")) {
      posts[l].forEach((p) => hiddenOutputs.push(`${l === DEFAULT_LANG ? "" : l + "/"}${ROUTES.blog[l]}/${p.slug}`));
      posts[l] = [];
    }
  });
  attachCovers(posts);

  const pageFiles = fs.readdirSync(path.join(ROOT, "src", "pages")).filter((f) => f.endsWith(".html"));
  // The launch video section renders only when assets/video/launch.mp4 exists. Field photos likewise.
  const media = { video: exists("assets/video/launch.mp4"), field: fieldPhotos() };

  langsBuilt.forEach((lang) => {
    const t = locales[lang];
    const base = {
      ...t,
      lang,
      base: "/",
      inlineCss: css,
      site: { url: SITE_URL, year: new Date().getFullYear(), buildDate: new Date().toISOString().slice(0, 10) },
      root: lang === DEFAULT_LANG ? "/" : `/${lang}/`,
      urls: Object.fromEntries(Object.keys(ROUTES).map((k) => [k, urlFor(k, lang)])),
      // {{#if show.dataCenters}} in the templates: false while the page is hidden (HIDDEN_PAGES)
      show: Object.fromEntries(Object.keys(ROUTES).map((k) => [camel(k), !HIDDEN_PAGES.includes(k)])),
      heroBuilding: heroBuildingSvg(t),
      twinSvg: heroBuildingSvg(t, { twin: true }),
      installSvg: visuals.installSvg(t),
      installSvgCompact: visuals.installSvg(t, { compact: true }),
      rackSvg: visuals.rackSvg(t),
      mlSvg: visuals.mlSvg(t),
      severitySvg: visuals.severitySvg(t),
      portfolioSvg: visuals.portfolioSvg(t),
      productHeroSvg: visuals.productHeroSvg(t),
      posts: posts[lang].map((p, i) => ({ ...p, url: urlFor("blog", lang) + p.slug + "/", date: formatDate(p.date, lang), dateIso: p.date, updated: p.updated && p.updated !== p.date ? formatDate(p.updated, lang) : "", updatedIso: p.updated || p.date, displayTitle: displayTitle(p.title, lang), authorRole: ((t.team.people || []).find((q) => q.id === p.authorId) || {}).role || "", minutes: readingMinutes(p.words), featured: i === 0, eager: i < 2 })),
      logoGroups: partners.map((g) => ({ key: g.key, label: t.logos[g.key], items: g.items.map((it) => ({ ...it, name: t.logos[it.key] || it.name })) })),
      team: { ...t.team, people: t.team.people.map(withAvatar), advisors: (t.team.advisors || []).map(withAvatar) },
      media
    };
    addExtraVisuals(base, t);

    const CTA_KEY = { "real-estate": "realEstate", insurance: "insurance", "data-centers": "dataCenters" };

    const renderPage = (pageKey, templateName, pageVars, extraLd, slugOverride) => {
      const url = SITE_URL + urlFor(pageKey, lang, slugOverride);
      const altLangs = pageVars.altLangs || langsBuilt;
      const alternates = langsBuilt.filter((l) => altLangs.includes(l)).map((l) => {
        const slug = slugOverride !== undefined ? (pageVars.altSlugs ? pageVars.altSlugs[l] : slugOverride) : undefined;
        const u = urlFor(pageKey, l, slug);
        return { lang: l, code: l.toUpperCase(), url: SITE_URL + u, href: u, name: locales[l].meta.langName, current: l === lang };
      });
      const pageMeta = t.pages[pageKey] || {};
      const ctaKey = CTA_KEY[pageKey] || "home";
      const section = t[camel(pageKey)] || {};
      const xDefault = (pageVars.altLangs && !pageVars.altLangs.includes(DEFAULT_LANG)) ? url : SITE_URL + urlFor(pageKey, DEFAULT_LANG, slugOverride !== undefined && pageVars.altSlugs ? pageVars.altSlugs[DEFAULT_LANG] : slugOverride);
      const ctx = {
        ...base,
        page: {
          key: pageKey,
          url,
          ...pageMeta,
          ctaLine: (t.cta.closing && t.cta.closing[ctaKey]) || t.cta[ctaKey],
          ctaTitle: t.cta.titles[ctaKey],
          ctaQuery: ctaKey === "home" ? "" : `?for=${pageKey}`,
          faqTitle: section.faqTitle || "",
          faq: section.faq || [],
          readMore: (READ_MORE[pageKey] || []).map((id) => base.posts.find((q) => q.id === id)).filter(Boolean),
          ["is" + pascal(pageKey)]: true,
          ...pageVars
        },
        alternates,
        xDefault,
        jsonLd: jsonLdFor(pageKey, t, lang, url, extraLd)
      };
      const trace = `${lang}/${pageKey}${slugOverride ? "/" + slugOverride : ""}`;
      const content = render(read(`src/pages/${templateName}.html`), [ctx], trace);
      let html = render(layout, [{ ...ctx, content }], trace);
      html = pageVars.isPost && pageVars.post.cover ? postHeadMeta(html, pageVars.post) : defaultHeadMeta(html);
      const outRel = outPathFor(pageKey, lang, slugOverride);
      if (PREVIEW) html = relativize(html, outRel);
      writeOut(outRel, html);
      if (pageKey !== "404") {
        sitemapEntries[lang] = sitemapEntries[lang] || [];
        sitemapEntries[lang].push({ url, alternates, xDefault, lastmod: pageVars.isPost ? String(pageVars.post.updatedIso || pageVars.post.dateIso || "").slice(0, 10) : pageLastmod(pageKey, lang), image: pageVars.isPost && pageVars.post.cover ? SITE_URL + pageVars.post.cover.src : "" });
      }
    };

    pageFiles.forEach((file) => {
      const key = file.replace(/\.html$/, "");
      if (key === "blog-post") return;
      if (!ROUTES[key]) throw new Error(`No route for page ${key}`);
      if (HIDDEN_PAGES.includes(key)) { hiddenOutputs.push(urlFor(key, lang).replace(/^\/|\/$/g, "")); return; }
      const extra = {};
      if (t[camel(key)] && t[camel(key)].faq) { extra.faq = t[camel(key)].faq; extra.faqName = t[camel(key)].faqTitle; }
      if (key === "team") extra.people = t.team.people;
      if (key === "blog") extra.blogPosts = base.posts.map((p) => ({ title: p.title, description: p.description, url: SITE_URL + p.url, date: p.dateIso, updated: p.updatedIso, author: p.author, authorUrl: SITE_URL + urlFor("team", lang) + "#" + p.authorId, image: p.cover ? SITE_URL + p.cover.og : "" }));
      // Legal pages: the text lives in content/legal/<lang>/<key>.md
      const vars = {};
      if (LEGAL_PAGES.includes(key)) {
        const { meta, body } = parseFrontMatter(read(`content/legal/${lang}/${key}.md`));
        Object.assign(vars, { title: meta.metaTitle, description: meta.description, legalTitle: meta.title, legalUpdated: meta.updatedLabel, legalHtml: markdownToHtml(body) });
      }
      renderPage(key, key, vars, extra);
    });

    // blog posts
    posts[lang].forEach((post) => {
      const altSlugs = {};
      const altLangs = [];
      langsBuilt.forEach((l) => {
        const match = posts[l].find((p) => p.id === post.id);
        if (match) { altSlugs[l] = `${ROUTES.blog[l]}/${match.slug}`; altLangs.push(l); }
      });
      const postView = base.posts.find((p) => p.slug === post.slug);
      renderPage("blog", "blog-post", { post: postView, title: post.metaTitle || post.title, description: post.metaDescription || post.description, altSlugs, altLangs, isPost: true, faq: [], related: relatedPosts(postView, base.posts) }, { faq: post.faq, faqName: `${t.blog.faqTitle}: ${post.title}`, article: { ...post, authorUrl: SITE_URL + urlFor("team", lang) + "#" + post.authorId, authorRole: postView.authorRole } }, altSlugs[lang]);
    });
  });

  // llms.txt: the hand-written part in src/llms.txt plus the list of English posts, newest first
  if (posts[DEFAULT_LANG] && fs.existsSync(path.join(ROOT, "src", "llms.txt"))) {
    const list = posts[DEFAULT_LANG].slice().sort((a, b) => String(b.date).localeCompare(String(a.date)))
      .map((p) => `- [${p.title}](${SITE_URL}${urlFor("blog", DEFAULT_LANG, `${ROUTES.blog[DEFAULT_LANG]}/${p.slug}`)}): ${p.description}`).join("\n");
    writeOut("llms.txt", applyOnly(read("src/llms.txt")).replace("{{posts}}", list));
  }

  // sitemaps
  const sitemapIndex = langsBuilt.map((l) => `  <sitemap><loc>${SITE_URL}/sitemap-${l}.xml</loc></sitemap>`).join("\n");
  writeOut("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapIndex}\n</sitemapindex>\n`);
  langsBuilt.forEach((l) => {
    const urls = (sitemapEntries[l] || []).map((e) => {
      const alts = e.alternates.map((a) => `    <xhtml:link rel="alternate" hreflang="${a.lang}" href="${a.url}"/>`).concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${e.xDefault}"/>`).join("\n");
      const img = e.image ? `\n    <image:image><image:loc>${e.image}</image:loc></image:image>` : "";
      const mod = e.lastmod ? `\n    <lastmod>${e.lastmod}</lastmod>` : "";
      return `  <url>\n    <loc>${e.url}</loc>${mod}\n${alts}${img}\n  </url>`;
    }).join("\n");
    writeOut(`sitemap-${l}.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls}\n</urlset>\n`);
  });

  // Hidden pages and posts: take their finished pages out of the output, so nothing stale stays published.
  hiddenOutputs.filter(Boolean).forEach((rel) => {
    const file = path.join(OUT, rel, "index.html");
    if (fs.existsSync(file)) { fs.rmSync(file); if (!fs.readdirSync(path.dirname(file)).length) fs.rmdirSync(path.dirname(file)); }
  });

  if (PREVIEW) copyStatic();
  if (missing.size) {
    console.warn("Missing strings:\n  " + Array.from(missing).join("\n  "));
  }
  console.log(`Built ${written.length} files for ${langsBuilt.join(", ")}${PREVIEW ? " into preview/" : ""}.`);
}

function camel(key) {
  return key.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
}

build();
