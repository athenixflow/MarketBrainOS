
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
  Badge,
  ErrorMessage,
  ExportControls,
  HoneypotField,
  UsageLimitModal,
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
import { runTestLabComparison, MAX_INPUT_CHARS } from '../services/geminiService';
import { TestLabResults, TestLabVariant, TOKEN_COSTS } from '../types';
import { useAuth } from '../context/AuthContext';
import { copyToClipboard, downloadAsText, exportTextPdf, formatTestLabExport } from '../services/exportService';
import { SecurityEngine } from '../services/securityEngine';
import { isFixtureRequested } from '../services/devFixtures';
import { checkTokenBalance, canExport, TokenVerdict } from '../config/access';
import { useScope } from '../context/ScopeContext';
import { useRunGuard, IN_FLIGHT_NOTE } from '../components/useRunGuard';
import { resolveWinner } from '../services/resultItems';
import { useT } from '../i18n/react';
import { msg } from '../i18n/core';

const chip = (active: boolean) =>
  `px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all ${active ? 'bg-[#0B0B0B] text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`;

const TestLabPro: React.FC = () => {
  const { t } = useT();
  const { user, profile, refreshProfile } = useAuth();
  const { memberships } = useScope();
  const run = useRunGuard();
  const [comparisonType, setComparisonType] = useState('Angles');
  const [variants, setVariants] = useState<string[]>(['', '']);
  const [loading, setLoading] = useState(false);
  const [isTakingLong, setIsTakingLong] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [executionError, setExecutionError] = useState<string | null>(null);
  const [results, setResults] = useState<TestLabResults | null>(null);
  const [honeypotValue, setHoneypotValue] = useState('');
  const [audience, setAudience] = useState('');
  const [goal, setGoal] = useState('');
  const [channel, setChannel] = useState('');
  const [product, setProduct] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Usage Modal State
  const [showUsageModal, setShowUsageModal] = useState(false);
  const [usageReason, setUsageReason] = useState<Exclude<TokenVerdict, 'ok'>>('exhausted');

  const comparisonTypes = [msg('Angles'), msg('Hooks'), msg('Headlines'), msg('Ad Copy')];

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
    import('../services/devFixtures').then((m) => setResults(m.TESTLAB_FIXTURE));
  }, []);

  const handleAddVariant = () => {
    if (variants.length < 5) {
      setVariants([...variants, '']);
    }
  };

  const handleUpdateVariant = (index: number, value: string) => {
    const newVariants = [...variants];
    newVariants[index] = value;
    setVariants(newVariants);
    setError(null);
  };

  const handleReset = () => {
    setVariants(['', '']);
    setResults(null);
    setError(null);
    setExecutionError(null);
    setHoneypotValue('');
  };

  const getSimilarityScore = (s1: string, s2: string) => {
    const words1 = new Set(s1.toLowerCase().split(/\s+/));
    const words2 = new Set(s2.toLowerCase().split(/\s+/));
    const intersection = new Set([...words1].filter(x => words2.has(x)));
    return intersection.size / Math.max(words1.size, words2.size);
  };

  const checkTokenAvailability = (): boolean => {
    // Shared guard - see checkTokenBalance in config/access.ts for why the old inline version
    // let an unhydrated profile and low-balance paid accounts through to the paid endpoint.
    const verdict = checkTokenBalance(profile, TOKEN_COSTS.TestLab);
    if (verdict === "ok") return true;
    setUsageReason(verdict);
    setShowUsageModal(true);
    return false;
  };

  const handleRunTest = async () => {
    if (honeypotValue) {
      await SecurityEngine.handleHoneypotTrigger(profile);
      setError(t('Security violation detected.'));
      return;
    }

    const normalizedVariants = variants
      .map(v => v.trim())
      .filter(v => v !== '');

    const uniqueVariants: string[] = Array.from(new Set(normalizedVariants));

    if (uniqueVariants.length < 2) {
      setError(t('Please provide at least two unique variations for comparison.'));
      return;
    }

    if (normalizedVariants.some(v => v.length > MAX_INPUT_CHARS)) {
      setError(t('A variation exceeds character limits ({max}). Please consolidate.', { max: MAX_INPUT_CHARS }));
      return;
    }

    if (normalizedVariants.length !== uniqueVariants.length) {
      setError(t('Duplicate variations detected. Please ensure all options are distinct.'));
      return;
    }

    // Token Check
    if (!checkTokenAvailability()) return;

    if (profile && profile.is_suspended) {
      setError(t('Account operations suspended.'));
      return;
    }

    // Check for extreme similarity
    for (let i = 0; i < uniqueVariants.length; i++) {
      for (let j = i + 1; j < uniqueVariants.length; j++) {
        if (getSimilarityScore(uniqueVariants[i], uniqueVariants[j]) > 0.85) {
          setError(t('These variations are very similar. Consider testing clearer differences for more definitive results.'));
          return;
        }
      }
    }

    const token = run.start();
    setLoading(true);
    setError(null);
    setExecutionError(null);
    setResults(null);
    try {
      const data = await runTestLabComparison(comparisonType, uniqueVariants, user?.uid, { audience, goal, channel, product });
      if (!run.isCurrent(token)) return;
      setResults(data);

      if (user) await refreshProfile();

    } catch (err: any) {
      console.error(err);
      if (!run.isCurrent(token)) return;
      setExecutionError(err.message || t('The comparison was interrupted before it finished. No tokens were deducted.'));
    } finally {
      run.settle();
      if (run.isCurrent(token)) setLoading(false);
    }
  };

  const handleCopy = () => {
    if (results) {
      const text = formatTestLabExport(results);
      return copyToClipboard(text);
    }
  };

  const handleExportTxt = () => {
    if (results) {
      const text = formatTestLabExport(results);
      downloadAsText("TestLab_Report", text);
    }
  };

  const handleExportPDF = () => {
    if (!results) return;
    return exportTextPdf("TestLab Pro Performance Report", formatTestLabExport(results));
  };

  // Shared with Workflow - see resolveWinner for why exact label equality is not enough.
  const scoredVariants = results?.variants || [];
  const winningVariant = results ? resolveWinner(scoredVariants, results.winnerLabel) : null;
  // Fallback label when the model omits one: the same letter the input field carried ("Variant A"),
  // keyed on the variant's position in the response (which the prompt requires to match input order),
  // never on its position in the score-sorted list below.
  const variantLabel = (v: TestLabVariant) =>
    v.label || t('Variant {letter}', { letter: String.fromCharCode(65 + Math.max(0, scoredVariants.indexOf(v))) });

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
            title={t('TestLab Pro: Comparative Review')}
            subtitle={t('Compare headlines, hooks and ad copy side by side. Each variation is scored against conversion-copywriting principles, with the strongest named and explained.')}
          />
          <ExpectedOutcome
            estimatedTime={t('30–60 seconds')}
            analyzes={t('Scores each variation on persuasive strength and names the strongest, with the reasoning, before you spend a cent on testing.')}
            outcomes={[t('Variation Scores'), t('Strongest Variation'), t('The Reasoning'), t('Optimization Notes')]}
          />
        </AnimatedSection>

        <AnimatedSection index={1}>
          <Card className="shadow-2xl">
            {isSuspended && <div className="mb-10"><ErrorMessage message={t('Your account is suspended. Analyses are disabled until an administrator restores access.')} /></div>}
            {error && <div className="mb-10"><ErrorMessage message={error} action={{ label: t('Dismiss'), onClick: () => setError(null) }} /></div>}

            {!isSuspended && (
              <form onSubmit={(e) => { e.preventDefault(); handleRunTest(); }}>
                <HoneypotField value={honeypotValue} onChange={setHoneypotValue} />
                <div className="mb-8">
                  <p className="text-[11px] font-bold text-gray-500 mb-3 tracking-widest uppercase">{t('Comparison type')}</p>
                  <div className="flex flex-wrap gap-2">
                    {comparisonTypes.map(ct => (
                      <button key={ct} type="button" onClick={() => setComparisonType(ct)} aria-pressed={comparisonType === ct} className={chip(comparisonType === ct)}>
                        {t(ct)}
                      </button>
                    ))}
                  </div>
                </div>

                <p className="mb-8 text-[11px] font-medium text-gray-600 leading-relaxed">{t('Paste 2 to 5 versions you want to compare. We score each one, name the strongest and explain why.')}<span className="text-gray-500"> {t('e.g. two headline options, or two ad primary texts.')}</span></p>

                <div>
                  {variants.map((v, i) => (
                    <Input
                      key={i}
                      label={t('Variant {letter}', { letter: String.fromCharCode(65 + i) })}
                      placeholder={t('Enter {type} content…', { type: t(comparisonType).toLowerCase() })}
                      value={v}
                      onChange={(e) => handleUpdateVariant(i, e.target.value)}
                      multiline
                      hint={<CharCounter value={v} max={MAX_INPUT_CHARS} />}
                    />
                  ))}
                </div>

                <div className="mt-2 mb-2">
                  <DisclosureToggle open={showAdvanced} onToggle={() => setShowAdvanced(v => !v)}>{t('Advanced context (optional)')}</DisclosureToggle>
                  <p className="mt-2 mb-6 text-[11px] font-medium text-gray-500 leading-relaxed pl-6">{t('Context makes the review sharper and the explanation more useful. All optional.')}</p>
                  {showAdvanced && (
                    <div>
                      <Input label={t('Target audience')} placeholder={t('Who will see these?')} value={audience} onChange={(e) => setAudience(e.target.value)}
                        hint={<FieldHint example={t('Cold Meta traffic, first-time buyers.')}>{t('Who you’re testing against.')}</FieldHint>} />
                      <Input label={t('Desired action')} placeholder={t('What should a winner drive?')} value={goal} onChange={(e) => setGoal(e.target.value)}
                        hint={<FieldHint example={t('Click through to the offer.')}>{t('The action a winning variant should produce.')}</FieldHint>} />
                      <Input label={t('Channel / placement')} placeholder={t('Where these run')} value={channel} onChange={(e) => setChannel(e.target.value)}
                        hint={<FieldHint example={t('Meta feed, email subject line.')}>{t('The placement and its constraints.')}</FieldHint>} />
                      <Input label={t('Product / offer')} placeholder={t('What’s being promoted')} value={product} onChange={(e) => setProduct(e.target.value)}
                        hint={<FieldHint example={t('A $29/mo analytics tool.')}>{t('What the variants are selling.')}</FieldHint>} />
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-8 mt-8">
                  <div className="flex flex-wrap justify-between items-center gap-4">
                    {variants.length < 5 ? (
                      <button
                        type="button"
                        onClick={handleAddVariant}
                        className="text-[10px] font-bold text-[#E00000] uppercase tracking-widest hover:opacity-60 transition-opacity"
                      >
                        {t('+ Add variant')}
                      </button>
                    ) : <div />}
                    <button
                      type="button"
                      onClick={handleReset}
                      className="text-[10px] font-bold text-gray-500 hover:text-[#0B0B0B] uppercase tracking-widest transition-colors"
                    >
                      {t('Reset test')}
                    </button>
                  </div>

                  <PrimaryButton
                    type="submit"
                    disabled={loading || run.inFlight || variants.filter(v => v.trim() !== '').length < 2 || variants.some(v => v.length > MAX_INPUT_CHARS)}
                    className="w-full"
                  >
                    {loading ? t('Comparing variations…') : run.inFlight ? t('Finishing previous run…') : t('Run test')}
                  </PrimaryButton>
                  {!loading && run.inFlight && <p className="mt-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest leading-relaxed text-center">{t(IN_FLIGHT_NOTE)}</p>}
                </div>
              </form>
            )}
          </Card>
        </AnimatedSection>

        {loading && <LoadingState message={t('Scoring your variations…')} isTakingLong={isTakingLong} onCancel={() => { run.stopWaiting(); setLoading(false); }} />}

        {executionError && isSystemBlockError(executionError) ? (
           <SystemBlockState message={executionError} />
        ) : executionError && isNetworkError(executionError) ? (
           <NetworkErrorState message={executionError} onRetry={handleRunTest} />
        ) : executionError && isRateLimitError(executionError) ? (
           <RateLimitState message={executionError} />
        ) : executionError ? (
           <AnalysisFailureState message={executionError} onRetry={() => setExecutionError(null)} />
        ) : null}

        {!results && !loading && !executionError && (
          <EmptyState
            card
            message={t('No comparison yet')}
            submessage={t('Add at least two variations above and run the comparison to see which is strongest.')}
          />
        )}

        {results && !loading && (
          <ResultContainer>
            <div className="flex flex-wrap justify-between items-end gap-4 mb-4">
              <SectionHeader
                onDark
                title={t('Comparative review')}
                subtitle={t('A strength score for each variation, and why the strongest one wins.')}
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

            {/* Heading and body are guarded together: an unmatched winner used to leave the heading
                painted over an empty quote block. */}
            {winningVariant && (
              <div className="mb-12">
                <p className="text-[10px] font-bold text-[#FF0000] uppercase tracking-widest mb-6 text-center">{t('Strongest variation')}</p>
                <Card accent className="!border-[#FF0000]/10 !bg-[#FFF9F9] shadow-2xl">
                  <div className="flex flex-wrap justify-between items-start gap-6 mb-8">
                    <div className="min-w-0">
                      <h3 className="text-2xl sm:text-3xl font-bold text-[#0B0B0B] tracking-tight mb-2">
                        {t('{label} is the strongest variation', { label: variantLabel(winningVariant) })}
                      </h3>
                      <div className="flex items-center gap-3">
                        <div className="w-1.5 h-1.5 rounded-full bg-[#FF0000]" />
                        <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{t('Highest score on copywriting principles')}</span>
                      </div>
                    </div>
                    <IntelligenceIndicator score={winningVariant.score} />
                  </div>
                  {winningVariant.text && (
                    <div className="p-6 sm:p-8 bg-white rounded-2xl border border-[#FF0000]/5 text-xl sm:text-2xl font-bold text-[#0B0B0B] leading-relaxed mb-8 shadow-inner">
                      "{winningVariant.text}"
                    </div>
                  )}
                  {results.explanation && (
                    <div className="p-6 bg-gray-50/50 rounded-2xl border border-gray-100 text-gray-500 leading-relaxed font-medium whitespace-pre-wrap">
                      {results.explanation}
                    </div>
                  )}
                </Card>
              </div>
            )}

            {/* Per-variant scores: promised by the "Variation Scores" deliverable and present in the
                data (and in the export), but never rendered anywhere until now. */}
            {scoredVariants.length > 0 && (
              <div className="mb-12">
                <p className="text-[10px] font-bold text-[#FF0000] uppercase tracking-widest mb-6 text-center">{t('All variation scores')}</p>
                <div className="space-y-4">
                  {[...scoredVariants].sort((a, b) => (b.score || 0) - (a.score || 0)).map((v, i) => {
                    const isWinner = v === winningVariant;
                    return (
                      <Card key={i} className={isWinner ? '!border-[#FF0000]/20' : ''}>
                        <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <p className="text-sm font-bold text-[#0B0B0B]">{variantLabel(v)}</p>
                            {isWinner && <Badge tone="red">{t('Winner')}</Badge>}
                          </div>
                          <span className="text-sm font-black text-[#0B0B0B] tabular-nums">{v.score ?? '–'}<span className="text-gray-500 font-bold">/100</span></span>
                        </div>
                        {v.text && <p className="text-sm text-gray-600 leading-relaxed">"{v.text}"</p>}
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}

            {scoredVariants.length === 0 && (
              <EmptyState
                card
                message={t('No variations were scored for this input')}
                submessage={t('Try rerunning with more distinct variants.')}
              />
            )}
          </ResultContainer>
        )}
      </div>
    </div>
  );
};

export default TestLabPro;
