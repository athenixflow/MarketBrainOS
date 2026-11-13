import { msg } from '../i18n/core';

// SEO constants + per-page metadata. Single source of truth for the canonical origin, site name,
// default social image, and the marketing-page copy consumed by <Seo> (components/Seo.tsx).

export const SITE_URL = 'https://www.marketbrainos.app';
export const SITE_NAME = 'MarketBrain OS';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;

// Freshness signal for docs (visible "Last updated" + Article dateModified). Bump when docs change.
export const DOCS_LAST_UPDATED = '2026-07-01';

/** Absolute canonical URL for a route path (root normalizes to a trailing slash). */
export const canonicalUrl = (path: string): string => {
  if (!path || path === '/') return `${SITE_URL}/`;
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
};

/*
 * PUBLIC PAGES THAT EXIST IN EVERY LANGUAGE (i18n stage 3+). For these, <Seo> declares the five
 * translations plus English (hreflang) and uses the language's own address as canonical, and the
 * prerender writes /de/…, /fr/… snapshots. A page NOT listed here is English-only: viewed under /de it
 * still names the English address as canonical, so search engines never index an untranslated copy.
 * Add a path only once its text is translated.
 */
export const LOCALIZED_PATHS = [
  '/', '/features', '/pricing', '/about', '/faq', '/tools/landing-page-score', '/compare', '/status', '/press',
  '/privacy', '/terms', '/documentation',
];
export const isLocalizedPath = (path: string): boolean => {
  const p = path.split(/[?#]/)[0] || '/';
  return LOCALIZED_PATHS.includes(p) || p.startsWith('/compare/') || p.startsWith('/research/') || p.startsWith('/documentation/');
};

export interface PageSeo { title: string; description: string; path: string; }

// Marketing / public routes. Titles that already contain the brand are used verbatim; others get
// " | MarketBrain OS" appended by <Seo>.
export const MARKETING_SEO: Record<string, PageSeo> = {
  home: {
    // 51 chars. Was 81, which truncated in SERPs; every other route is 22-43.
    title: msg('MarketBrain OS | AI Marketing Intelligence Platform'),
    description: msg('MarketBrain OS is the pre-spend review for marketing decisions. Audit a landing page from its URL, compare ad variants, and pressure-test a plan — a scored report with ranked fixes, before the budget is spent.'),
    path: '/',
  },
  features: {
    title: msg('Features'),
    description: msg("Explore MarketBrain OS's 14 AI marketing tools across five suites — audience, market, competitor, messaging, campaign, offer, growth, conversion, and workflow intelligence."),
    path: '/features',
  },
  pricing: {
    title: msg('Pricing & Plans'),
    description: msg('Simple, transparent pricing for MarketBrain OS. Free, Pro, Team, Agency, and Enterprise plans with monthly token allowances on paid plans and pay-as-you-go top-ups.'),
    path: '/pricing',
  },
  about: {
    title: msg('About'),
    description: msg('The mission behind MarketBrain OS — the decision-support operating system that turns marketing guesswork into data-backed, AI-driven intelligence.'),
    path: '/about',
  },
  faq: {
    title: msg('Frequently Asked Questions'),
    description: msg('Answers to common questions about MarketBrain OS — how tokens work, pricing, the tools included, data handling, and how to get started.'),
    path: '/faq',
  },
  privacy: {
    title: msg('Privacy Policy'),
    description: msg('How MarketBrain OS collects, uses, stores, and protects your data — including account information, analysis content, AI processing, and your privacy rights.'),
    path: '/privacy',
  },
  terms: {
    title: msg('Terms of Service'),
    description: msg('The terms governing your use of MarketBrain OS — accounts, plans and tokens, acceptable use, AI-output disclaimers, and your rights and responsibilities.'),
    path: '/terms',
  },
};
