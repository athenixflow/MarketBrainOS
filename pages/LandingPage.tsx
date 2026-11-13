
import React from 'react';
import { Link } from 'react-router-dom';
import { PrimaryButton, SecondaryButton } from '../components/UI';
import AnimatedSection from '../components/AnimatedSection';
import PublicLayout from '../components/PublicLayout';
import FaqAccordion from '../components/FaqAccordion';
import { FAQ_ITEMS } from '../config/marketingContent';
import Seo from '../components/Seo';
import { MARKETING_SEO } from '../config/seo';
import { TOOL_COUNT } from '../config/toolConfigs';
import { DEFAULT_PRICING_CONFIG } from '../config/pricingConfig';
import Picture from '../components/media/Picture';
import HeroVideo from '../components/media/HeroVideo';
import AudienceStory from '../components/landing/AudienceStory';
import * as media from '../assets/media';
import { useT, T } from '../i18n/react';
import { msg } from '../i18n/core';

// Plan figures come from the pricing config so the homepage can never advertise numbers the
// account does not receive (the QA audit caught "4 / 200 credits" against a 20 / 100 token config).
const FREE_TOKENS = DEFAULT_PRICING_CONFIG.plans.free.monthlyTokens;
const PRO_TOKENS = DEFAULT_PRICING_CONFIG.plans.pro.monthlyTokens;
const PRO_PRICE = DEFAULT_PRICING_CONFIG.plans.pro.price;

const AUDIENCE_SRC = [
  { title: msg('Founders'), desc: msg('Save capital by validating your core value proposition before hiring agencies or spending on ads.'), asset: media.audienceFounders },
  // Reuses the Founders image until an `audience-smb` slot is generated in scripts/media/manifest.ts.
  { title: msg('Small Business Owners'), desc: msg('Get the judgement of a marketing team without the payroll. Check an offer, a landing page or an ad before you spend money on it.'), asset: media.audienceFounders },
  { title: msg('Marketing Agencies'), desc: msg('Audit client assets in minutes, find the low-hanging fruit, and take a scored report into the room to justify the strategy.'), asset: media.audienceAgencies },
  { title: msg('Growth Teams'), desc: msg('Systematize your creative testing workflow. Reduce the time between ideation and validated launch.'), asset: media.audienceGrowth },
];

const WORKFLOW = [
  { step: "01", title: msg("Ideate"), desc: msg("Input your product details to generate psychological hooks and marketing angles.") },
  { step: "02", title: msg("Compare"), desc: msg("Run your variations through TestLab Pro to see which message is strongest, and why.") },
  { step: "03", title: msg("Audit"), desc: msg("Use Conversion Doctor to scan your landing page for friction points.") },
  { step: "04", title: msg("Refine"), desc: msg("Synthesize the data to produce a validated, high-confidence campaign asset.") },
];

const LandingPage: React.FC = () => {
  const { t } = useT();
  const AUDIENCE = AUDIENCE_SRC.map((a) => ({ ...a, title: t(a.title), desc: t(a.desc) }));
  return (
    <PublicLayout>
      <Seo {...MARKETING_SEO.home} />

      {/* 1. HERO SECTION - full-bleed ambient video behind the copy, scrimmed so the text sits on solid dark. */}
      <AnimatedSection as="section" index={0} className="relative overflow-hidden border-b border-gray-900/50" role="banner">
        {media.hero && (
          <>
            <HeroVideo asset={media.hero} />
            {/* Scrim: solid on the left where the copy lives, opening up toward the right; fades into the page at the bottom. */}
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#0B0B0B] via-[#0B0B0B]/85 to-[#0B0B0B]/30" />
            <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#0B0B0B] to-transparent" />
            <div aria-hidden="true" className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#0B0B0B]/80 to-transparent" />
          </>
        )}
        <div className="relative pt-32 pb-24 px-6 md:px-12 max-w-7xl mx-auto lg:min-h-[640px] flex items-center">
          <div className="max-w-4xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-gray-800 bg-gray-900/50 mb-8">
              <div className="w-1.5 h-1.5 rounded-full bg-[#FF0000] animate-pulse" />
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">{t('System Online v1.0')}</span>
            </div>
            <h1 className="text-5xl md:text-6xl font-black text-white tracking-tight mb-8 leading-[1.1]">
              <T
                k="The Operating System for {emphasis}"
                emphasis={<span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-500">{t('High-Stakes Marketing Decisions.')}</span>}
              />
            </h1>
            <p className="text-xl md:text-2xl text-gray-400 font-medium leading-relaxed max-w-2xl mb-12">
              {t('MarketBrain OS is the pre-spend review for marketing decisions. Audit a funnel, compare your ad variants and pressure-test the plan — and get a scored report with ranked fixes before you spend a dollar on ads.')}
            </p>
            <div className="flex flex-col sm:flex-row gap-6">
              <PrimaryButton to="/auth" ariaLabel={t('Sign up for MarketBrain OS')} className="!text-sm !px-12 !py-5">{t('Initialize Free Account')}</PrimaryButton>
              <SecondaryButton to="/documentation" ariaLabel={t('Read platform documentation')} className="!text-sm !px-10 !py-5 !bg-transparent !text-white !border-gray-700 hover:!border-white">{t('Read Documentation')}</SecondaryButton>
            </div>
          </div>
        </div>
      </AnimatedSection>

      {/* 2. PROBLEM SECTION */}
      <AnimatedSection as="section" index={1} className="py-24 px-6 md:px-12 max-w-7xl mx-auto border-b border-gray-900/50" aria-labelledby="problem-heading">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 lg:gap-16">
          <div className="md:col-span-7">
            <span className="text-sm font-bold text-[#FF0000] uppercase tracking-[0.2em] mb-6 block">{t('The Deployment Problem')}</span>
            <h2 id="problem-heading" className="text-3xl md:text-4xl font-bold text-white mb-6">{t('You find out the copy was wrong after you have paid for the clicks.')}</h2>
            <p className="text-lg text-gray-400 leading-relaxed mb-6">
              {t('Most founders and marketing teams launch ads based on guesswork. They write copy, build a landing page, and "hope it works." This approach incurs a heavy "Guesswork Tax"—thousands of dollars wasted on traffic sent to unproven messaging and unoptimized funnels.')}
            </p>
            <p className="text-lg text-gray-400 leading-relaxed">
              <T
                k="Without a review first, you are paying an ad network to tell you something a careful read of the page would have: {claim}"
                claim={<strong>{t('your conversion argument is weak.')}</strong>}
              />
            </p>
            <ul className="mt-10 space-y-4">
              <li className="flex items-center gap-4 text-gray-400">
                <span aria-hidden="true" className="w-6 h-6 shrink-0 rounded-full border-2 border-red-900 flex items-center justify-center text-red-900 font-bold text-sm">×</span>
                <span className="font-medium">{t('Writing copy based on "gut feeling"')}</span>
              </li>
              <li className="flex items-center gap-4 text-gray-400">
                <span aria-hidden="true" className="w-6 h-6 shrink-0 rounded-full border-2 border-red-900 flex items-center justify-center text-red-900 font-bold text-sm">×</span>
                <span className="font-medium">{t('Launching without conversion audits')}</span>
              </li>
              <li className="flex items-center gap-4 text-white">
                <span aria-hidden="true" className="w-6 h-6 shrink-0 rounded-full bg-[#FF0000] flex items-center justify-center text-black font-bold text-sm">✓</span>
                <span className="font-bold">{t('Reviewing the work before the spend')}</span>
              </li>
            </ul>
          </div>
          {media.problem && (
            <Picture
              asset={media.problem}
              sizes="(min-width: 768px) 40vw, 100vw"
              className="md:col-span-5 rounded-2xl overflow-hidden border border-gray-800 bg-[#111] self-center"
            />
          )}
        </div>
      </AnimatedSection>

      {/* 3. WHAT IS MARKETBRAINOS */}
      <AnimatedSection as="section" index={2} className="py-24 px-6 md:px-12 max-w-7xl mx-auto border-b border-gray-900/50" aria-labelledby="about-heading">
        <div className="max-w-3xl">
          <span className="text-sm font-bold text-gray-400 uppercase tracking-[0.2em] mb-6 block">{t('Platform Definition')}</span>
          <h2 id="about-heading" className="text-4xl font-bold text-white mb-8">{t('What is MarketBrain OS?')}</h2>
          <p className="text-xl text-gray-400 leading-relaxed mb-8">
            <T
              k="MarketBrain OS is a {system} for growth marketing. It is an AI marketing platform designed to act as a pre-flight checklist for your campaigns."
              system={<strong>{t('decision-support system')}</strong>}
            />
          </p>
          <p className="text-lg text-gray-400 leading-relaxed">
            <T
              k="Unlike generative writing tools that simply produce text, MarketBrain OS is built to {verbs}. It uses large language models to read your assets the way a demanding reviewer would and return ranked, specific fixes, so you can improve conversion rates (CRO) before a campaign goes live."
              verbs={<strong>{t('audit, score, and refine')}</strong>}
            />
          </p>
        </div>
      </AnimatedSection>

      {/* 4. HOW IT WORKS */}
      <AnimatedSection as="section" index={3} className="py-24 px-6 md:px-12 max-w-7xl mx-auto border-b border-gray-900/50 bg-[#0F0F0F]" aria-labelledby="workflow-heading">
        <h2 id="workflow-heading" className="text-center text-sm font-bold text-white uppercase tracking-[0.2em] mb-16">{t('The Intelligence Workflow')}</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {WORKFLOW.map((item) => (
            <div key={item.step} className="relative p-8 border border-gray-800 rounded-2xl hover:border-gray-600 transition-colors">
              <span className="text-6xl font-black text-gray-800 absolute top-4 right-6 opacity-20">{item.step}</span>
              <h3 className="text-xl font-bold text-white mb-4">{t(item.title)}</h3>
              <p className="text-sm text-gray-400 leading-relaxed font-medium">{t(item.desc)}</p>
            </div>
          ))}
        </div>
      </AnimatedSection>

      {/* 5. CORE FEATURES */}
      <AnimatedSection as="section" index={4} className="py-32 px-6 md:px-12 max-w-7xl mx-auto border-b border-gray-900/50" aria-labelledby="features-heading">
        <h2 id="features-heading" className="text-3xl font-bold text-white mb-4 text-center">{t('Core Capabilities')}</h2>
        <p className="text-center text-gray-400 font-medium mb-20 max-w-2xl mx-auto">
          <T
            k="A few highlights from a suite of {tools} spanning marketing, sales, strategy, and operations."
            tools={<Link to="/features" className="text-white underline decoration-[#FF0000]/40 underline-offset-4 hover:decoration-[#FF0000]">{t('{n} tools across five suites', { n: TOOL_COUNT })}</Link>}
          />
        </p>
        
        <div className="space-y-32">
          {/* Feature 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
            <div className="lg:col-span-5">
              <span className="text-[#FF0000] font-bold text-xs uppercase tracking-[0.3em] mb-4 block">{t('Psychological Profiling')}</span>
              <h3 className="text-4xl font-bold text-white mb-6">AngleMiner X</h3>
              <p className="text-lg text-gray-400 mb-8 leading-relaxed">
                {t("Marketing isn't just about words; it's about angles. AngleMiner X extracts deep psychological triggers from your product description across eight angle types — Emotional, Fear, Aspiration, Curiosity, Authority, Differentiation, Story, and Contrarian — to diversify your messaging strategy.")}
              </p>
              <ul className="space-y-3 text-sm font-bold text-gray-400 uppercase tracking-widest">
                <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 bg-[#FF0000]" />{t('Audience Trigger Extraction')}</li>
                <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 bg-[#FF0000]" />{t('Tone Calibration')}</li>
                <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 bg-[#FF0000]" />{t('Hook Generation')}</li>
              </ul>
            </div>
            {media.shotAngleminer ? (
              <Picture asset={media.shotAngleminer} sizes="(min-width: 1024px) 58vw, 100vw" className="lg:col-span-7 rounded-2xl overflow-hidden border border-gray-800 bg-[#111] shadow-2xl" />
            ) : (
              <div className="lg:col-span-7 bg-[#111] p-6 sm:p-10 rounded-2xl border border-gray-800 shadow-2xl">
                <div className="space-y-6">
                   <div className="bg-gray-900/50 p-6 rounded-2xl border border-gray-800">
                      <p className="text-xs text-gray-400 uppercase mb-2">{t('Input')}</p>
                      <p className="text-white font-medium">"{t('SaaS for remote project management')}"</p>
                   </div>
                   <div className="flex justify-center text-gray-400">↓</div>
                   <div className="bg-white p-6 rounded-2xl border border-gray-200">
                      <p className="text-xs text-[#E00000] font-bold uppercase mb-2">{t('Generated Prime Angle')}</p>
                      <p className="text-[#0B0B0B] font-bold text-lg">"{t('The Async Synchronicity Paradox')}"</p>
                      <p className="text-xs text-gray-500 mt-2">{t('Rational: Targets the anxiety of remote disconnection while promising the speed of in-person collaboration.')}</p>
                   </div>
                </div>
              </div>
            )}
          </div>

          {/* Feature 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
            {media.shotTestlab ? (
              <Picture asset={media.shotTestlab} sizes="(min-width: 1024px) 58vw, 100vw" className="lg:col-span-7 order-2 lg:order-1 rounded-2xl overflow-hidden border border-gray-800 bg-[#111] shadow-2xl" />
            ) : (
              <div className="lg:col-span-7 order-2 lg:order-1 bg-[#111] p-6 sm:p-10 rounded-2xl border border-gray-800 shadow-2xl">
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                   <div className="p-6 rounded-2xl bg-red-900/10 border border-red-900/30">
                      <p className="text-xs text-red-500 font-bold uppercase mb-4">{t('Variant A')}</p>
                      <div className="text-2xl font-black text-red-500">42/100</div>
                      <p className="text-[10px] text-red-400 mt-2">{t('Weakest of the three')}</p>
                   </div>
                   <div className="p-6 rounded-2xl bg-green-900/10 border border-green-900/30">
                      <p className="text-xs text-green-500 font-bold uppercase mb-4">{t('Variant B')}</p>
                      <div className="text-2xl font-black text-green-500">94/100</div>
                      <p className="text-[10px] text-green-400 mt-2">{t('Strongest of the three')}</p>
                   </div>
                 </div>
              </div>
            )}
            <div className="lg:col-span-5 order-1 lg:order-2">
              <span className="text-[#FF0000] font-bold text-xs uppercase tracking-[0.3em] mb-4 block">{t('Comparative Review')}</span>
              <h3 className="text-4xl font-bold text-white mb-6">TestLab Pro</h3>
              <p className="text-lg text-gray-400 mb-8 leading-relaxed">
                {t('An A/B test tells you which headline won after the budget is spent. TestLab Pro reviews two to five variants side by side before it is, scores each against conversion-copywriting principles, names the strongest and explains why. A reasoned second opinion on your copy — not a forecast of your results.')}
              </p>
              <ul className="space-y-3 text-sm font-bold text-gray-400 uppercase tracking-widest">
                <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 bg-[#FF0000]" />{t('Side-by-side comparison')}</li>
                <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 bg-[#FF0000]" />{t('Headline Scoring')}</li>
                <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 bg-[#FF0000]" />{t('Reasoning you can argue with')}</li>
              </ul>
            </div>
          </div>

          {/* Feature 3 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
            <div className="lg:col-span-5">
              <span className="text-[#FF0000] font-bold text-xs uppercase tracking-[0.3em] mb-4 block">{t('Conversion Rate Optimization')}</span>
              <h3 className="text-4xl font-bold text-white mb-6">Conversion Doctor Elite</h3>
              <p className="text-lg text-gray-400 mb-8 leading-relaxed">
                {t('Paste your landing page URL or raw copy. The Conversion Doctor scans the content for clarity, urgency, and friction. It identifies specific "conversion blockers"—elements that confuse or bore the reader—and prescribes actionable fixes.')}
              </p>
              <ul className="space-y-3 text-sm font-bold text-gray-400 uppercase tracking-widest">
                <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 bg-[#FF0000]" />{t('Friction Point Detection')}</li>
                <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 bg-[#FF0000]" />{t('Call-To-Action Auditing')}</li>
                <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 bg-[#FF0000]" />{t('Clinical Rewrite Suggestions')}</li>
              </ul>
            </div>
            {media.shotDoctor ? (
              <Picture asset={media.shotDoctor} sizes="(min-width: 1024px) 58vw, 100vw" className="lg:col-span-7 rounded-2xl overflow-hidden border border-gray-800 bg-[#111] shadow-2xl" />
            ) : (
              <div className="lg:col-span-7 bg-[#111] p-6 sm:p-10 rounded-2xl border border-gray-800 shadow-2xl">
                 <div className="space-y-4">
                    <div className="flex items-center gap-4 p-4 border border-red-900/30 bg-red-900/5 rounded-xl">
                      <div className="w-2 h-2 rounded-full bg-red-500" />
                      <p className="text-gray-300 text-sm"><strong className="text-white">{t('Blocker Detected:')}</strong> {t('Headline lacks specific benefit.')}</p>
                    </div>
                    <div className="flex items-center gap-4 p-4 border border-red-900/30 bg-red-900/5 rounded-xl">
                      <div className="w-2 h-2 rounded-full bg-red-500" />
                      <p className="text-gray-300 text-sm"><strong className="text-white">{t('Friction Point:')}</strong> {t('CTA is buried below fold.')}</p>
                    </div>
                    <div className="flex items-center gap-4 p-4 border border-green-900/30 bg-green-900/5 rounded-xl mt-8">
                      <div className="w-2 h-2 rounded-full bg-green-500" />
                      <p className="text-gray-300 text-sm"><strong className="text-white">{t('Prescription:')}</strong> {t('Move CTA to hero section and make benefit concrete.')}</p>
                    </div>
                 </div>
              </div>
            )}
          </div>
        </div>
      </AnimatedSection>

      {/* 6. WHAT IT IS NOT */}
      <AnimatedSection as="section" index={5} className="py-24 px-6 md:px-12 max-w-7xl mx-auto border-b border-gray-900/50" aria-labelledby="distinctions-heading">
        <div className="bg-[#1A1A1A] p-6 sm:p-10 rounded-2xl border border-gray-800 text-center max-w-3xl mx-auto">
          <h2 id="distinctions-heading" className="text-2xl font-bold text-white mb-6">{t('Important Distinctions')}</h2>
          <p className="text-gray-400 mb-8 font-medium">{t('To maintain professional integrity, we are transparent about platform limitations.')}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
            <div>
              <span className="text-[#FF0000] text-xs font-bold uppercase tracking-widest mb-2 block">{t('MarketBrain OS is NOT')}</span>
              <ul className="text-gray-400 space-y-2 text-sm font-medium">
                <li>• {t('An automated ad buying tool')}</li>
                <li>• {t('A social media scheduler')}</li>
                <li>• {t('A generic blog post writer')}</li>
              </ul>
            </div>
            <div>
              <span className="text-green-500 text-xs font-bold uppercase tracking-widest mb-2 block">{t('MarketBrain OS IS')}</span>
              <ul className="text-gray-400 space-y-2 text-sm font-medium">
                <li>• {t('A strategic analysis engine')}</li>
                <li>• {t('A pre-launch validation tool')}</li>
                <li>• {t('A conversion intelligence suite')}</li>
              </ul>
            </div>
          </div>
        </div>
      </AnimatedSection>

      {/* 7. WHO IT IS FOR */}
      <AudienceStory audiences={AUDIENCE} index={6} />

      {/* 8. PRICING */}
      <AnimatedSection as="section" index={7} className="py-24 px-6 md:px-12 max-w-7xl mx-auto border-b border-gray-900/50" aria-labelledby="pricing-heading">
        <h2 id="pricing-heading" className="text-center text-3xl font-bold text-white mb-16">{t('Simple, Fair Access')}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          <div className="p-6 sm:p-10 border border-gray-800 rounded-2xl bg-[#0B0B0B] flex flex-col">
            <h3 className="text-2xl font-bold text-white mb-2">{t('Free Tier')}</h3>
            <p className="text-gray-400 text-sm mb-8">{t('For exploration and light testing.')}</p>
            <div className="text-4xl font-black text-white mb-8">$0<span className="text-lg font-medium text-gray-400"> {t('/ mo')}</span></div>
            <ul className="space-y-4 mb-12 flex-grow">
              {/* The free allowance is a one-time grant, not a monthly reset (see FAQ "How do tokens work?"). */}
              <li className="flex items-center gap-3 text-sm text-gray-400"><div className="w-1.5 h-1.5 bg-gray-600 rounded-full" />{t('{n} tokens, one-time', { n: FREE_TOKENS })}</li>
              <li className="flex items-center gap-3 text-sm text-gray-400"><div className="w-1.5 h-1.5 bg-gray-600 rounded-full" />{t('Basic Angle Mining')}</li>
              <li className="flex items-center gap-3 text-sm text-gray-400"><div className="w-1.5 h-1.5 bg-gray-600 rounded-full" />{t('Limited comparisons')}</li>
            </ul>
            <SecondaryButton to="/auth" tone="dark" className="w-full">{t('Start Free')}</SecondaryButton>
          </div>

          <div className="p-6 sm:p-10 border-2 border-white/10 rounded-2xl bg-[#111] relative flex flex-col">
            <div className="absolute top-0 right-0 bg-[#E00000] text-white text-[10px] font-bold uppercase tracking-widest px-4 py-1 rounded-bl-2xl rounded-tr-2xl">
              {t('Professional')}
            </div>
            <h3 className="text-2xl font-bold text-white mb-2">{t('Pro Access')}</h3>
            <p className="text-gray-400 text-sm mb-8">{t('For serious deployment validation.')}</p>
            <div className="text-4xl font-black text-white mb-8">${PRO_PRICE}<span className="text-lg font-medium text-gray-400"> {t('/ mo')}</span></div>
            <ul className="space-y-4 mb-12 flex-grow">
              <li className="flex items-center gap-3 text-sm text-white"><div className="w-1.5 h-1.5 bg-[#FF0000] rounded-full" />{t('{n} tokens / mo', { n: PRO_TOKENS })}</li>
              <li className="flex items-center gap-3 text-sm text-white"><div className="w-1.5 h-1.5 bg-[#FF0000] rounded-full" />{t('Full TestLab Pro Access')}</li>
              <li className="flex items-center gap-3 text-sm text-white"><div className="w-1.5 h-1.5 bg-[#FF0000] rounded-full" />Conversion Doctor Elite</li>
              <li className="flex items-center gap-3 text-sm text-white"><div className="w-1.5 h-1.5 bg-[#FF0000] rounded-full" />{t('PDF Report Exports')}</li>
            </ul>
            <PrimaryButton to="/auth" className="w-full">{t('Get Started with Pro')}</PrimaryButton>
          </div>
        </div>
      </AnimatedSection>

      {/* 8b. FAQ (top items; full list at /faq) */}
      <AnimatedSection as="section" index={9} className="py-24 px-6 md:px-12 max-w-3xl mx-auto border-b border-gray-900/50" aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="text-center text-3xl font-bold text-white mb-16">{t('Frequently asked questions')}</h2>
        <FaqAccordion items={FAQ_ITEMS.slice(0, 4)} />
        <div className="text-center mt-10">
          <Link to="/faq" className="text-[11px] font-bold text-gray-400 hover:text-white uppercase tracking-widest transition-colors border-b border-gray-700 pb-1">{t('See all questions')}</Link>
        </div>
      </AnimatedSection>

      {/* 9. CTA */}
      <AnimatedSection as="section" index={10} className="py-32 px-6 md:px-12 text-center">
        <h2 className="text-4xl md:text-5xl font-black text-white tracking-tight mb-8">{t('Stop guessing. Start validating.')}</h2>
        <p className="text-xl text-gray-400 mb-12 max-w-2xl mx-auto">
          {t('The most expensive decision in marketing is launching without intelligence. Calibrate your strategy with MarketBrain OS.')}
        </p>
        <PrimaryButton to="/auth" className="!px-16 !py-6 !text-base shadow-2xl shadow-red-900/20">{t('Launch Intelligence Engine')}</PrimaryButton>
        <p className="mt-8 text-xs text-gray-400 uppercase tracking-widest">{t('No credit card required for entry')}</p>
      </AnimatedSection>
    </PublicLayout>
  );
};

export default LandingPage;
