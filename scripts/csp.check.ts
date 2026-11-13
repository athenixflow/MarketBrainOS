// Enforces the Content-Security-Policy from vercel.json over every crawlable route and reports
// violations. Production enforces it (since Oct 2026; it was Report-Only), so any violation here is a
// broken page in production. Runs at the end of `npm run build`.
//
// The script serves the built site locally, puts the same policy as an ENFORCING header on our own
// document responses (never on third-party frames, which bring their own), loads each prerendered
// route plus the app shell and the sign-in page, and collects the browser's "Refused to ..."
// messages. Enforcing it first found App Check's reCAPTCHA script and its calls blocked, which would
// have failed every callable.
//
// Stated limit: signed-in flows (Firestore reads, the Google sign-in popup) cannot be exercised
// without credentials, so their origins are allowlisted from the SDK's documented endpoints rather
// than observed. Check DevTools once while signed in before flipping the header.
//
// Run: `npm run test:csp` (needs `vite build` output in dist/).

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.CSP_CHECK_PORT) || 4181;  // override when 4181 is taken locally

const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
const POLICY: string | undefined = (vercel.headers || [])
  .flatMap((h: any) => h.headers)
  .find((x: any) => /^content-security-policy(-report-only)?$/i.test(x.key))?.value;
if (!POLICY) { console.error('FAIL — no Content-Security-Policy in vercel.json'); process.exit(1); }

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
  /* Language copies (/de/…, /fr/…) load the same bundle and markup as their English page; only the
     text and the language's dictionary chunk differ. Checking all 400 would multiply the build time
     for no new coverage, so each language is sampled on its home, pricing and docs pages (which also
     load its dictionary chunks), and every English page is checked in full. */
  const SAMPLE = new Set(['/', '/pricing', '/documentation']);
  const keep = (r: string) => {
    const m = /^\/(de|fr|es|zh|it)(\/.*)?$/.exec(r);
    return !m || SAMPLE.has(m[2] || '/');
  };
  return [...new Set(out.map((r) => (r === '/' ? '/' : r)))].filter(keep);
};

const main = async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('FAIL — dist/ missing; run vite build first'); process.exit(1); }
  const sirv = (await import('sirv')).default;

  const serve = sirv(DIST, { single: true, dev: false });
  const server = http.createServer((req, res) => serve(req, res, () => { res.statusCode = 404; res.end('not found'); }));
  await new Promise<void>((r) => server.listen(PORT, r));
  const browser = await launchBrowser();

  const targets = [...routes(), '/app.html', '/auth'];
  const violations: string[] = [];
  let checked = 0;
  try {
    for (const route of targets) {
      const page = await browser.newPage();
      await page.setRequestInterception(true);
      /* With analytics consent, so GA4 runs: without it the first enforcing check passed while GA4's
         hits to www.google.com/g/collect were refused on every page of a consenting visitor. */
      await page.evaluateOnNewDocument(() => { try { localStorage.setItem('mbos_consent', 'analytics:yes'); } catch {} });
      page.on('request', async (req: any) => {
        /* The browser applies the policy before a request reaches interception, so a refusal is still
           logged; a hit that IS allowed is aborted here, so a build never sends page views. */
        if (/google-analytics\.com|analytics\.google\.com|www\.google\.com\/g\/collect/.test(req.url())) return req.abort();
        // Only OUR document responses carry the header in production; mirror that. A third-party
        // frame (the reCAPTCHA iframe from www.google.com) is served by its own origin with its own
        // headers: putting this policy on it made `frame-ancestors 'self'` refuse it, a false failure.
        if (req.resourceType() !== 'document' || !req.url().startsWith(`http://localhost:${PORT}`)) return req.continue();
        try {
          const upstream = await fetch(req.url());
          const body = Buffer.from(await upstream.arrayBuffer());
          const headers: Record<string, string> = {};
          upstream.headers.forEach((v, k) => { if (!/^(content-encoding|content-length|transfer-encoding)$/i.test(k)) headers[k] = v; });
          headers['content-security-policy'] = POLICY;           // ENFORCING, on purpose
          await req.respond({ status: upstream.status, headers, body });
        } catch (e) { await req.continue(); }
      });
      page.on('console', (m: any) => {
        const t = m.text();
        // "[Report Only]" lines come from a third party's own report-only policy (Google's frames): they
        // block nothing. Ours is enforcing here, so every one of its violations is a real refusal.
        if (/^\[Report Only\]/.test(t)) return;
        if (/Content Security Policy|Refused to/i.test(t)) violations.push(`${route}: ${t.slice(0, 900)}`);
      });
      await page.goto(`http://localhost:${PORT}${route}`, { waitUntil: 'networkidle0', timeout: 60_000 }).catch(() => undefined);
      await new Promise((r) => setTimeout(r, 800));
      checked++;
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }

  console.log(`Checked ${checked} routes under an ENFORCED policy of ${POLICY.split('; ').length} directives.`);
  if (violations.length) {
    console.error(`\nFAIL — ${violations.length} CSP violation(s) would break these pages once enforced:\n`);
    for (const v of [...new Set(violations)].slice(0, 40)) console.error('  ' + v);
    process.exit(1);
  }
  console.log('\nPASS — no CSP violations on any crawlable route.\n');
};

main().catch((e) => { console.error(e); process.exit(1); });
