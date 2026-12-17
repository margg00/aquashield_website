// For every grid/flex container whose direct children are bordered boxes, report rows where siblings differ in width or height.
const { chromium } = require("playwright");
const base = "http://localhost:4173/";
const pages = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const sizes = (process.argv.find((a) => a.startsWith("--sizes=")) || "--sizes=1440,1024,768").split("=")[1].split(",").map(Number);
(async () => {
  const b = await chromium.launch();
  let issues = 0;
  for (const w of sizes) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 } });
    const page = await ctx.newPage();
    for (const p of pages) {
      await page.goto(base + p, { waitUntil: "networkidle" });
      await page.evaluate(() => document.querySelectorAll("[data-reveal]").forEach((e) => e.classList.add("is-visible")));
      await page.waitForTimeout(200);
      const report = await page.evaluate(() => {
        const out = [];
        const isBox = (el) => { const cs = getComputedStyle(el); return cs.borderTopWidth !== "0px" && cs.borderTopStyle !== "none" && el.getBoundingClientRect().width > 80; };
        document.querySelectorAll("*").forEach((c) => {
          const cs = getComputedStyle(c);
          if (!/grid|flex/.test(cs.display)) return;
          const kids = Array.from(c.children).filter((k) => k.getBoundingClientRect().height > 0);
          if (kids.length < 2 || !kids.every(isBox)) return;
          // group by row (same top within 2px)
          const rows = {};
          kids.forEach((k) => { const r = k.getBoundingClientRect(); const key = Math.round(r.top / 2); (rows[key] = rows[key] || []).push({ w: Math.round(r.width), h: Math.round(r.height), tag: k.tagName.toLowerCase() + (k.className ? "." + String(k.className).split(" ")[0] : "") }); });
          Object.values(rows).forEach((row) => {
            if (row.length < 2) return;
            const ws = new Set(row.map((x) => x.w)), hs = new Set(row.map((x) => x.h));
            if (ws.size > 1 || hs.size > 1) out.push({ container: c.tagName.toLowerCase() + (c.className ? "." + String(c.className).split(" ").slice(0, 2).join(".") : ""), row: row.map((x) => `${x.tag} ${x.w}x${x.h}`).join(" | ") });
          });
        });
        return out;
      });
      report.forEach((r) => { issues++; console.log(`${p}@${w} ${r.container}: ${r.row}`); });
    }
    await ctx.close();
  }
  await b.close();
  console.log(`box audit done, rows with unequal siblings: ${issues}`);
})();
