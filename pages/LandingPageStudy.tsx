import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../components/PublicLayout';
import AnimatedSection from '../components/AnimatedSection';
import Seo from '../components/Seo';
import { useT, T } from '../i18n/react';
import { t, tp, formatNumber } from '../i18n/core';
import { SITE_URL } from '../config/seo';
import { STUDY, STUDY_CSV, STUDY_PATH, SegmentSummary, isStudyPublished } from '../config/research/study';

/**
 * `/research/landing-page-study-2026` — the launch asset (GTM part 14 §1C, DO-NEXT #13).
 *
 * THE PRODUCT IS THE INSTRUMENT; THE FINDINGS ARE THE NEWS. So the page leads with what
 * the scores are NOT — an AI opinion about a page at a point in time, not conversion data —
 * before a single number, and the method and its limits are on the page rather than in a
 * PDF nobody opens. Every percentage is printed with what it is a percentage of.
 *
 * IT NAMES NO COMPANY (part 14 §8.1). Nothing on this page, in the JSON behind it, or in the
 * CSV it links to can identify a page: scripts/study/aggregate.ts publishes counts and
 * category ids only, and scripts/study.test.ts fails the build if that ever changes.
 *
 * UNPUBLISHED UNTIL A PERSON SAYS SO. With `published` false the route renders a holding
 * page with noindex and is left out of the prerender and the sitemap.
 */

const pct = (n: number | null | undefined) => (n == null ? '—' : `${formatNumber(n)}%`);

/* One single-series histogram. Two of these side by side (small multiples) rather than one
   chart with two colours: the comparison is "where does each distribution sit", which two
   panels on a shared axis answer without a categorical palette to decode. */
const Histogram: React.FC<{ title: string; s: SegmentSummary; max: number }> = ({ title, s, max }) => {
  useT();
  const [hover, setHover] = useState<number | null>(null);
  return (
    <figure className="border border-gray-800 rounded-2xl p-6">
      <figcaption className="flex items-baseline justify-between mb-5">
        <span className="text-white font-bold">{title}</span>
        <span className="text-xs text-gray-400 tabular-nums">{t('n = {n} · median {median}', { n: s.n, median: s.median ?? '—' })}</span>
      </figcaption>
      <div className="relative h-40 flex items-end gap-[2px]" onMouseLeave={() => setHover(null)}>
        {s.buckets.map((b, i) => (
          <div
            key={b.from}
            className="flex-1 h-full flex items-end cursor-default"
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            tabIndex={0}
            role="img"
            aria-label={t('{from} to {to}: {pages}', { from: b.from, to: b.to, pages: tp('{n} page', '{n} pages', b.count) })}
          >
            <div
              className="w-full rounded-t-[4px] bg-[#FF0000]"
              style={{ height: `${max ? (b.count / max) * 88 : 0}%`, opacity: hover === null || hover === i ? 1 : 0.45 }}
            />
          </div>
        ))}
        {hover !== null && (
          <div className="absolute -top-2 left-0 right-0 text-center pointer-events-none">
            <span className="inline-block bg-[#1a1a1a] border border-gray-700 rounded-lg px-3 py-1 text-xs text-white tabular-nums">
              {t('Score {from}–{to}: {pages}', { from: s.buckets[hover].from, to: s.buckets[hover].to, pages: tp('{n} page', '{n} pages', s.buckets[hover].count) })}
            </span>
          </div>
        )}
      </div>
      <div className="flex justify-between text-[10px] text-gray-400 mt-2 tabular-nums border-t border-gray-800 pt-2">
        <span>0</span><span>50</span><span>100</span>
      </div>
    </figure>
  );
};

const HoldingPage: React.FC = () => {
  useT();
  return (
  <PublicLayout>
    <Seo
      title="Landing page study 2026 — in preparation"
      description="An AI audit of 100 landing pages, with method and anonymised data. Being prepared."
      path={STUDY_PATH}
      noindex
    />
    <AnimatedSection as="section" index={0} className="py-24 px-6 md:px-12 max-w-3xl mx-auto">
      <span className="text-sm font-bold text-[#FF0000] uppercase tracking-[0.2em] mb-6 block">{t('Research')}</span>
      <h1 className="text-4xl font-bold text-white mb-6 leading-tight">{t('The landing page study is being prepared')}</h1>
      <p className="text-gray-400 leading-relaxed mb-8">
        {t('We are auditing 100 landing pages and will publish the aggregate results here, with the full method, its limits, and the anonymised data. No company will be named.')}
      </p>
      <Link to="/tools/landing-page-score" className="text-[#FF0000] font-bold">{t('Score your own page in the meantime →')}</Link>
    </AnimatedSection>
  </PublicLayout>
  );
};

const LandingPageStudy: React.FC = () => {
  useT();
  if (!isStudyPublished()) return <HoldingPage />;
  const { method, all, africa, global, gap, groups } = STUDY as Required<typeof STUDY>;
  const histMax = Math.max(...africa.buckets.map((b) => b.count), ...global.buckets.map((b) => b.count), 1);
  const byId = (s: SegmentSummary) => Object.fromEntries(s.categories.map((c) => [c.id, c]));
  const af = byId(africa); const gl = byId(global);
  const top = all.categories.filter((c) => c.pages.num > 0);
  const title = t('We audited {n} landing pages. Here is what we found.', { n: method.audited });

  return (
    <PublicLayout>
      <Seo
        title="Landing page study 2026"
        description={t('An AI conversion audit of {n} landing pages — African startups and new indie SaaS — with the score distribution, the most-flagged blockers, the method and the anonymised data.', { n: method.audited })}
        path={STUDY_PATH}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Dataset',
          name: t('Landing page study 2026'),
          description: t('AI conversion-audit scores and blocker categories for {n} anonymised landing pages.', { n: method.audited }),
          url: `${SITE_URL}${STUDY_PATH}`,
          creator: { '@type': 'Organization', name: 'MarketBrain OS', url: SITE_URL },
          temporalCoverage: `${method.fetched_from}/${method.fetched_to}`,
          distribution: { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${SITE_URL}${STUDY_CSV}` },
        }}
      />

      <AnimatedSection as="section" index={0} className="py-24 px-6 md:px-12 max-w-4xl mx-auto">
        <span className="text-sm font-bold text-[#FF0000] uppercase tracking-[0.2em] mb-6 block">{t('Research · {month}', { month: method.fetched_to?.slice(0, 7) ?? '' })}</span>
        <h1 className="text-4xl md:text-5xl font-bold text-white mb-6 leading-tight">{title}</h1>

        {/* FIRST, BEFORE ANY NUMBER: what the numbers are not. */}
        <p className="text-sm text-gray-400 border border-gray-800 rounded-2xl px-5 py-4 mb-12">
          <strong className="text-gray-200">{t('Read this first:')}</strong>{' '}
          {t('an AI score is an opinion about a page at a point in time, not conversion data. We did not see anybody’s traffic or sales. Each page was read once, as text, and audited once by the same tool we sell — so this is also a demonstration of that tool, and we are not neutral about it.')}
        </p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-16">
          {[
            { k: t('Median score'), v: String(all.median ?? '—'), d: t('of {n} pages', { n: all.n }) },
            { k: t('Scored under 50'), v: pct(all.under50.pct), d: t('{num} of {den}', { num: all.under50.num, den: all.under50.den }) },
            /* Not "pages with a critical blocker": the audit always ranks 4-7 issues and nearly always
               marks one Critical, so that share is a property of the format, not a finding. */
            { k: t('Most-flagged blocker'), v: pct(top[0]?.pages.pct), d: top[0] ? t(top[0].label) : '—' },
            { k: t('Africa vs global, median'), v: gap.median == null ? '—' : `${gap.median > 0 ? '+' : ''}${gap.median}`, d: t('{a} vs {g} points', { a: africa.median ?? '—', g: global.median ?? '—' }) },
          ].map((card) => (
            <div key={card.k} className="border border-gray-800 rounded-2xl p-5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2">{card.k}</p>
              <p className="text-3xl font-bold text-white tabular-nums">{card.v}</p>
              <p className="text-xs text-gray-400 mt-1 tabular-nums">{card.d}</p>
            </div>
          ))}
        </div>

        <h2 className="text-2xl font-bold text-white mb-2">{t('How the scores fell')}</h2>
        <p className="text-gray-400 text-sm mb-6">{t('Pages per ten-point band, on the same scale for both groups.')}</p>
        <div className="grid md:grid-cols-2 gap-4 mb-16">
          <Histogram title={t('African startups')} s={africa} max={histMax} />
          <Histogram title={t('New indie SaaS (global)')} s={global} max={histMax} />
        </div>

        <h2 className="text-2xl font-bold text-white mb-2">{t('What the audits flagged most')}</h2>
        <p className="text-gray-400 text-sm mb-6">
          {t('Share of pages with at least one blocker in each category. A page with three pricing problems counts once.')}
        </p>
        <div className="overflow-x-auto mb-16 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF0000] rounded-sm" tabIndex={0} role="region" aria-label={t('Results table')}>
          <table className="w-full text-sm min-w-[560px]">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-widest text-gray-400 border-b border-gray-800">
                <th className="py-3 pr-4 font-bold">{t('Category')}</th>
                <th className="py-3 pr-4 font-bold w-[38%]">{t('All pages')}</th>
                <th className="py-3 pr-4 font-bold text-right">{t('Africa')}</th>
                <th className="py-3 font-bold text-right">{t('Global')}</th>
              </tr>
            </thead>
            <tbody>
              {top.map((c) => (
                <tr key={c.id} className="border-b border-gray-900">
                  <td className="py-3 pr-4 text-gray-200">{t(c.label)}</td>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-3" title={t('{num} of {den} pages', { num: c.pages.num, den: c.pages.den })}>
                      <div className="flex-1 h-2 bg-gray-900 rounded-full overflow-hidden">
                        <div className="h-full bg-[#FF0000] rounded-r-[4px]" style={{ width: `${c.pages.pct ?? 0}%` }} />
                      </div>
                      <span className="text-white tabular-nums w-12 text-right">{pct(c.pages.pct)}</span>
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-right text-gray-400 tabular-nums">{pct(af[c.id]?.pages.pct)}</td>
                  <td className="py-3 text-right text-gray-400 tabular-nums">{pct(gl[c.id]?.pages.pct)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {groups.length > 1 && (
          <>
            <h2 className="text-2xl font-bold text-white mb-2">{t('By country group')}</h2>
            <p className="text-gray-400 text-sm mb-6">
              {t('Countries with fewer than {n} audited pages are grouped, so that no row describes a single company.', { n: method.min_cell })}
            </p>
            <table className="w-full text-sm mb-16">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-widest text-gray-400 border-b border-gray-800">
                  <th className="py-3 pr-4 font-bold">{t('Group')}</th>
                  <th className="py-3 pr-4 font-bold text-right">{t('Pages')}</th>
                  <th className="py-3 font-bold text-right">{t('Median score')}</th>
                </tr>
              </thead>
              <tbody>
                {groups.map((g) => (
                  <tr key={g.group} className="border-b border-gray-900">
                    <td className="py-3 pr-4 text-gray-200">{t(g.group)}</td>
                    <td className="py-3 pr-4 text-right text-gray-400 tabular-nums">{g.n}</td>
                    <td className="py-3 text-right text-white tabular-nums">{g.median ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        <h2 className="text-2xl font-bold text-white mb-4">{t('Method')}</h2>
        <div className="space-y-4 text-gray-400 leading-relaxed mb-12">
          <p>
            <strong className="text-gray-200">{t('The sample.')}</strong>{' '}
            {t('{listed} pages chosen by us, not at random: African startups found through regional tech press and accelerator lists, and small independent software products that launched on public launch sites in the sixty days before the study. Venture-backed products and ones that existed well before their launch date were left out of the second group. {audited} could be audited; {total} could not — {unreadable} returned no readable text (usually because the page is drawn by JavaScript after it loads), {robots} asked crawlers not to read them and were skipped, {modelError} did not return a usable audit, and {thin} gave us fewer than {cutoff} characters of text. We drew that last line after seeing the results: those pages all scored very low, and their audits kept reporting a missing headline or call to action — what we would see if both were drawn by JavaScript and we never read them. With them included, the median score would be {withThin} rather than {median}. Pages that need JavaScript to show any copy are therefore missing, which is a bias, not a detail.', {
              listed: method.listed, audited: method.audited, total: method.excluded.total, unreadable: method.excluded.unreadable,
              robots: method.excluded.robots, modelError: method.excluded.model_error, thin: method.excluded.thin,
              cutoff: method.thin_cutoff, withThin: method.median_with_thin ?? '—', median: all.median ?? '—',
            })}
          </p>
          <p>
            <strong className="text-gray-200">{t('The audit.')}</strong>{' '}
            {t('Each page was fetched once between {from} and {to} and audited once by Conversion Doctor — the same prompt and fetcher the product runs, on the model the product used at the time ({model}). The product normally asks who the page is for and what it should make them do; nobody told us that for these pages, so the audit ran without an audience or a goal and judged each page as a first-time visitor would meet it. A single model run has variance: the same page audited twice can score a few points apart.', {
              from: method.fetched_from ?? '', to: method.fetched_to ?? '', model: method.audit_model,
            })}
          </p>
          <p>
            <strong className="text-gray-200">{t('The categories.')}</strong>{' '}
            {t('The audits describe blockers in their own words. Before any page was audited we fixed the list of categories below; a second model ({model}) then filed each blocker under exactly one of them, and could not add new ones. Every filing is kept with its reason.', { model: method.classify_model })}
          </p>
          <ul className="list-disc pl-6 space-y-1 text-sm">
            {all.categories.map((c) => <li key={c.id}>{t(c.label)}</li>)}
          </ul>
          <p>
            <strong className="text-gray-200">{t('Names.')}</strong>{' '}
            {t('No company is named, here or in the data. If you think your page is in the sample and want it removed, write to {email} and it will be taken out of the next revision.', { email: 'support@marketbrainos.app' })}
          </p>
        </div>

        <h2 className="text-2xl font-bold text-white mb-4">{t('Data')}</h2>
        <p className="text-gray-400 leading-relaxed mb-12">
          {t('One row per audited page: segment, country group, score, issue counts and its top three blocker categories.')}{' '}
          <a href={STUDY_CSV} className="text-[#FF0000] font-bold" download>{t('Download the CSV →')}</a>
        </p>

        <h2 className="text-2xl font-bold text-white mb-4">{t('Corrections')}</h2>
        <p className="text-gray-400 leading-relaxed mb-16">
          {t('None yet. If a finding is wrong we will say what was wrong and what changed, here, rather than quietly edit the numbers.')}
        </p>

        <div className="border border-gray-800 rounded-2xl p-8 text-center">
          <p className="text-white text-xl font-bold mb-2">{t('Run the same audit on your own page')}</p>
          <p className="text-gray-400 text-sm mb-6">{t('Free, no account: a score and the three biggest blockers.')}</p>
          <Link to="/tools/landing-page-score" className="inline-block bg-[#E00000] text-white font-bold px-6 py-3 rounded-xl">
            {t('Score my landing page')}
          </Link>
        </div>
      </AnimatedSection>
    </PublicLayout>
  );
};

export default LandingPageStudy;
