import React, { useState, useEffect, useMemo } from 'react';
import AnimatedSection from './AnimatedSection';
import {
  PageHeader,
  Card,
  Input,
  PrimaryButton,
  IntelligenceIndicator,
  EmptyState,
  ErrorMessage,
  AnalysisFailureState,
  ExportControls,
  HoneypotField,
  UsageLimitModal,
  Tabs,
  Select,
  Badge,
  ConfirmTapButton,
  DisclosureToggle,
} from './UI';
import { runToolAnalysis, MAX_INPUT_CHARS } from '../services/geminiService';
import { ToolAnalysisResult, TOKEN_COSTS } from '../types';
import { useAuth } from '../context/AuthContext';
import { useScope } from '../context/ScopeContext';
import { copyToClipboard, downloadAsText, exportResultPdf, formatToolResult, downloadAsCSV, toolResultToCSV } from '../services/exportService';
import { SecurityEngine } from '../services/securityEngine';
import { ToolConfig, getToolMeta, getToolGuide } from '../config/toolConfigs';
import { getUserToolAnalyses, ToolAnalysisRecord, deleteGenericAnalysis, saveReport } from '../services/persistenceService';
import { getScoreBand } from '../services/scoreBands';
import { ExpectedOutcome, AnalysisPreview, RunProgress, CharCounter, FieldHint, RunStage, TAKING_LONG_MS, ExampleNotice, ResultOutline } from './ToolGuide';
import { useLocation } from 'react-router-dom';
import { findExample } from '../config/onboardingExamples';
import { ResultItemList } from './ResultSections';
import { track } from '../services/analytics';
import { callCreateShareLink, logUserAction } from '../services/persistenceService';
import { checkTokenBalance, canExport, TokenVerdict } from '../config/access';
import { useRunGuard, IN_FLIGHT_NOTE } from './useRunGuard';
import { useT } from '../i18n/react';
import { formatDate } from '../i18n/core';

const ToolPage: React.FC<{ config: ToolConfig }> = ({ config }) => {
  const { t, tp } = useT();
  const { user, profile, refreshProfile } = useAuth();
  const { scope, memberships } = useScope();
  const run = useRunGuard();

  /* E03: an example carried here by the onboarding overlay, in router state. Keys that do
     not match a field of this tool are ignored rather than stored — a prefill is a set of
     values for THIS form, and `scripts/onboarding.test.ts` fails the build if one drifts. */
  const location = useLocation();
  const example = findExample((location.state as any)?.exampleId);
  const [showExampleNotice, setShowExampleNotice] = useState(Boolean(example));

  const blankValues = useMemo(() => {
    const v: Record<string, string> = {};
    config.inputs.forEach(f => { v[f.key] = f.options ? f.options[0] : ''; });
    return v;
  }, [config]);

  const initialValues = useMemo(() => {
    if (!example || example.path !== `/${config.slug}`) return blankValues;
    const v = { ...blankValues };
    for (const [key, value] of Object.entries(example.prefill)) {
      if (key in v) v[key] = t(value);
    }
    return v;
  }, [blankValues, example, config.slug]);

  const [values, setValues] = useState<Record<string, string>>(initialValues);
  const [honeypotValue, setHoneypotValue] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [loading, setLoading] = useState(false);
  const [runStage, setRunStage] = useState<RunStage>('queued');
  const [isTakingLong, setIsTakingLong] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [executionError, setExecutionError] = useState<string | null>(null);
  const [result, setResult] = useState<ToolAnalysisResult | null>(null);
  const [activeTab, setActiveTab] = useState<string>('');

  const [showUsageModal, setShowUsageModal] = useState(false);
  const [usageReason, setUsageReason] = useState<Exclude<TokenVerdict, 'ok'>>('exhausted');

  // Connected-ecosystem context: prior analyses from related tools (config.worksWith).
  const [priorAnalyses, setPriorAnalyses] = useState<ToolAnalysisRecord[]>([]);
  const [selectedContextId, setSelectedContextId] = useState<string>('');

  // Result-action feedback (Share copied / Deleted).
  const [actionMsg, setActionMsg] = useState<string>('');
  const [savingReport, setSavingReport] = useState(false);
  const [deleted, setDeleted] = useState(false);

  // Phase 6.1: when acting inside a team workspace, let the user choose per-run whether the
  // result is shared with the team or kept private to themselves.
  const inTeamScope = scope.level === 'team' && !!scope.workspaceId;
  const [visibilityChoice, setVisibilityChoice] = useState<'workspace' | 'private'>('workspace');

  const cost = TOKEN_COSTS[config.costKey];
  const primaryField = config.inputs.find(f => f.primary) || config.inputs.find(f => f.multiline) || config.inputs[0];
  const guide = getToolGuide(config);

  // Institutional forms: essentials stay visible; `advanced` fields collapse under a disclosure.
  const essentialFields = config.inputs.filter(f => f.group !== 'advanced');
  const advancedFields = config.inputs.filter(f => f.group === 'advanced');

  // One renderer for both groups (option button-group OR text Input + helper/example + counter).
  const renderField = (field: ToolConfig['inputs'][number]) => (
    field.options ? (
      <div key={field.key} className="mb-6">
        <p className="text-[11px] font-bold text-gray-500 mb-2 tracking-widest uppercase">{t(field.label)}</p>
        {/* grid-cols-1 base: at 390px two columns left ~119px per button for a bold label. */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {field.options.map(opt => (
            <button
              key={opt}
              type="button"
              onClick={() => setField(field.key, opt)}
              aria-pressed={values[field.key] === opt}
              className={`px-4 py-3 rounded-full text-xs font-bold transition-all ${values[field.key] === opt ? 'bg-[#0B0B0B] text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}
            >
              {t(opt)}
            </button>
          ))}
        </div>
        {(field.description || field.example) && (
          <FieldHint example={field.example ? t(field.example) : undefined} className="mt-3">{field.description ? t(field.description) : field.description}</FieldHint>
        )}
      </div>
    ) : (
      <Input
        key={field.key}
        label={t(field.label)}
        placeholder={field.placeholder ? t(field.placeholder) : field.placeholder}
        value={values[field.key] || ''}
        onChange={(e) => setField(field.key, e.target.value)}
        multiline={field.multiline}
        hint={
          (field.description || field.example || field.multiline) ? (
            <>
              {(field.description || field.example) && <FieldHint example={field.example ? t(field.example) : undefined}>{field.description ? t(field.description) : field.description}</FieldHint>}
              {field.multiline && <CharCounter value={values[field.key] || ''} max={field.maxLength || MAX_INPUT_CHARS} />}
            </>
          ) : undefined
        }
      />
    )
  );

  // Reset state when switching between tools (shared component instance).
  useEffect(() => {
    setValues(initialValues);
    setResult(null);
    setError(null);
    setExecutionError(null);
    setHoneypotValue('');
    setActiveTab('');
    setSelectedContextId('');
    // `loading` and the in-flight run were not reset here, so tool A's result landed under tool B.
    run.stopWaiting();
    setLoading(false);
    setRunStage('queued');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config, initialValues]);

  // Load prior analyses from related tools to offer as injectable context.
  useEffect(() => {
    setPriorAnalyses([]);
    if (!user || !config.worksWith || config.worksWith.length === 0) return;
    let cancelled = false;
    getUserToolAnalyses(user.uid).then((rows) => {
      if (cancelled) return;
      setPriorAnalyses(rows.filter((r) => config.worksWith.includes(r.module)));
    });
    return () => { cancelled = true; };
  }, [config, user]);

  useEffect(() => {
    let timer: number;
    if (loading) {
      timer = window.setTimeout(() => setIsTakingLong(true), TAKING_LONG_MS);
    } else {
      setIsTakingLong(false);
    }
    return () => clearTimeout(timer);
  }, [loading]);

  const setField = (key: string, val: string) => setValues(prev => ({ ...prev, [key]: val }));

  /*
   * GTM E01 — the top of the activation funnel (part 03 §7.1).
   *
   * Keyed on the module rather than the mount, because the tool pages share this component:
   * switching tools is a new tool_viewed, and a re-render is not.
   */
  useEffect(() => {
    track('tool_viewed', { tool_slug: config.module });
  }, [config.module]);

  const checkTokenAvailability = (): boolean => {
    // Shared guard - see checkTokenBalance in config/access.ts for why the old inline version
    // let an unhydrated profile and low-balance paid accounts through to the paid endpoint.
    const verdict = checkTokenBalance(profile, cost);
    if (verdict === "ok") return true;
    /*
     * THE MOMENT SOMEBODY WANTED SOMETHING AND COULD NOT HAVE IT — the highest-intent
     * event in the product and, until now, one nothing recorded. `reason` distinguishes a
     * spent balance from an unavailable one (an unhydrated profile), which are different
     * problems: one is a paywall working, the other is a bug wearing its costume.
     */
    track('token_wall_viewed', {
      tool_slug: config.module, reason: verdict, needed: cost, balance: profile?.tokens ?? 0,
    });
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

    const primaryValue = primaryField ? (values[primaryField.key] || '') : '';
    if (primaryValue.trim().length < 20) {
      setError(t('Add more detail to the main input for a high-quality analysis.'));
      return;
    }
    if (primaryValue.length > MAX_INPUT_CHARS) {
      setError(t('Input is too long ({count}/{max}). Please consolidate.', { count: primaryValue.length, max: MAX_INPUT_CHARS }));
      return;
    }

    if (!checkTokenAvailability()) return;

    if (profile && profile.is_suspended) {
      setError(t('Account operations suspended.'));
      return;
    }

    // Build connected-ecosystem context from a selected prior analysis.
    let contextText: string | undefined;
    const selected = priorAnalyses.find((a) => a.id === selectedContextId);
    if (selected) {
      const label = getToolMeta(selected.module)?.label || selected.module;
      const highlights = (selected.result?.sections || [])
        .slice(0, 2)
        .flatMap((s: any) => (s.items || []).slice(0, 3))
        .map((it: any) => (typeof it === 'string' ? it : (it?.insight || '')))
        .filter(Boolean)
        .join('; ');
      contextText = `${label} analysis — ${selected.result?.summary || ''}${highlights ? ' Highlights: ' + highlights : ''}`.trim();
    }

    const startedAt = Date.now();
    track('analysis_started', {
      tool_slug: config.module,
      input_chars: primaryValue.length,
      input_type: /^https?:\/\//i.test(primaryValue.trim()) ? 'url' : 'text',
      context_from: selected ? selected.module : undefined,
      scope_level: scope.level,
    });

    const token = run.start();
    setLoading(true);
    setRunStage('queued');
    setError(null);
    setExecutionError(null);
    setResult(null);
    setActionMsg('');
    setDeleted(false);
    try {
      // Brief "queued" beat before the request so the staged progress reads naturally.
      await new Promise((r) => setTimeout(r, 450));
      setRunStage('running');
      // Stamp the chosen scope: in a team workspace the user can keep a run Private.
      const effectiveScope = inTeamScope && visibilityChoice === 'private' ? { level: 'personal' as const } : scope;
      const data = await runToolAnalysis(config.module, values, user?.uid, contextText, effectiveScope);
      if (!run.isCurrent(token)) return;   // stopped, or the user switched tools
      /*
       * THE EVENT ACTIVATION IS COUNTED ON. Part 03 §6.2 defines activation as two
       * successful runs within seven days — the "Second Decision" — so this must fire on
       * success ONLY, and never on the stopped or switched-away paths above: a run the
       * user abandoned is not a decision they made. The server counts the same thing from
       * `action_logs` (§7.5), which is what an ad-blocker cannot eat; this is the copy
       * that carries the attribution GA4 needs to answer "from which channel".
       */
      track('analysis_completed', {
        tool_slug: config.module,
        tokens_used: cost,
        score: data.score,
        duration_ms: Date.now() - startedAt,
        saved: data.saveError == null,
        /* WHICH RUN THIS IS, because activation is the SECOND one and a funnel that cannot
           tell run 1 from run 4 cannot see it. Read from the profile the run just
           incremented server-side; the profile in hand is the pre-run value, so +1. */
        run_index: Number(profile?.analyses_count || 0) + 1,
      });
      setRunStage('completed');
      setResult(data);
      setActiveTab(data.sections[0]?.title || '');
      if (user) await refreshProfile();
    } catch (err: any) {
      console.error(err);
      if (!run.isCurrent(token)) return;
      /*
       * A failure is a funnel step, not an absence of one. `rate_limited` separates "the
       * product said no" from "the product broke", which are the two different problems a
       * flat completion rate hides.
       */
      const code = String(err?.code || err?.message || 'unknown');
      track('analysis_failed', {
        tool_slug: config.module,
        error_code: code.slice(0, 60),
        rate_limited: /429|rate.?limit|INSUFFICIENT_TOKENS/i.test(code),
        duration_ms: Date.now() - startedAt,
      });
      setExecutionError(err.message || t('The analysis was interrupted before it finished. No tokens were deducted.'));
    } finally {
      run.settle();
      if (run.isCurrent(token)) setLoading(false);
    }
  };

  const exportText = () => (result ? formatToolResult(t(config.title), result) : '');
  const fileBase = `${config.title.replace(/\s+/g, '_')}_Report`;
  const handleCopy = () => copyToClipboard(exportText());
  /*
   * Export is the paid gate's visible edge; every format reports through one place.
   *
   * TWICE, ON PURPOSE, AND THEY ARE NOT THE SAME RECORD. `track` is GA4: it answers "how
   * many exports happened", and an ad-blocker is free to drop it. `logUserAction` is our
   * own ledger: it answers "has THIS person ever exported", which is what ACT-3 needs
   * before it tells somebody they have never used the feature they are paying for. A
   * funnel measured only in the browser would send that email to people who export daily.
   */
  const trackExport = (format: 'txt' | 'csv' | 'pdf') => {
    track('export_clicked', { format, tool_slug: config.module, plan_tier: profile?.tier });
    if (user) {
      logUserAction({ user_id: user.uid, module: config.title, action: 'EXPORT', metadata: { format } })
        .catch(() => undefined);   // a missing log must never cost somebody their download
    }
  };
  const handleExportTxt = () => { trackExport('txt'); downloadAsText(fileBase, exportText()); };
  const handleExportCSV = () => { if (result) { trackExport('csv'); downloadAsCSV(fileBase, toolResultToCSV(result)); } };
  const handleExportPDF = () => {
    if (!result) return undefined;
    trackExport('pdf');
    return exportResultPdf(t('{tool} Report', { tool: t(config.title) }), result);
  };

  /*
   * SHARE IS A LINK NOW, NOT A CLIPBOARD DUMP (GTM part 03 §5).
   *
   * Copying the text to the clipboard was a dead end: the recipient got a wall of prose
   * with no idea what produced it and no way to run one, so the most natural moment of
   * advocacy in the product created nothing. The link opens a server-rendered page with
   * the score, the findings and one invitation to run the same audit.
   *
   * IT FALLS BACK TO THE CLIPBOARD, deliberately. A result that was never saved has no id
   * to share, and so does a run made while the network was failing — and "Share" quietly
   * doing nothing would be worse than the old behaviour it replaces.
   */
  const handleShare = async () => {
    if (!user || !result?.savedId) {
      const copied = await copyToClipboard(exportText());
      setActionMsg(copied ? t('Result copied to clipboard') : t('Copy failed - your browser blocked clipboard access'));
      setTimeout(() => setActionMsg(''), 2500);
      return;
    }
    setActionMsg(t('Creating link…'));
    try {
      const { id, url } = await callCreateShareLink(result.savedId);
      track('share_link_created', { tool_slug: config.module, share_id: id });
      const copied = await copyToClipboard(url);
      setActionMsg(copied ? t('Link copied — {url}', { url }) : url);
    } catch (e: any) {
      /* Named, not swallowed: the daily cap and a missing record are different problems
         and the person can act on only one of them. */
      setActionMsg(e?.message || t('Could not create a link. Your result is safe.'));
    }
    setTimeout(() => setActionMsg(''), 6000);
  };
  // saveReport() existed but had no call sites anywhere, so /reports could never populate and its
  // empty state told users to "save it as a report" - an action that did not exist in the UI.
  const handleSaveReport = async () => {
    if (!user || !result) return;
    setSavingReport(true);
    try {
      await saveReport(user.uid, {
        title: t('{title} — {date}', { title: t(config.title), date: formatDate(new Date()) }),
        report_type: 'analysis',
        content: { score: result.score, verdict: result.verdict, summary: result.summary, sections: result.sections },
      }, scope);
      track('report_created', { tool_slug: config.module, scope_type: scope?.level });
      setActionMsg(t('Saved to Reports'));
    } catch (e: any) {
      console.error(e);
      setActionMsg(e?.message || t('Could not save report'));
    } finally {
      setSavingReport(false);
      setTimeout(() => setActionMsg(''), 3000);
    }
  };
  const handleDelete = async () => {
    // Only claim it is gone once the delete actually resolved. This previously swallowed the error
    // and marked the analysis deleted anyway, so a failed delete looked successful while the record
    // stayed in Firestore and reappeared in History on the next visit.
    if (result?.savedId) {
      try {
        await deleteGenericAnalysis(result.savedId);
      } catch (e: any) {
        console.error(e);
        setActionMsg(e?.message || t('Could not delete this analysis'));
        setTimeout(() => setActionMsg(''), 3000);
        return;
      }
    }
    setDeleted(true);
    setResult(null);
    setActionMsg('');
  };

  const activeSection = result?.sections.find(s => s.title === activeTab) || result?.sections[0];

  return (
    <div className="space-y-10">
      <PageHeader title={t(config.title)} subtitle={t(guide.purpose)} />

      <ExpectedOutcome outcomes={guide.outcomes.map((o) => t(o))} estimatedTime={t(guide.estimatedTime)} analyzes={t(guide.description)} />

      {/* grid-cols-1 is REQUIRED at the base breakpoint: without it the implicit track is `auto`
          (minmax(min-content, max-content)), which is not clamped to the container and lets a long
          child blow the page wider than the viewport. grid-cols-1 emits minmax(0,1fr) (minimum 0). */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* INPUT PANEL */}
        <AnimatedSection index={0}>
          <Card>
            {showExampleNotice && (
              <ExampleNotice
                toolLabel={t(config.title)}
                onClear={() => { setValues(blankValues); setShowExampleNotice(false); }}
              />
            )}
            <div className="space-y-2">
              {essentialFields.map(renderField)}

              {advancedFields.length > 0 && (
                <div className="mb-10">
                  <DisclosureToggle open={showAdvanced} onToggle={() => setShowAdvanced(v => !v)}>{t('Advanced context (optional)')}</DisclosureToggle>
                  <p className="mt-2 mb-6 text-[11px] font-medium text-gray-500 leading-relaxed pl-6">
                    {t('The more context you add here, the deeper and more tailored your analysis. All optional.')}
                  </p>
                  {showAdvanced && <div className="space-y-2">{advancedFields.map(renderField)}</div>}
                </div>
              )}

              {priorAnalyses.length > 0 && (
                <div className="mb-4">
                  <Select
                    label={t('Add context from a prior analysis (optional)')}
                    value={selectedContextId}
                    onChange={setSelectedContextId}
                    options={[
                      { value: '', label: t('None') },
                      ...priorAnalyses.map((a) => ({
                        value: a.id,
                        label: t('{tool} · {date}', { tool: t(getToolMeta(a.module)?.label || a.module), date: formatDate(a.timestamp) }),
                      })),
                    ]}
                    compact
                  />
                  <FieldHint className="mt-2">{t('Feeds a related saved analysis into this tool for connected intelligence.')}</FieldHint>
                </div>
              )}

              {inTeamScope && (
                <div className="mb-8">
                  <p className="text-[11px] font-bold text-gray-500 mb-2 tracking-widest uppercase">{t('Save this analysis as')}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(['workspace', 'private'] as const).map(opt => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setVisibilityChoice(opt)}
                        aria-pressed={visibilityChoice === opt}
                        className={`px-4 py-3 rounded-full text-xs font-bold transition-all ${visibilityChoice === opt ? 'bg-[#0B0B0B] text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}
                      >
                        {opt === 'workspace' ? t('Shared with team') : t('Private to me')}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <HoneypotField value={honeypotValue} onChange={setHoneypotValue} />

              <AnalysisPreview
                inputs={config.inputs.map(f => ({ label: t(f.label), value: values[f.key] || '' }))}
                analysisType={t(guide.analysisType)}
                deliverables={guide.outcomes.length}
                cost={cost}
              />

              {error && <div className="mb-8"><ErrorMessage message={error} /></div>}

              <PrimaryButton onClick={handleRun} disabled={loading || run.inFlight} className="w-full">
                {loading ? t('Analyzing…') : run.inFlight ? t('Finishing previous run…') : t('{verb} ({cost})', { verb: t(config.ctaVerb), cost: tp('{n} token', '{n} tokens', cost) })}
              </PrimaryButton>
              {!loading && run.inFlight && <p className="mt-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest leading-relaxed">{t(IN_FLIGHT_NOTE)}</p>}
            </div>
          </Card>
        </AnimatedSection>

        {/* RESULT PANEL */}
        <div className="space-y-6">
          {executionError && <AnalysisFailureState message={executionError} onRetry={handleRun} />}
          {loading && <RunProgress stage={runStage} isTakingLong={isTakingLong} />}
          {!loading && !result && !executionError && (deleted
            ? <EmptyState card message={t('Analysis deleted')} submessage={t('Run the tool again to generate a new analysis.')} />
            : <ResultOutline sections={guide.outcomes.map((o) => t(o))} />
          )}

          {result && !loading && (
            <>
              <Card accent>
                {(config.scored || result.verdict) && (
                  <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
                    <div className="flex items-center gap-3 flex-wrap">
                      {config.scored && typeof result.score === 'number' && (
                        <>
                          <IntelligenceIndicator score={result.score} />
                          {(() => {
                            const b = getScoreBand(result.score);
                            return (
                              <span className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full border ${b.bgClass} ${b.textClass}`}>
                                {t(b.band)}
                              </span>
                            );
                          })()}
                        </>
                      )}
                    </div>
                    {result.verdict && <Badge tone="dark" wrap>{t(result.verdict)}</Badge>}
                  </div>
                )}
                {result.summary && (
                  <>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-3">{t('Summary')}</p>
                    <p className="text-sm text-gray-600 leading-relaxed font-medium">{result.summary}</p>
                  </>
                )}
                <div className="flex items-center justify-between gap-4 flex-wrap pt-6 mt-6 border-t border-gray-100">
                  <div className="flex items-center gap-4 flex-wrap">
                    {result.savedId ? (
                      <span className="inline-flex items-center gap-2 text-[10px] font-bold text-green-600 uppercase tracking-widest">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-500" /> {t('Saved')}
                      </span>
                    ) : result.saveError ? (
                      <span className="inline-flex items-center gap-2 text-[10px] font-bold text-[#E00000] uppercase tracking-widest" role="alert">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#FF0000]" /> {t('Not saved to History')}
                      </span>
                    ) : null}
                    <button onClick={handleRun} className="text-[10px] font-bold text-gray-500 hover:text-[#0B0B0B] uppercase tracking-widest transition-colors">{t('Rerun')}</button>
                    <button onClick={handleShare} className="text-[10px] font-bold text-gray-500 hover:text-[#0B0B0B] uppercase tracking-widest transition-colors">{t('Share')}</button>
                    <button onClick={handleSaveReport} disabled={savingReport} className="text-[10px] font-bold text-gray-500 hover:text-[#0B0B0B] uppercase tracking-widest transition-colors disabled:opacity-40">
                      {savingReport ? t('Saving…') : t('Save as report')}
                    </button>
                    <ConfirmTapButton onConfirm={handleDelete} className="text-[10px] font-bold text-gray-500 hover:text-[#FF0000] uppercase tracking-widest transition-colors" />
                    {actionMsg && <span className="text-[10px] font-bold text-green-600 uppercase tracking-widest">{actionMsg}</span>}
                  </div>
                  <ExportControls
                    onCopy={handleCopy}
                    onExportText={handleExportTxt}
                    onExportCSV={handleExportCSV}
                    onExportPDF={handleExportPDF}
                    isPro={canExport({ profile, memberships })}
                    unsaved={result.saveError}
                  />
                </div>
              </Card>

              {result.sections.length > 0 && (
                <Card>
                  <Tabs
                    tone="light"
                    tabs={result.sections.map(s => s.title)}
                    activeTab={activeSection?.title || ''}
                    /* The spec's `result_section_expanded`: sections are tabs here, so
                       "opened" is a tab change. The first section is open on arrival and
                       nobody chose it, so it is not an event. */
                    onTabChange={(title: string) => {
                      setActiveTab(title);
                      track('result_section_expanded', { tool_slug: config.module, section: title });
                    }}
                  />
                  {activeSection && <ResultItemList items={activeSection.items} />}
                </Card>
              )}
            </>
          )}
        </div>
      </div>

      <UsageLimitModal
        isOpen={showUsageModal}
        tier={profile?.tier || 'free'}
        reason={usageReason}
        onClose={() => setShowUsageModal(false)}
      />
    </div>
  );
};

export default ToolPage;
