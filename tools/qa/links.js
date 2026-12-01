// Crawl the preview: every internal href/src/srcset/hreflang/canonical target must exist (200). Console errors fail too.
const { chromium } = require("playwright");
const base = "http://localhost:4173/";
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext();
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  const seen = new Set(); const queue = ["index.html"]; const status = new Map(); let bad = 0, checked = 0;
  const head = async (u) => { if (status.has(u)) return status.get(u); const r = await ctx.request.get(u).catch(() => null); status.set(u, r ? r.status() : 0); return status.get(u); };
  while (queue.length) {
    const p = queue.shift(); if (seen.has(p)) continue; seen.add(p);
    const res = await page.goto(base + p, { waitUntil: "load" });
    if (!res || res.status() !== 200) { bad++; console.log("PAGE", p, res && res.status()); continue; }
    const refs = await page.evaluate(() => {
      const out = [];
      document.querySelectorAll("a[href], link[href], img[src], source[src], video[poster], script[src]").forEach((el) => {
        const v = el.getAttribute("href") || el.getAttribute("src") || el.getAttribute("poster");
        if (v) out.push(v);
      });
      document.querySelectorAll("img[srcset]").forEach((im) => im.getAttribute("srcset").split(",").forEach((c) => out.push(c.trim().split(" ")[0])));
      return out;
    });
    for (const r of refs) {
      if (/^(mailto:|tel:|#|javascript:)/.test(r)) continue;
      let u;
      try { u = new URL(r, base + p); } catch (e) { bad++; console.log("BAD URL", p, r); continue; }
      if (u.origin !== new URL(base).origin) {
        // external: hreflang/canonical point at the live domain, check that the path exists in the preview instead
        if (u.hostname === "aquashieldai.com") { const local = u.pathname.replace(/^\//, "") + (u.pathname.endsWith("/") ? "index.html" : ""); if (await head(base + local) !== 200) { bad++; console.log("HREFLANG/CANONICAL MISSING", p, u.pathname); } }
        continue;
      }
      let local = u.pathname.replace(/^\//, ""); if (local === "" || local.endsWith("/")) local += "index.html";
      checked++;
      const st = await head(base + local);
      if (st !== 200) { bad++; console.log("BROKEN", p, "->", r, st); }
      else if (local.endsWith(".html") && !seen.has(local)) queue.push(local);
    }
  }
  await b.close();
  console.log(`crawled ${seen.size} pages, ${checked} internal refs, ${status.size} distinct targets, broken: ${bad}, console errors: ${errors.length}`);
  errors.slice(0, 5).forEach((e) => console.log("  console:", e));
})();
