import React from 'react';
import PublicLayout from '../components/PublicLayout';
import AnimatedSection from '../components/AnimatedSection';
import { PrimaryButton } from '../components/UI';
import Seo from '../components/Seo';
import { MARKETING_SEO } from '../config/seo';
import Picture from '../components/media/Picture';
import { about as aboutImage } from '../assets/media';
import { useT } from '../i18n/react';
import { msg } from '../i18n/core';

const PRINCIPLES = [
  { t: msg('Validate before you spend'), d: msg('The most expensive marketing decisions are the ones made on gut feel. Pressure-test them first.') },
  { t: msg('Decision-grade, not guesswork'), d: msg('Every analysis returns a consistent, comparable, and actionable result — never a vague opinion.') },
  { t: msg('Intelligence that compounds'), d: msg('The tools connect: each insight feeds the next, so your strategy gets sharper the more you use it.') },
];

const About: React.FC = () => {
  const { t } = useT();
  return (
  <PublicLayout>
    <Seo {...MARKETING_SEO.about} />
    <AnimatedSection as="section" index={0} className="pt-24 pb-16 px-6 md:px-12 max-w-4xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
        <div className="md:col-span-7">
          <span className="text-sm font-bold text-[#FF0000] uppercase tracking-[0.2em] mb-6 block">{t('About')}</span>
          <h1 className="text-5xl md:text-6xl font-black text-white tracking-tight mb-8 leading-[1.1]">{t('Turn uncertainty into clarity.')}</h1>
          <p className="text-xl text-gray-400 font-medium leading-relaxed">
            {t('MarketBrain OS exists to help founders, marketers, agencies, and operators make better decisions — faster, and with less guesswork.')}
          </p>
        </div>
        {aboutImage && (
          <Picture
            asset={aboutImage}
            priority
            sizes="(min-width: 768px) 380px, 100vw"
            className="md:col-span-5 rounded-2xl overflow-hidden border border-gray-800 bg-[#111]"
            imgClassName="aspect-[4/5] object-cover"
          />
        )}
      </div>
    </AnimatedSection>

    <AnimatedSection as="section" index={1} className="py-12 px-6 md:px-12 max-w-4xl mx-auto border-t border-gray-900/50">
      <h2 className="text-2xl font-bold text-white mb-6">{t('Our mission')}</h2>
      <p className="text-lg text-gray-400 leading-relaxed mb-10">
        {t('Transform raw business ideas, campaigns, workflows, funnels, offers, and growth initiatives into actionable strategic intelligence. We believe the most expensive decisions are the ones made on gut feel — so we built a system that pressure-tests them first.')}
      </p>
      <h2 className="text-2xl font-bold text-white mb-6">{t('Our vision')}</h2>
      <p className="text-lg text-gray-400 leading-relaxed mb-10">
        {t('To become the operating system for business decision-making: one connected intelligence layer that sits between your ideas and your spend, across every part of your go-to-market.')}
      </p>
      <h2 className="text-2xl font-bold text-white mb-6">{t('The story')}</h2>
      <p className="text-lg text-gray-400 leading-relaxed">
        {t('Most teams launch on instinct and pay an ad network to tell them what a careful review would have told them first. MarketBrain OS was built to close that gap — combining specialized analysis tools with a rigorous, repeatable result framework so insight is consistent, comparable, and immediately actionable.')}
      </p>
    </AnimatedSection>

    <AnimatedSection as="section" index={2} className="py-12 px-6 md:px-12 max-w-4xl mx-auto border-t border-gray-900/50">
      <h2 className="text-2xl font-bold text-white mb-8">{t('What we believe')}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {PRINCIPLES.map((p) => (
          <div key={p.t} className="p-8 border border-gray-800 rounded-2xl bg-[#0F0F0F]">
            <div className="w-8 h-[2px] bg-[#FF0000] rounded-full mb-6" />
            <h3 className="text-white font-bold mb-3">{t(p.t)}</h3>
            <p className="text-sm text-gray-400 leading-relaxed">{t(p.d)}</p>
          </div>
        ))}
      </div>
    </AnimatedSection>

    <AnimatedSection as="section" index={3} className="py-24 px-6 md:px-12 text-center border-t border-gray-900/50">
      <h2 className="text-3xl md:text-4xl font-black text-white tracking-tight mb-8">{t('Build with intelligence.')}</h2>
      <PrimaryButton to="/auth" className="!px-12 !py-5">{t('Get Started Free')}</PrimaryButton>
    </AnimatedSection>
  </PublicLayout>
  );
};

export default About;
