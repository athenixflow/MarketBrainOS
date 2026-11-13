
import React, { useState, useEffect } from 'react';
import AnimatedSection from '../components/AnimatedSection';
import { ExpectedOutcome, FieldHint, CharCounter, TAKING_LONG_MS } from '../components/ToolGuide';
import {
  PageHeader,
  Card,
  Input,
  PrimaryButton,
  IntelligenceIndicator,
  EmptyState,
  LoadingState,
  ResultContainer,
  SectionHeader,
  Tabs,
  Badge,
  ErrorMessage,
  ExportControls,
  HoneypotField,
  UsageLimitModal,
  CopyButton,
  TokenStatusBanner,
  AnalysisFailureState,
  SystemBlockState,
  RateLimitState,
  NetworkErrorState,
  isSystemBlockError,
  isRateLimitError,
  isNetworkError,
  DisclosureToggle,
} from '../components/UI';
import { analyzeMarketingAngle, improveAngle, MAX_INPUT_CHARS } from '../services/geminiService';
import { MarketingAngle, AngleMinerResults, AngleType, ANGLE_TYPES, TOKEN_COSTS, AngleHook, HookChannel, HOOK_CHANNELS } from '../types';
import { useAuth } from '../context/AuthContext';
import { copyToClipboard, downloadAsText, exportTextPdf, formatAngleMinerExport } from '../services/exportService';
import { SecurityEngine } from '../services/securityEngine';
import { isFixtureRequested } from '../services/devFixtures';
import { checkTokenBalance, canExport, TokenVerdict } from '../config/access';
import { useScope } from '../context/ScopeContext';
import { useRunGuard, IN_FLIGHT_NOTE } from '../components/useRunGuard';
import { useT } from '../i18n/react';
import { msg } from '../i18n/core';

// Platform keywords used ONLY to rescue results saved before `channel` existed (those records carry a
// platform like "Meta"/"Email" and no channel). Anything unrecognised lands in "Other" and is still
// shown - the previous code filtered such hooks out of every column, so they vanished silently.
const LEGACY_PLATFORM_CHANNEL: Record<string, HookChannel> = {
  meta: 'Ads', facebook: 'Ads', instagram: 'Ads', google: 'Ads', ads: 'Ads', ppc: 'Ads', display: 'Ads',
  organic: 'Organic', tiktok: 'Organic', linkedin: 'Organic', youtube: 'Organic', twitter: 'Organic',
  x: 'Organic', blog: 'Organic', social: 'Organic', seo: 'Organic',
  funnel: 'Funnel', email: 'Funnel', landing: 'Funnel', checkout: 'Funnel', cart: 'Funnel', sms: 'Funnel',
};

const resolveChannel = (hook: AngleHook): HookChannel | 'Other' => {
  if (hook.channel && HOOK_CHANNELS.includes(hook.channel)) return hook.channel;
  const platform = (hook.platform || '').toLowerCase();
  if (!platform) return 'Other';
  const hit = Object.keys(LEGACY_PLATFORM_CHANNEL).find(k => platform.includes(k));
  return hit ? LEGACY_PLATFORM_CHANNEL[hit] : 'Other';
};

const bucketHooks = (hooks: AngleHook[]): Record<HookChannel | 'Other', AngleHook[]> => {
  const buckets: Record<HookChannel | 'Other', AngleHook[]> = { Ads: [], Organic: [], Funnel: [], Other: [] };
  hooks.forEach(h => buckets[resolveChannel(h)].push(h));
  return buckets;
};

// Option chips (goal / tone). Pills, per the radius rule; selected state is solid.
const chip = (active: boolean, activeCls = 'bg-[#0B0B0B] text-white') =>
  `px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all ${active ? activeCls : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`;

const AngleMinerX: React.FC = () => {
  const { t } = useT();
  const { user, profile, refreshProfile } = useAuth();
  const { memberships } = useScope();
  const run = useRunGuard();
  const [product, setProduct] = useState('');
  const [industry, setIndustry] = useState('');
  const [target, setTarget] = useState('');
  const [goal, setGoal] = useState('All');
  const [selectedTones, setSelectedTones] = useState<string[]>([]);
  const [honeypotValue, setHoneypotValue] = useState('');

  const [loading, setLoading] = useState(false);
  const [isTakingLong, setIsTakingLong] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [executionError, setExecutionError] = useState<string | null>(null);
  const [results, setResults] = useState<AngleMinerResults | null>(null);
  const [productName, setProductName] = useState('');
  const [market, setMarket] = useState('');
  const [competitors, setCompetitors] = useState('');
  const [objections, setObjections] = useState('');
  const [brandVoice, setBrandVoice] = useState('');
  const [proofPoints, setProofPoints] = useState('');
  const [pricePoint, setPricePoint] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [activeTab, setActiveTab] = useState<string>(ANGLE_TYPES[0]);

  // Usage Modal State
  const [showUsageModal, setShowUsageModal] = useState(false);
  const [usageReason, setUsageReason] = useState<Exclude<TokenVerdict, 'ok'>>('exhausted');

  const tones = [msg('Direct'), msg('Emotional'), msg('Authority'), msg('Urgent'), msg('Educational')];
  const goals = [msg('Paid Ads'), msg('Organic Content'), msg('Sales Funnel'), msg('All')];

  useEffect(() => {
    let timer: number;
    if (loading) {
      timer = window.setTimeout(() => setIsTakingLong(true), TAKING_LONG_MS);
    } else {
      setIsTakingLong(false);
    }
    return () => clearTimeout(timer);
  }, [loading]);

  // Dev-only: render a sample result (no tokens spent) for screenshots. Dead code in production.
  useEffect(() => {
    if (!isFixtureRequested()) return;
    import('../services/devFixtures').then((m) => {
      setResults(m.ANGLE_MINER_FIXTURE);
      setActiveTab(ANGLE_TYPES[0]);
    });
  }, []);

  const handleToggleTone = (tone: string) => {
    setSelectedTones(prev =>
      prev.includes(tone) ? prev.filter(t => t !== tone) : [...prev, tone]
    );
  };

  const checkTokenAvailability = (): boolean => {
    // Shared guard - see checkTokenBalance in config/access.ts for why the old inline version
    // let an unhydrated profile and low-balance paid accounts through to the paid endpoint.
    const verdict = checkTokenBalance(profile, TOKEN_COSTS.AngleMiner);
    if (verdict === "ok") return true;
    setUsageReason(verdict);
    setShowUsageModal(true);
    return false;
  };

  const handleRun = async () => {
    if (honeypotValue) {
      await SecurityEngine.handleHoneypotTrigger(profile);
      setError(t('Security violation detected.'));
      return;
    }

    if (product.length < 20) {
      setError(t('Provide a more detailed description to ensure high-quality strategic mining.'));
      return;
    }
    if (product.length > MAX_INPUT_CHARS) {
      setError(t('Description is too long ({length}/{max}). Please consolidate.', { length: product.length, max: MAX_INPUT_CHARS }));
      return;
    }
    if (!target || !industry) {
      setError(t('Please define Industry and Target Audience for context-aware analysis.'));
      return;
    }

    // Token Check
    if (!checkTokenAvailability()) return;

    if (profile && profile.is_suspended) {
      setError(t('Account operations suspended.'));
      return;
    }

    const token = run.start();
    setLoading(true);
    setError(null);
    setExecutionError(null);
    setResults(null);
    try {
      const data = await analyzeMarketingAngle({
        productName,
        product,
        target,
        industry,
        market,
        goal,
        tones: selectedTones,
        competitors,
        objections,
        brandVoice,
        proofPoints,
        pricePoint
      }, user?.uid);
      if (!run.isCurrent(token)) return;   // the user stopped waiting; drop the late result
      setResults(data);
      // Open the first angle type that actually has results.
      const firstType = ANGLE_TYPES.find(t => (data.angles || []).some((a: MarketingAngle) => (a.type || 'Emotional') === t)) || ANGLE_TYPES[0];
      setActiveTab(firstType);

      if (user) await refreshProfile();

    } catch (err: any) {
      console.error(err);
      if (!run.isCurrent(token)) return;
      setExecutionError(err.message || t('The analysis was interrupted before it finished. No tokens were deducted.'));
    } finally {
      run.settle();
      if (run.isCurrent(token)) setLoading(false);
    }
  };

  const handleImprove = async (angle: MarketingAngle) => {
    if (!results) return;

    if (profile && profile.tokens <= 0) {
      setUsageReason('exhausted');
      setShowUsageModal(true);
      return;
    }

    const mark = (improving: boolean, extra: Partial<MarketingAngle> = {}) =>
      setResults(prev => prev ? {
        ...prev,
        angles: (prev.angles || []).map(a => a.hook === angle.hook ? { ...a, improving, ...extra } : a)
      } : prev);

    mark(true);

    try {
      const improvedText = await improveAngle(angle.hook, user?.uid);
      mark(false, { improved: improvedText });
      if (user) await refreshProfile();
    } catch (err: any) {
      console.error(err);
      setExecutionError(err.message || t('We could not refine this angle. Please try again in a moment.'));
      mark(false);
    }
  };

  const handleReset = () => {
    setProductName('');
    setProduct('');
    setIndustry('');
    setMarket('');
    setTarget('');
    setGoal('All');
    setSelectedTones([]);
    setResults(null);
    setError(null);
    setExecutionError(null);
    setHoneypotValue('');
  };

  const handleCopy = () => {
    if (results) {
      const text = formatAngleMinerExport(results);
      return copyToClipboard(text);
    }
  };

  const handleExportTxt = () => {
    if (results) {
      const text = formatAngleMinerExport(results);
      downloadAsText("AngleMiner_Report", text);
    }
  };

  const handleExportPDF = () => {
    if (!results) return;
    return exportTextPdf("AngleMiner X Strategic Report", formatAngleMinerExport(results));
  };

  const renderAngleCard = (angle: MarketingAngle) => (
    <Card key={angle.hook} className="group hover:shadow-xl transition-all duration-500">
      <div className="flex flex-wrap justify-between items-start gap-4 mb-8">
        <div className="min-w-0">
          <h3 className="text-xl font-bold text-[#0B0B0B] mb-2">{angle.title}</h3>
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{t('{type} angle', { type: t(angle.type || 'Emotional') })}</p>
        </div>
        <IntelligenceIndicator score={angle.score} />
      </div>

      <div className="space-y-8">
        <div className="p-6 sm:p-8 bg-gray-50 rounded-2xl border border-gray-100">
          <p className="text-[10px] font-bold text-[#E00000] uppercase tracking-widest mb-4">{t('Core hook')}</p>
          <p className="text-lg font-bold text-[#0B0B0B] leading-relaxed">
            "{angle.improved || angle.hook}"
          </p>
          {angle.improved && (
            <div className="mt-4"><Badge tone="green">{t('Refined')}</Badge></div>
          )}
        </div>

        <div>
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-4">{t('Strategic rationale')}</p>
          <p className="text-sm font-medium text-gray-500 leading-relaxed">{angle.rational}</p>
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-6 border-t border-gray-100">
          <button
            onClick={() => handleImprove(angle)}
            disabled={angle.improving}
            className="text-[10px] font-bold text-[#E00000] hover:opacity-60 transition-opacity uppercase tracking-widest disabled:opacity-30"
          >
            {angle.improving ? t('Refining…') : t('Refine angle')}
          </button>
          <CopyButton text={angle.improved || angle.hook} label={t('Copy hook')} className="text-[10px] font-bold text-gray-500 hover:text-[#0B0B0B] transition-colors uppercase tracking-widest" />
        </div>
      </div>
    </Card>
  );

  const isSuspended = profile?.is_suspended;
  // Every paying plan, plus invited members - see canExport. `tier === 'pro'` locked out Team/Agency/Enterprise.
  const isPro = canExport({ profile, memberships });

  return (
    <div className="space-y-12">
      {profile && <TokenStatusBanner tier={profile.tier} tokens={profile.tokens} />}
      <UsageLimitModal
        isOpen={showUsageModal}
        tier={profile?.tier || 'free'}
        reason={usageReason}
        onClose={() => setShowUsageModal(false)}
      />

      <div className="space-y-16">
        <AnimatedSection index={0}>
          <PageHeader
            title={t('AngleMiner X: Psychological Profiling')}
            subtitle={t('Generate marketing angles and psychological hooks. Extract audience triggers to refine your messaging positioning before deployment.')}
          />
          <ExpectedOutcome
            estimatedTime={t('30–60 seconds')}
            analyzes={t('Maps your product and audience to high-conversion psychological angles and platform-ready hooks.')}
            outcomes={[t('Opportunity Angles'), t('Emotional & Fear Angles'), t('Differentiation Angles'), t('Positioning Recommendations'), t('Platform Hooks (Ads / Organic / Funnel)')]}
          />
        </AnimatedSection>

        <AnimatedSection index={1}>
          <Card className="shadow-2xl">
            {isSuspended && <div className="mb-10"><ErrorMessage message={t('Your account is suspended. Analyses are disabled until an administrator restores access.')} /></div>}
            {error && <div className="mb-10"><ErrorMessage message={error} action={{ label: t('Dismiss'), onClick: () => setError(null) }} /></div>}

            {!isSuspended && (
              <form onSubmit={(e) => { e.preventDefault(); handleRun(); }}>
                <HoneypotField value={honeypotValue} onChange={setHoneypotValue} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10">
                  <div className="md:col-span-2">
                    <Input
                      label={t('Product name')}
                      placeholder={t('e.g. MarketBrain OS')}
                      value={productName}
                      onChange={(e) => { setProductName(e.target.value); setError(null); }}
                      hint={<FieldHint example={t('MarketBrain OS.')}>{t('The name of what you’re selling.')}</FieldHint>}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Input
                      label={t('Product / offer description')}
                      placeholder={t('Describe what you’re selling and why it matters…')}
                      value={product}
                      onChange={(e) => { setProduct(e.target.value); setError(null); }}
                      multiline
                      hint={
                        <>
                          <FieldHint example={t('A done-for-you content marketing subscription for busy founders.')}>{t('What it does and the core benefit. The more specific, the sharper the angles.')}</FieldHint>
                          <CharCounter value={product} max={MAX_INPUT_CHARS} />
                        </>
                      }
                    />
                  </div>
                  <div>
                    <Input
                      label={t('Industry')}
                      placeholder={t('e.g. SaaS, E-commerce, Real Estate')}
                      value={industry}
                      onChange={(e) => { setIndustry(e.target.value); setError(null); }}
                      hint={<FieldHint example={t('B2B SaaS.')}>{t('Your sector. It shapes language and proof.')}</FieldHint>}
                    />
                  </div>
                  <div>
                    <Input
                      label={t('Market')}
                      placeholder={t('e.g. North America SMBs, Gen-Z creators')}
                      value={market}
                      onChange={(e) => { setMarket(e.target.value); setError(null); }}
                      hint={<FieldHint example={t('North America SMBs.')}>{t('The segment you’re targeting.')}</FieldHint>}
                    />
                  </div>
                  <div>
                    <Input
                      label={t('Target audience')}
                      placeholder={t('Who is this for? Be specific.')}
                      value={target}
                      onChange={(e) => { setTarget(e.target.value); setError(null); }}
                      hint={<FieldHint example={t('Solo founders running lean teams.')}>{t('The exact person you’re speaking to.')}</FieldHint>}
                    />
                  </div>

                  <div className="mb-8">
                    <p className="text-[11px] font-bold text-gray-500 mb-3 tracking-widest uppercase">{t('Goal')}</p>
                    <div className="flex flex-wrap gap-2">
                      {goals.map(g => (
                        <button key={g} type="button" onClick={() => setGoal(g)} aria-pressed={goal === g} className={chip(goal === g)}>
                          {t(g)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mb-8 md:col-span-2">
                    <p className="text-[11px] font-bold text-gray-500 mb-3 tracking-widest uppercase">{t('Tone profile')}</p>
                    <div className="flex flex-wrap gap-2">
                      {tones.map(tone => (
                        <button key={tone} type="button" onClick={() => handleToggleTone(tone)} aria-pressed={selectedTones.includes(tone)} className={chip(selectedTones.includes(tone), 'bg-[#E00000] text-white shadow-md shadow-[#FF0000]/20')}>
                          {t(tone)}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mb-10">
                  <DisclosureToggle open={showAdvanced} onToggle={() => setShowAdvanced(v => !v)}>{t('Advanced context (optional)')}</DisclosureToggle>
                  <p className="mt-2 mb-6 text-[11px] font-medium text-gray-500 leading-relaxed pl-6">{t('The more context you add, the sharper and more tailored the angles. All optional.')}</p>
                  {showAdvanced && (
                    <div>
                      <Input label={t('Competitors')} placeholder={t('Who else competes for this attention?')} value={competitors} onChange={(e) => setCompetitors(e.target.value)}
                        hint={<FieldHint example={t('Asana, Monday, ClickUp.')}>{t('Rivals to differentiate against.')}</FieldHint>} />
                      <Input label={t('Buyer objections')} placeholder={t('Why might they hesitate?')} value={objections} onChange={(e) => setObjections(e.target.value)} multiline
                        hint={<FieldHint example={t('“Too expensive”, “We already use X”.')}>{t('Doubts the angles should defuse.')}</FieldHint>} />
                      <Input label={t('Brand voice')} placeholder={t('The tone to match')} value={brandVoice} onChange={(e) => setBrandVoice(e.target.value)}
                        hint={<FieldHint example={t('Confident, plain-spoken, a little playful.')}>{t('How the copy should sound.')}</FieldHint>} />
                      <Input label={t('Proof / credibility')} placeholder={t('Results, stats, testimonials to lean on')} value={proofPoints} onChange={(e) => setProofPoints(e.target.value)} multiline
                        hint={<FieldHint example={t('“Used by 4,000 teams”, “2.3× ROI in 30 days”.')}>{t('Evidence the angles can use.')}</FieldHint>} />
                      <Input label={t('Price point')} placeholder={t('e.g. $49/mo')} value={pricePoint} onChange={(e) => setPricePoint(e.target.value)}
                        hint={<FieldHint example={t('$49/mo, or $2k one-time.')}>{t('Shapes how the value is framed.')}</FieldHint>} />
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-6 mt-8">
                  <PrimaryButton
                    type="submit"
                    disabled={loading || run.inFlight || !product || !target || !industry || product.length > MAX_INPUT_CHARS}
                    className="w-full"
                  >
                    {loading ? t('Generating angles…') : run.inFlight ? t('Finishing previous run…') : t('Generate angles')}
                  </PrimaryButton>
                  {!loading && run.inFlight && <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest leading-relaxed text-center">{t(IN_FLIGHT_NOTE)}</p>}
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={handleReset}
                      className="text-[10px] font-bold text-gray-500 hover:text-[#0B0B0B] uppercase tracking-widest transition-colors"
                    >
                      {t('Reset inputs')}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </Card>
        </AnimatedSection>

        {loading && <LoadingState message={t('Analyzing your product and audience…')} isTakingLong={isTakingLong} onCancel={() => { run.stopWaiting(); setLoading(false); }} />}

        {executionError && isSystemBlockError(executionError) ? (
           <SystemBlockState message={executionError} />
        ) : executionError && isNetworkError(executionError) ? (
           <NetworkErrorState message={executionError} onRetry={handleRun} />
        ) : executionError && isRateLimitError(executionError) ? (
           <RateLimitState message={executionError} />
        ) : executionError ? (
           <AnalysisFailureState message={executionError} onRetry={() => setExecutionError(null)} />
        ) : null}

        {!results && !loading && !executionError && (
          <EmptyState
            card
            message={t('No angles yet')}
            submessage={t('Describe your product and target audience above to generate angles and hooks.')}
          />
        )}

        {results && !loading && (
          <ResultContainer>
            <div className="flex flex-wrap justify-between items-end gap-4 mb-4">
              <SectionHeader
                onDark
                title={t('Strategic angles')}
                subtitle={t('Angles ranked by persuasive strength, grouped by psychological type.')}
                className="mb-0"
              />
              <ExportControls
                tone="dark"
                onCopy={handleCopy}
                onExportText={handleExportTxt}
                onExportPDF={handleExportPDF}
                isPro={isPro}
                unsaved={results?.saveError}
              />
            </div>

            <Tabs
              tabs={[...ANGLE_TYPES, 'Hooks & Scripts']}
              activeTab={activeTab}
              onTabChange={setActiveTab}
            />

            <div className="grid grid-cols-1 gap-8">
              {ANGLE_TYPES.includes(activeTab as AngleType) && (
                (() => {
                  const inType = (results.angles || []).filter(a => (a.type || 'Emotional') === activeTab);
                  if (inType.length === 0) {
                    return <EmptyState card message={t('No {type} angles for this input', { type: t(activeTab) })} submessage={t('Try another angle type, or add more product context and run again.')} />;
                  }
                  return inType.map(a => renderAngleCard(a));
                })()
              )}

              {activeTab === 'Hooks & Scripts' && (() => {
                const hooks = results.hooks || [];
                const buckets = bucketHooks(hooks);
                if (hooks.length === 0) {
                  return <EmptyState card message={t('No hooks were generated for this input')} submessage={t('Run the analysis again with a goal selected to get channel-specific hooks.')} />;
                }
                // "Other" only appears when something genuinely failed to classify, so a hook can never
                // be silently dropped the way it was when every one was filtered out of all three columns.
                const columns: (HookChannel | 'Other')[] = [...HOOK_CHANNELS, ...(buckets.Other.length > 0 ? ['Other' as const] : [])];
                return (
                  <div className={`grid grid-cols-1 gap-8 ${columns.length > 3 ? 'md:grid-cols-2 xl:grid-cols-4' : 'md:grid-cols-3'}`}>
                    {columns.map(channel => (
                      <div key={channel} className="space-y-6">
                        <h4 className="text-[10px] font-bold text-[#FF0000] uppercase tracking-widest mb-4 text-center">{t('{channel} hooks', { channel: t(channel) })}</h4>
                        {buckets[channel].length === 0 ? (
                          <p className="text-gray-400 text-xs font-medium text-center py-4">{t('No {channel} hooks for this input.', { channel: t(channel).toLowerCase() })}</p>
                        ) : buckets[channel].map((hook, i) => (
                          <Card key={i}>
                            <div className="space-y-6">
                              {hook.platform && <Badge tone="neutral">{hook.platform}</Badge>}
                              <div>
                                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">{t('Short hook')}</p>
                                <p className="text-sm font-bold text-[#0B0B0B]">"{hook.short}"</p>
                              </div>
                              <div>
                                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">{t('Expanded')}</p>
                                <p className="text-xs text-gray-500 leading-relaxed italic">"{hook.expanded}"</p>
                              </div>
                              <CopyButton text={hook.short + "\n" + hook.expanded} label={t('Copy hook')} className="text-[10px] font-bold text-[#E00000] hover:opacity-60 transition-opacity uppercase tracking-widest border-b border-[#FF0000]/10 pb-1" />
                            </div>
                          </Card>
                        ))}
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          </ResultContainer>
        )}
      </div>
    </div>
  );
};

export default AngleMinerX;
