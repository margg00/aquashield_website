const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[1440, 900], [1280, 720], [390, 844]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    const errs = []; p.on("pageerror", (e) => errs.push(String(e).slice(0, 80)));
    await p.goto("http://localhost:4173/index.html", { waitUntil: "networkidle" });
    await p.mouse.move(w / 2, h / 2);
    let pinnedSteps = 0, topAtPin = null, drift = 0, maxP = 0, released = false, steps = 0;
    for (let i = 0; i < 90; i++) {
      await p.mouse.wheel(0, 120); await p.waitForTimeout(45); steps++;
      const r = await p.evaluate(() => { const band = document.querySelector(".problem-band"); const pin = document.querySelector("[data-pin]"); const pr = pin.getBoundingClientRect(); return { top: Math.round(band.getBoundingClientRect().top), on: pin.classList.contains("pin-on"), pinTop: Math.round(pr.top), pinBottom: Math.round(pr.bottom), val: document.querySelector(".problem-tile:nth-child(3) .stat-value").textContent, sw: document.documentElement.scrollWidth, iw: innerWidth }; });
      const inPin = r.on && r.pinTop <= 80 && r.pinBottom > h;
      if (inPin) { pinnedSteps++; if (topAtPin === null) topAtPin = r.top; drift = Math.max(drift, Math.abs(r.top - topAtPin)); }
      if (pinnedSteps && !inPin && r.pinBottom <= h) { released = true; console.log(`${w}x${h}: pinned for ${pinnedSteps} wheel steps, band top drift ${drift}px, released=true, third number at release "${r.val}", sideways scroll ${r.sw > r.iw}, errors ${errs.length}`); break; }
    }
    if (!released) console.log(`${w}x${h}: NOT RELEASED after ${steps} steps (pinnedSteps ${pinnedSteps})`);
    await p.close();
  }
  // tall auto-height iframe: page embedded at full height must not pin and must show the finished band
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.setContent('<body style="margin:0"><iframe id="f" src="http://localhost:4173/index.html" style="width:100%;height:6000px;border:0"></iframe></body>');
  await p.waitForTimeout(2500);
  const f = p.frames().find((x) => x.url().includes("index.html"));
  const r = await f.evaluate(() => ({ on: document.querySelector("[data-pin]").classList.contains("pin-on"), pinH: Math.round(document.querySelector("[data-pin]").getBoundingClientRect().height), bandH: Math.round(document.querySelector(".problem-band").getBoundingClientRect().height), docH: document.documentElement.scrollHeight }));
  console.log("tall iframe:", JSON.stringify(r));
  await b.close();
})();
