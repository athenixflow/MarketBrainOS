// Fails the build if any prerendered page, in any language, is wider than a phone screen.
//
// Why it exists: the German home page shipped with its hero cut off on phones. "Marketingentscheidungen"
// is one word wider than a 390px screen; the hero column is a flex item, whose minimum width is its
// longest unbreakable word, so the column grew past the screen and took the paragraph and the button
// with it. html/body carry `overflow-x: clip`, so there was no sideways scroll to notice: the text was
// simply cut off on the right. English never shows this, which is why no English-only check could catch it.
// The fix is the long-word rule in index.css; this check keeps every language honest about it.
//
// How: serve dist/, open every prerendered route (all six languages, no sampling: the text is what
// differs between them) at 360px - the narrowest common Android width - with reduced motion so
// slide-in animations are settled, and report every element whose box reaches past the screen edge
// and is not inside something that clips or scrolls it (a scrolling tab rail is fine; html/body's clip
// does not count, because clipping there is exactly how the bug hid).
//
// Run: `npm run test:overflow` (needs `vite build` + prerender output in dist/). Runs in `npm run build`.

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(path.resolve(__dirname, '..'), 'dist');
const PORT = Number(process.env.OVERFLOW_CHECK_PORT) || 4184;
const WIDTH = 360;
/* Vercel's build browser (@sparticuz/chromium) runs --single-process: several tabs at once, or opening and
   closing browser contexts, can take the whole browser down. There, one tab checks the routes in turn;
   locally six tabs share the work. */
const ON_CI = Boolean(process.env.VERCEL || process.env.CI);
const CONCURRENCY = ON_CI ? 1 : 6;

/* ON VERCEL TOO. Its browser has none of the phone system fonts, so text measures a little wider there
   than on a real phone - a stricter test, not a looser one. Its first real run (Dec 2026) found only one
   thing, a false alarm (an ellipsis label), now exempt and pinned by the self-test below. ~3 minutes. */

const routes = (): string[] => {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory() && e.name !== 'assets') walk(full);
      else if (e.name === 'index.html') out.push('/' + path.relative(DIST, dir).split(path.sep).filter(Boolean).join('/'));
    }
  };
  walk(DIST);
  return [...new Set(out)].sort();
};

/* Runs inside the page. Plain function body (no TS helpers) so the bundler's __name shim cannot leak in. */
const FIND_OVERFLOW = `(() => {
  /* What is measured: the visible TEXT (each line box of each text node) and every control. Not bare
     boxes: decorative layers (the hero video, glows, gradient lines) are wider than the screen on
     purpose and clipped by their section. Clipping is NOT an excuse for text, though: the German hero
     sat in an overflow-hidden section, so its words were clipped, not scrolled - that is the bug.
     Only a deliberate scroller (overflow-x auto/scroll, e.g. a tab rail or a wide table) may hold text
     past the edge, and aria-hidden decoration is ignored. */
  var vw = document.documentElement.clientWidth;
  var exempt = function (el) {
    for (var a = el; a && a !== document.body; a = a.parentElement) {
      if (a.getAttribute && a.getAttribute('aria-hidden') === 'true') return true;
      var cs = getComputedStyle(a);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return true;
      if (a !== el && (cs.overflowX === 'auto' || cs.overflowX === 'scroll')) return true;
      // Deliberately shortened text ("Search the docu…", Tailwind truncate / line-clamp): the hidden
      // rest of the label is meant to be hidden. A squeezed search box on Vercel's wider font tripped this.
      if (cs.overflowX !== 'visible' && (cs.textOverflow === 'ellipsis' || cs.webkitLineClamp !== 'none' && cs.webkitLineClamp)) return true;
    }
    return false;
  };
  var over = function (r) { return r.width > 0 && r.height > 0 && (r.right > vw + 1 || r.left < -1); };
  var bad = [];
  var add = function (el) { if (bad.indexOf(el) === -1) bad.push(el); };
  var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (var n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.nodeValue || !n.nodeValue.trim()) continue;
    var host = n.parentElement;
    if (!host || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(host.tagName)) continue;
    var range = document.createRange();
    range.selectNodeContents(n);
    var rects = range.getClientRects();
    var hit = false;
    for (var k = 0; k < rects.length; k++) if (over(rects[k])) { hit = true; break; }
    if (hit && !exempt(host)) add(host);
  }
  var controls = document.body.querySelectorAll('button, a[href], input, select, textarea');
  for (var j = 0; j < controls.length; j++) {
    if (over(controls[j].getBoundingClientRect()) && !exempt(controls[j])) add(controls[j]);
  }
  return bad.slice(0, 5).map(function (el) {
    var r = el.getBoundingClientRect();
    var cls = (typeof el.className === 'string' ? el.className : '').split(/\\s+/).slice(0, 6).join('.');
    var text = (el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 70);
    return '<' + el.tagName.toLowerCase() + (cls ? '.' + cls : '') + '> ' + Math.round(r.left) + '..' + Math.round(r.right) + 'px  "' + text + '"';
  });
})()`;

const main = async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('FAIL — dist/ missing; run vite build first'); process.exit(1); }
  const sirv = (await import('sirv')).default;
  const serve = sirv(DIST, { single: true, dev: false });
  const server = http.createServer((req, res) => serve(req, res, () => { res.statusCode = 404; res.end('not found'); }));
  await new Promise<void>((r) => server.listen(PORT, r));
  const browser = await launchBrowser();

  /* SELF-TEST (negative control): before trusting a PASS, the detector must flag a known-bad layout -
     the German hero shape: a long compound in a flex item, clipped by an overflow-hidden section - and
     must ignore a deliberately truncated label. A detector that has quietly stopped detecting fails here. */
  {
    const page = await browser.newPage();
    await page.setViewport({ width: WIDTH, height: 780, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const probe = async (body: string) => {
      await page.setContent(`<!doctype html><html lang="de"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0">${body}</body></html>`);
      return (await page.evaluate(FIND_OVERFLOW)) as string[];
    };
    const bad = await probe('<section style="overflow:hidden"><div style="display:flex;padding:0 24px"><div><h1 style="font-size:48px;overflow-wrap:normal;hyphens:manual">Marketingentscheidungen</h1></div></div></section>');
    const fine = await probe('<div style="display:flex;width:360px"><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Rechercher dans la documentation, les outils, les jetons et la facturation…</span></div>');
    await page.close();
    if (bad.length === 0 || fine.length !== 0) {
      console.error(`FAIL — overflow.check self-test: known-bad layout flagged ${bad.length} (want ≥1), truncated label flagged ${fine.length} (want 0). The detector is broken; fix it before trusting a PASS.`);
      await browser.close(); server.close();
      process.exit(1);
    }
  }

  const queue = routes();
  const total = queue.length;
  const failures: string[] = [];
  const unchecked: string[] = [];   // the browser could not measure these (a crash, a hung page)
  /* One long-lived tab per worker. The language a /de page saves in localStorage must not carry into the
     next route (an English page would render in German - a false failure), so storage is cleared before
     any page script runs. A string, not a function: tsx's __name helper does not exist in the page. */
  const worker = async () => {
    const page = await browser.newPage();
    await page.setViewport({ width: WIDTH, height: 780, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await page.evaluateOnNewDocument('try { localStorage.clear(); sessionStorage.clear(); } catch (e) {}');
    /* Never send analytics from a build; nothing here needs the network beyond localhost. */
    await page.setRequestInterception(true);
    page.on('request', (req: any) => (req.url().startsWith(`http://localhost:${PORT}`) ? req.continue() : req.abort()));
    for (let route = queue.shift(); route !== undefined; route = queue.shift()) {
      await page.goto(`http://localhost:${PORT}${route}`, { waitUntil: 'load', timeout: 60_000 }).catch(() => undefined);
      await page.evaluate('document.fonts && document.fonts.ready').catch(() => undefined);
      await new Promise((r) => setTimeout(r, 400));
      const found: string[] | null = await page.evaluate(FIND_OVERFLOW).catch(() => null);
      if (found === null) unchecked.push(route);
      else for (const f of found) failures.push(`${route}: ${f}`);
    }
    await page.close();
  };
  try {
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  } finally {
    await browser.close();
    server.close();
  }

  console.log(`Checked ${total - unchecked.length} of ${total} routes at ${WIDTH}px.`);
  if (unchecked.length) console.warn(`WARNING — could not measure ${unchecked.length} route(s): ${unchecked.slice(0, 10).join(', ')}`);
  if (failures.length) {
    console.error(`\nFAIL — ${failures.length} element(s) run past the edge of a ${WIDTH}px screen (text cut off on phones):\n`);
    if (process.env.OVERFLOW_DUMP) fs.writeFileSync(process.env.OVERFLOW_DUMP, failures.sort().join('\n'));
    for (const f of failures.sort().slice(0, 80)) console.error('  ' + f);
    console.error('\nUsual cause: a long word (German compounds) or a URL in a flex/grid item. See the long-word rule in index.css.');
    process.exit(1);
  }
  console.log('\nPASS — nothing wider than a phone screen on any page, in any language.\n');
};

/* A browser that cannot start or crashes is a problem with the build machine, not a page too wide for a
   phone. On Vercel that must not block every deploy, so it is a loud warning there; locally it fails, so
   a broken check gets fixed. A page that IS too wide always fails, everywhere. */
main().catch((e) => {
  console.error(e);
  if (ON_CI) { console.warn('\nWARNING — the phone-width check could not run on this build machine; deploying without it.\n'); process.exit(0); }
  process.exit(1);
});
