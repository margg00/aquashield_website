const { chromium } = require("playwright");
const base = "http://localhost:4173/";
const pages = process.argv.slice(2);
(async () => {
  const browser = await chromium.launch();
  const urlStatus = new Map();
  const check = async (ctx, u) => {
    if (urlStatus.has(u)) return urlStatus.get(u);
    const r = await ctx.request.get(u).catch(() => null);
    const ok = r && r.ok() && (parseInt(r.headers()["content-length"] || "1", 10) > 0);
    urlStatus.set(u, ok ? "200" : (r ? String(r.status()) : "ERR"));
    return urlStatus.get(u);
  };
  let problems = 0, images = 0;
  for (const size of [390, 1440]) {
    const ctx = await browser.newContext({ viewport: { width: size, height: size === 390 ? 844 : 900 }, deviceScaleFactor: size === 390 ? 3 : 2 });
    const page = await ctx.newPage();
    for (const p of pages) {
      await page.goto(base + p, { waitUntil: "networkidle" });
      await page.evaluate(async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += 500) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 30)); } window.scrollTo(0, 0); });
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => { document.images.forEach ? null : null; Array.from(document.images).forEach((im) => { im.loading = "eager"; }); });
      await page.evaluate(() => Promise.race([
        Promise.all(Array.from(document.images).map((im) => im.complete ? Promise.resolve() : new Promise((r) => { im.addEventListener("load", r, { once: true }); im.addEventListener("error", r, { once: true }); }))),
        new Promise((r) => setTimeout(r, 6000))
      ]));
      const imgs = await page.evaluate(() => Array.from(document.images).map((im) => {
        const r = im.getBoundingClientRect(); const cs = getComputedStyle(im);
        return { src: im.currentSrc || im.src, alt: im.alt, complete: im.complete, nw: im.naturalWidth, w: Math.round(r.width), h: Math.round(r.height), visible: cs.display !== "none" && cs.visibility !== "hidden" && parseFloat(cs.opacity) > 0, srcset: im.srcset };
      }));
      const vids = await page.evaluate(() => Array.from(document.querySelectorAll("video")).map((v) => ({ poster: v.poster, sources: Array.from(v.querySelectorAll("source")).map((s) => s.src), w: Math.round(v.getBoundingClientRect().width) })));
      for (const im of imgs) {
        images++;
        const urls = [im.src].concat(im.srcset ? im.srcset.split(",").map((s) => new URL(s.trim().split(" ")[0], base + p).href) : []);
        const statuses = [];
        for (const u of urls) statuses.push(await check(ctx, u));
        const bad = !im.complete || im.nw === 0 || im.w === 0 || im.h === 0 || !im.visible || statuses.some((s) => s !== "200");
        if (bad) { problems++; console.log(`PROBLEM ${p}@${size}: ${im.src.replace(base, "")} alt="${im.alt}" complete=${im.complete} natural=${im.nw} box=${im.w}x${im.h} visible=${im.visible} http=${statuses.join("/")}`); }
      }
      for (const v of vids) {
        const st = [await check(ctx, v.poster)].concat(await Promise.all(v.sources.map((u) => check(ctx, u))));
        if (st.some((s) => s !== "200") || v.w === 0) { problems++; console.log(`PROBLEM ${p}@${size}: video poster/sources ${st.join("/")} box=${v.w}`); }
      }
    }
    await ctx.close();
  }
  await browser.close();
  console.log(`checked ${images} image placements on ${pages.length} pages at 2 sizes, ${urlStatus.size} distinct files, problems: ${problems}`);
})();
