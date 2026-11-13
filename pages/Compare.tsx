import React from 'react';
import { Link, useParams } from 'react-router-dom';
import PublicLayout from '../components/PublicLayout';
import AnimatedSection from '../components/AnimatedSection';
import Seo from '../components/Seo';
import { useT, T } from '../i18n/react';
import { t, formatDate } from '../i18n/core';
import {
  CAPABILITY_ROWS, COMPETITORS, Capability, Competitor, OURS, isPublishable,
} from '../config/pseo/competitors';

/**
 * `/compare/<competitor>` (GTM part 10 §4.2).
 *
 * THE MOST TEMPTING PAGE IN A PRODUCT TO SHADE. The reader is deciding, the competitor is
 * not in the room, and every claim is about somebody else's software. So the order of this
 * page is the argument: the affiliation disclosure is first, what they are BETTER at is
 * second, and our case comes third — after the reader has been given reason to trust it.
 *
 * IT REFUSES TO PUBLISH STALE DATA. Competitor pricing changes without announcement, so a
 * page whose figures were last checked more than ninety days ago renders as
 * "being re-verified" and leaves the sitemap rather than asserting a number nobody stands
 * behind. Unverified is the state every page starts in.
 *
 * `/vs/` IS DELIBERATELY NOT A ROUTE. Two URL patterns for one intent is self-inflicted
 * duplicate content, and the existing JSON-LD and breadcrumbs already use `/compare/`.
 */
/* In the currency the vendor's page showed; never converted (see CompetitorPlan.currency). */
const formatPrice = (amount: number, currency: 'USD' | 'NGN' = 'USD') =>
  t('{price}/mo', { price: currency === 'NGN' ? `NGN ${amount.toLocaleString('en-US')}` : `$${amount}` });

const Compare: React.FC = () => {
  useT();
  const { slug } = useParams<{ slug: string }>();
  const competitor = COMPETITORS.find((c) => c.slug === slug);

  if (!competitor) {
    return (
      <PublicLayout>
        <Seo title="Comparison not found" description="No such comparison." path="/compare" noindex />
        <AnimatedSection as="section" index={0} className="py-24 px-6 md:px-12 max-w-3xl mx-auto">
          <h1 className="text-3xl font-bold text-white mb-4">{t('No such comparison')}</h1>
          <Link to="/features" className="text-[#FF0000] font-bold">{t('See what MarketBrain OS does →')}</Link>
        </AnimatedSection>
      </PublicLayout>
    );
  }

  const publishable = isPublishable(competitor);

  return (
    <PublicLayout>
      <Seo
        title={t('MarketBrain OS vs {name}', { name: competitor.name })}
        description={t('An honest comparison of MarketBrain OS and {name} for reviewing marketing work before you spend.', { name: competitor.name })}
        path={`/compare/${competitor.slug}`}
        /* AN UNVERIFIED PAGE IS NOT INDEXED. It stays reachable by direct link — somebody
           mid-decision should still see it — but it does not ask to be found. */
        noindex={!publishable}
        jsonLd={publishable ? comparisonJsonLd(competitor) : undefined}
      />

      <AnimatedSection as="section" index={0} className="py-24 px-6 md:px-12 max-w-4xl mx-auto">
        <span className="text-sm font-bold text-[#FF0000] uppercase tracking-[0.2em] mb-6 block">{t('Comparison')}</span>
        <h1 className="text-4xl md:text-5xl font-bold text-white mb-6 leading-tight">
          {t('MarketBrain OS vs {name}', { name: competitor.name })}
        </h1>

        {/*
          THE DISCLOSURE IS FIRST, NOT IN A FOOTER. A reader deciding between two products
          is entitled to know, before reading a word of the argument, that one of them
          wrote this page.
        */}
        <p className="text-sm text-gray-400 border border-gray-800 rounded-2xl px-5 py-4 mb-10">
          <strong className="text-gray-300">{t('Who wrote this:')}</strong>{' '}
          {t('we make MarketBrain OS. We have tried to describe {name} as its own users would. Where a figure is not public we say so and link to their page rather than guess.', { name: competitor.name })}
        </p>

        {!publishable && (
          <div role="status" className="border border-[#FF0000]/40 bg-[#FF0000]/5 rounded-2xl px-5 py-4 mb-10">
            <p className="text-white font-bold mb-1">{t('These figures are being re-verified')}</p>
            <p className="text-gray-400 text-sm">
              {competitor.verifiedOn
                ? t('{name}’s plans change without notice, and ours were last checked on {date}. Until somebody has re-read their pricing page, this comparison stays out of search and the numbers below are marked unavailable.', { name: competitor.name, date: formatDate(competitor.verifiedOn) })
                : t('{name}’s plans change without notice, and ours were last checked never. Until somebody has re-read their pricing page, this comparison stays out of search and the numbers below are marked unavailable.', { name: competitor.name })}{' '}
              <a href={competitor.pricingUrl} className="text-[#FF0000] font-bold" rel="nofollow noopener" target="_blank">{t('Check {name}’s pricing →', { name: competitor.name })}</a>
            </p>
          </div>
        )}

        {/* THEIR CASE, BEFORE OURS. */}
        <h2 className="text-2xl font-bold text-white mb-5">{t('What {name} is better at', { name: competitor.name })}</h2>
        <ul className="space-y-3 mb-12">
          {competitor.strengths.map((s) => (
            <li key={s} className="text-gray-400 border-l-2 border-gray-700 pl-5">{t(s)}</li>
          ))}
        </ul>

        <h2 className="text-2xl font-bold text-white mb-5">{t('Side by side')}</h2>
        <div className="overflow-x-auto mb-12 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF0000] rounded-sm" tabIndex={0} role="region" aria-label={t('Comparison table')}>
          <table className="w-full text-left border-collapse min-w-[520px]">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="py-3 pr-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t('Can it…')}</th>
                <th className="py-3 px-4 text-[10px] font-bold text-white uppercase tracking-widest">{t('MarketBrain OS')}</th>
                <th className="py-3 pl-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">{competitor.name}</th>
              </tr>
            </thead>
            <tbody>
              {CAPABILITY_ROWS.map((row, i) => (
                <tr key={row} className="border-b border-gray-900">
                  <td className="py-4 pr-4 text-gray-400 text-sm">{t(row)}</td>
                  <td className="py-4 px-4"><Mark value={OURS[i]!} /></td>
                  <td className="py-4 pl-4"><Mark value={competitor.capabilities[i]!} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className="text-2xl font-bold text-white mb-5">{t('What each costs')}</h2>
        <ul className="space-y-3 mb-4">
          {competitor.plans.map((p) => (
            <li key={p.name} className="flex justify-between gap-4 border-b border-gray-900 py-3">
              <span className="text-gray-400">{p.note ? t('{plan} ({note})', { plan: `${competitor.name} ${t(p.name)}`, note: t(p.note) }) : `${competitor.name} ${t(p.name)}`}</span>
              <span className="text-gray-300 font-bold">
                {/* NEVER A GUESS. A missing figure says so and points at the source. */}
                {p.monthly == null ? t('Not publicly available') : formatPrice(p.monthly, p.currency)}
              </span>
            </li>
          ))}
        </ul>
        {competitor.plans.some((p) => p.currency === 'NGN') && (
          <p className="text-xs text-gray-400 mb-2">
            {t('Shown in naira: {name}’s pricing page shows prices by country, and these are the figures it showed from Nigeria. We have not converted them — check the page for your own country.', { name: competitor.name })}
          </p>
        )}
        <p className="text-xs text-gray-400 mb-12">
          <a href={competitor.pricingUrl} rel="nofollow noopener" target="_blank" className="underline">
            {t('{name}’s own pricing page', { name: competitor.name })}
          </a>
          {competitor.verifiedOn ? t(' · we last checked it on {date}', { date: formatDate(competitor.verifiedOn) }) : t(' · not yet checked by us')}.{' '}
          <T k="Our own prices are on {link}." link={<Link to="/pricing" className="underline">{t('our pricing page')}</Link>} />
        </p>

        <h2 className="text-2xl font-bold text-white mb-5">{t('Questions people actually ask')}</h2>
        <dl className="space-y-6 mb-12">
          {competitor.faq.map((f) => (
            <div key={f.q}>
              <dt className="text-white font-bold mb-2">{t(f.q)}</dt>
              <dd className="text-gray-400">{t(f.a)}</dd>
            </div>
          ))}
        </dl>

        <div className="border-t border-gray-800 pt-8">
          <p className="text-gray-400 mb-5">
            {t('The quickest way to decide is to run one page through both and compare what comes back.')}
          </p>
          <Link to="/tools/landing-page-score" className="inline-block bg-[#E00000] text-white px-8 py-4 rounded-2xl font-bold text-sm uppercase tracking-widest">
            {t('Score a page free, no account')}
          </Link>
        </div>
      </AnimatedSection>
    </PublicLayout>
  );
};

/** 'unknown' is rendered as unknown. A blank cell reads as "no" and would be a claim. */
const Mark: React.FC<{ value: Capability }> = ({ value }) => {
  useT();
  const label = value === 'yes' ? t('Yes') : value === 'no' ? t('No') : value === 'partial' ? t('Partly') : t('Not checked');
  const tone = value === 'yes' ? 'text-green-400' : value === 'no' ? 'text-gray-400' : 'text-gray-400';
  return <span className={`text-sm font-bold ${tone}`}>{label}</span>;
};

/**
 * Schema for the page. OUR offers only.
 *
 * No `aggregateRating` (we have no reviews, and inventing them is the thing the QA audit
 * already caught once) and no `Product` markup for the competitor — describing somebody
 * else's product in our structured data invites an engine to attribute it to us.
 */
const comparisonJsonLd = (c: Competitor) => [
  {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: t('Home'), item: 'https://www.marketbrainos.app/' },
      { '@type': 'ListItem', position: 2, name: t('Comparisons'), item: 'https://www.marketbrainos.app/compare' },
      { '@type': 'ListItem', position: 3, name: t('vs {name}', { name: c.name }) },
    ],
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: c.faq.map((f) => ({
      '@type': 'Question',
      name: t(f.q),
      acceptedAnswer: { '@type': 'Answer', text: t(f.a) },
    })),
  },
];

export default Compare;
