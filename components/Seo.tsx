// Per-route <head> manager. Emits a unique title, description, canonical, Open Graph, Twitter, and
// optional JSON-LD for the current page via react-helmet-async. The prerender step (scripts/
// prerender.ts) runs the real app in a browser so these tags are baked into each static HTML file —
// which is what non-JS crawlers (all AI bots + Bing) and social scrapers actually read.
//
// LANGUAGES: title and description are English source strings translated here. A page listed in
// LOCALIZED_PATHS (config/seo.ts) also declares its translations (hreflang, x-default = English) and
// takes its own language's address as canonical; any other page names the English address.

import React from 'react';
import { Helmet } from 'react-helmet-async';
import { SITE_NAME, DEFAULT_OG_IMAGE, canonicalUrl, isLocalizedPath } from '../config/seo';
import { LANGUAGES, LangCode, localizedPath } from '../config/languages';
import { useT } from '../i18n/react';

interface SeoProps {
  title: string;
  description: string;
  path: string;
  ogType?: string;                 // 'website' (default) | 'article' | 'product'
  image?: string;                  // absolute URL; defaults to the site OG image
  jsonLd?: object | object[];      // structured data to embed
  noindex?: boolean;
}

const HREFLANG: Record<LangCode, string> = { en: 'en', de: 'de', fr: 'fr', es: 'es', zh: 'zh-Hans', it: 'it' };
const OG_LOCALE: Record<LangCode, string> = { en: 'en_US', de: 'de_DE', fr: 'fr_FR', es: 'es_ES', zh: 'zh_CN', it: 'it_IT' };

const Seo: React.FC<SeoProps> = ({ title, description, path, ogType = 'website', image, jsonLd, noindex }) => {
  const { t, lang } = useT();
  const localized = isLocalizedPath(path);
  const pageLang: LangCode = localized ? lang : 'en';
  const tTitle = t(title);
  const tDescription = t(description);
  const fullTitle = tTitle.includes(SITE_NAME) ? tTitle : `${tTitle} | ${SITE_NAME}`;
  const url = canonicalUrl(localizedPath(path, pageLang));
  const img = image || DEFAULT_OG_IMAGE;
  const blocks = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={tDescription} />
      {noindex && <meta name="robots" content="noindex, follow" />}
      <link rel="canonical" href={url} />
      {localized && !noindex && LANGUAGES.map((l) => (
        <link key={l.code} rel="alternate" hrefLang={HREFLANG[l.code]} href={canonicalUrl(localizedPath(path, l.code))} />
      ))}
      {localized && !noindex && <link rel="alternate" hrefLang="x-default" href={canonicalUrl(path)} />}

      <meta property="og:type" content={ogType} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={tDescription} />
      <meta property="og:url" content={url} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content={OG_LOCALE[pageLang]} />
      <meta property="og:image" content={img} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={tDescription} />
      <meta name="twitter:image" content={img} />

      {blocks.map((b, i) => (
        <script key={i} type="application/ld+json">{JSON.stringify(b)}</script>
      ))}
    </Helmet>
  );
};

export default Seo;
