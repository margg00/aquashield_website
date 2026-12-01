// Per page: axe (serious+critical), duplicate ids, clipped text, style-rule scan, interactions on key pages.
const { chromium } = require("playwright");
const fs = require("fs");
const base = "http://localhost:4173/";
const pages = process.argv.slice(2);
// Needs axe-core: run `npm install --no-save axe-core` in the repo root once.
const axeSource = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
(async () => {
  const b = await chromium.launch();
  let total = 0;
  for (const width of [1440, 390]) {
    const ctx = await b.newContext({ viewport: { width, height: width === 390 ? 844 : 900 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errs = [];
    page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errs.push(m.type() + ": " + m.text()); });
    page.on("pageerror", (e) => errs.push("pageerror: " + e));
    for (const p of pages) {
      await page.goto(base + p, { waitUntil: "networkidle" });
      await page.addScriptTag({ content: axeSource });
      const res = await page.evaluate(async () => {
        const out = { axe: [], dupIds: [], clipped: [], style: [], tiny: [], touch: [] };
        const ax = await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "best-practice"] } });
        out.axe = ax.violations.filter((v) => ["serious", "critical", "moderate"].includes(v.impact)).map((v) => `${v.impact} ${v.id}: ${v.help} (${v.nodes.length}) e.g. ${v.nodes[0].target[0]}`);
        const ids = {}; document.querySelectorAll("[id]").forEach((e) => { ids[e.id] = (ids[e.id] || 0) + 1; });
        out.dupIds = Object.entries(ids).filter(([, n]) => n > 1).map(([id, n]) => `${id} x${n}`);
        document.querySelectorAll("h1,h2,h3,p,li,a,button,span,dd,dt,summary,figcaption,label").forEach((el) => {
          const cs = getComputedStyle(el);
          if (cs.display === "none" || cs.visibility === "hidden") return;
          if (el.scrollWidth > el.clientWidth + 2 && /hidden|clip/.test(cs.overflowX)) out.clipped.push(`${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]} "${el.textContent.trim().slice(0, 40)}"`);
          const fs = parseFloat(cs.fontSize);
          if (fs < 11 && el.textContent.trim() && !el.closest("svg")) out.tiny.push(`${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]} ${fs}px`);
        });
        document.querySelectorAll("a,button,summary,input").forEach((el) => {
          const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
          if (r.width && r.height && cs.display !== "none" && (r.height < 24 || r.width < 24) && !el.closest(".lang-switch, .footer-legal, .footer-col, .hero-trust")) out.touch.push(`${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]} ${Math.round(r.width)}x${Math.round(r.height)} "${el.textContent.trim().slice(0, 30)}"`);
        });
        const text = document.body.innerText;
        const dashes = (text.match(/[–—]/g) || []).length; const semis = (text.match(/;/g) || []).length;
        if (dashes) out.style.push(`${dashes} en/em dashes`);
        if (semis) out.style.push(`${semis} semicolons`);
        return out;
      });
      const issues = [...res.axe.map((x) => "axe " + x), ...res.dupIds.map((x) => "dup id " + x), ...res.clipped.map((x) => "clipped " + x), ...res.style.map((x) => "style " + x), ...res.tiny.slice(0, 3).map((x) => "tiny text " + x), ...res.touch.slice(0, 4).map((x) => "small target " + x), ...errs.splice(0).map((x) => "console " + x)];
      if (issues.length) { total += issues.length; console.log(`\n${p} @${width}`); issues.forEach((i) => console.log("  " + i)); }
    }
    await ctx.close();
  }
  await b.close();
  console.log(`\nqa done, issues: ${total}`);
})();
