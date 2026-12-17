# AquaShield website: rules for Claude

Static site in English and German, served by GitHub Pages at aquashieldai.com.
Anything merged to `main` goes live within about a minute. The person you are working with
is Felix, who is not technical: plain words, no jargon, one next step at a time.
Read `HANDOVER.md` first (content rules, open items), then `EDITING_GUIDE.md` (where each
thing lives).

## How the site is built
Plain HTML, CSS and JavaScript with a small build script. No framework, no runtime
dependencies. Never edit the generated pages by hand.
- Sources: `src/` (templates, partials, drawings, page styles), `locales/*.json` (all copy,
  two languages), `content/blog/` (posts), `theme.css`, `styles.css`, `script.js`.
- `node build.js` writes the real pages into the repo root (`index.html`, `product/`, `de/`
  and so on). These generated pages are committed, because GitHub Pages serves them as
  they are. Change the source, run the build, commit sources and generated pages together.
- `node build.js --preview` writes a copy with relative links into `preview/` (not in git),
  for testing and screenshots.
- Change copy in both locale files, or the languages drift apart.

## Workflow (every time, in order)
1. `git fetch origin`. Until the rebuild is merged, work on `site/rebuild-2026-11-05`.
   After that, create a new branch `felix/<short-topic>` from `origin/main` for each task.
   Never commit to or push `main`. Never force-push.
2. Restate the request in 1-2 plain sentences. If anything is unclear (which section,
   exact wording, mobile vs desktop), ask one question before editing.
3. Make the smallest change that does the job. Touch only the requested section; no
   reformatting, renaming or cleanup elsewhere. Use Felix's wording exactly. Follow the
   content rules in `HANDOVER.md` section 3 (allowed numbers, no dashes or semicolons,
   nothing about how the sensor works inside).
4. Check before showing. Playwright must be available (`npm install --no-save playwright
   axe-core`, then `npx playwright install --only-shell chromium`). Build the preview, serve
   it with `cd preview && python3 -m http.server 4173`, then run:
   - `node tools/qa/sweep.js <screenshot-folder> 390,768,1024,1440 index.html product/ team/`
   - `node tools/qa/links.js`
   - `node tools/qa/qa.js index.html product/ real-estate/ insurance/ data-centers/ team/ blog/ book-a-call/ de/index.html`
   - `node tools/qa/boxes.js index.html product/ real-estate/ insurance/ data-centers/ team/ blog/ book-a-call/ de/index.html`
   - `node tools/qa/pinned.js`
   - `node tools/qa/published.js`. Internal notes and build inputs stay off the public site (`_config.yml`),
     and nothing a page loads is on that list.
   - `node tools/qa/imgcheck.js <pages>`. It needs the list of pages and checks nothing
     without one: `cd preview && find . -name "*.html" | sed 's|^\./||' | xargs node ../tools/qa/imgcheck.js`
   Look at screenshots at 1440px and 390px. Animated sections only play when scrolled into
   view, so scroll like a visitor first. Never say "looks good" without having looked.
5. Commit and push the branch after every finished round, with a clear message.
6. Summarize in plain English: what changed, what was checked, anything you're unsure about.
   Then STOP and ask whether he wants edits or wants to open the PR.
7. Open a PR into `main` ONLY after Felix clearly says yes. PR text: what and why in plain
   English, screenshots or preview link, files touched. Never merge, approve, or enable
   auto-merge. Marguerite reviews and merges.
8. Feedback goes on the same branch/PR as extra commits. No second PR for the same task.

## Tools that are not part of the build
- `tools/blog-covers.js` draws the blog covers. Run it by hand for one post id, with
  Playwright and Python Pillow available. See the comment at the top of the file.

## Do not touch unless Felix confirms Marguerite agreed
- `CNAME`, `.github/`, anything about the domain or hosting.
- `privacy-policy.html`, `terms.html` (legal text).
- The contact form and the "Book a demo" (Calendly) button.
- New claims about customers, results, certifications or backers. Only publish facts
  Felix states.

## Hygiene
- No new third-party scripts, trackers, fonts or libraries.
- Keep images small (prefer SVG) and add `alt` text to new images.
- Never put passwords, keys or private data in code or chat.
- If something fails (push refused, tool error), say what happened in one sentence and who
  to ask: Rithvik for tooling, Marguerite for GitHub access. Don't work around it.
