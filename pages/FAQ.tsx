import React from 'react';
import PublicLayout from '../components/PublicLayout';
import AnimatedSection from '../components/AnimatedSection';
import FaqAccordion from '../components/FaqAccordion';
import { PrimaryButton } from '../components/UI';
import { FAQ_ITEMS } from '../config/marketingContent';
import Seo from '../components/Seo';
import { MARKETING_SEO } from '../config/seo';
import { useT } from '../i18n/react';

// FAQPage structured data generated from the real FAQ content (highest GEO leverage — see plan).
// Built at render time so the questions and answers are in the reader's language.
const FAQ: React.FC = () => {
  const { t } = useT();
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_ITEMS.map(({ q, a, vars }) => ({
      '@type': 'Question',
      name: t(q),
      acceptedAnswer: { '@type': 'Answer', text: t(a, vars) },
    })),
  };
  return (
  <PublicLayout>
    <Seo {...MARKETING_SEO.faq} jsonLd={faqJsonLd} />
    <AnimatedSection as="section" index={0} className="pt-24 pb-12 px-6 md:px-12 max-w-3xl mx-auto text-center">
      <span className="text-sm font-bold text-[#FF0000] uppercase tracking-[0.2em] mb-6 block">{t('FAQ')}</span>
      <h1 className="text-5xl md:text-6xl font-black text-white tracking-tight mb-8 leading-[1.1]">{t('Questions, answered.')}</h1>
      <p className="text-xl text-gray-400 font-medium leading-relaxed">{t('Everything you need to know about MarketBrain OS, tokens, and pricing.')}</p>
    </AnimatedSection>

    <AnimatedSection as="section" index={1} className="pb-16 px-6 md:px-12 max-w-3xl mx-auto">
      <FaqAccordion items={FAQ_ITEMS} />
    </AnimatedSection>

    <AnimatedSection as="section" index={2} className="py-20 px-6 md:px-12 text-center border-t border-gray-900/50">
      <h2 className="text-3xl font-black text-white tracking-tight mb-8">{t('Still curious? Try it free.')}</h2>
      <PrimaryButton to="/auth" className="!px-12 !py-5">{t('Initialize Free Account')}</PrimaryButton>
    </AnimatedSection>
  </PublicLayout>
  );
};

export default FAQ;
