// Usage: node sweep.js <outDir> <sizesCsv> [--shots] page1 page2 ...   (pages relative to http://localhost:4173/)
const { chromium } = require("playwright");
const [outDir, sizesCsv, ...rest] = process.argv.slice(2);
const shots = rest.includes("--shots");
const pages = rest.filter((a) => !a.startsWith("--"));
(async () => {
  const b = await chromium.launch();
  let bad = 0;
  for (const size of sizesCsv.split(",").map(Number)) {
    const ctx = await b.newContext({ viewport: { width: size, height: 900 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 120)); });
    page.on("pageerror", (e) => errors.push(String(e).slice(0, 120)));
    for (const p of pages) {
      errors.length = 0;
      await page.goto("http://localhost:4173/" + p, { waitUntil: "networkidle" });
      await page.evaluate(async () => {
        document.querySelectorAll("[data-reveal]").forEach((e) => e.classList.add("is-visible"));
        document.querySelectorAll("img[loading=lazy]").forEach((i) => (i.loading = "eager"));
        for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(shots ? 2600 : 500);
      const r = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth, iw: window.innerWidth,
        imgs: [...document.images].filter((i) => !(i.complete && i.naturalWidth > 0)).map((i) => i.getAttribute("src")),
      }));
      const flags = [];
      if (r.sw > r.iw) flags.push(`OVERFLOW ${r.sw}>${r.iw}`);
      if (r.imgs.length) flags.push("BROKENIMG " + r.imgs.join(","));
      if (errors.length) flags.push("ERR " + errors.join(" | "));
      if (flags.length) { bad++; console.log(`${p || "/"} @${size}: ${flags.join(" ; ")}`); }
      if (shots) await page.screenshot({ path: `${outDir}/${(p || "home").replace(/index\.html$/, "").replace(/\/$/, "").replace(/\//g, "_") || "home"}@${size}.png`, fullPage: true });
    }
    await ctx.close();
  }
  await b.close();
  console.log(`sweep done, pages with flags: ${bad}`);
})();
