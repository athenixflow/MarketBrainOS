
import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PageHeader, Card, PrimaryButton, SecondaryButton, UpgradeCard, LockedFeatureCard,
  TokenStatusBanner, TokenHistoryModal, PaymentHistoryModal, EmptyState,
  Stat, SectionLabel, Skeleton, ErrorMessage, Badge,
} from '../components/UI';
import AnimatedSection from '../components/AnimatedSection';
import SubscriptionPanel from '../components/SubscriptionPanel';
import { itemText } from '../components/ResultSections';
import { useAuth } from '../context/AuthContext';
import { useScope } from '../context/ScopeContext';
import {
  replayOnboarding,
  getAnalysesForScope, getReportsForScope, getUserActionLogs,
  ToolAnalysisRecord,
} from '../services/persistenceService';
import { Report, ActionLogEntry } from '../types';
import { NAV_SUITES, TOOL_CONFIG_LIST, TOOL_COUNT, getToolMeta } from '../config/toolConfigs';
import { greetingName } from '../config/auth';
import { canSeeFeature, tierAtLeast, isPaidTier } from '../config/access';
import { PLAN_META } from '../config/pricingConfig';
import { useT } from '../i18n/react';
import { msg, formatDate } from '../i18n/core';

// Resolve a server module key to a friendly tool label (covers generic + bespoke modules).
const moduleLabel = (m: string): string =>
  getToolMeta(m)?.label || m.replace(/_.*/, '').replace(/([A-Z])/g, ' $1').trim() || m;

// Text link used under empty states on this page (inside a white Card).
const inlineLink = 'text-[10px] font-bold text-[#E00000] uppercase tracking-widest hover:opacity-60 transition-opacity border-b border-[#FF0000]/20 pb-1';
// Quiet text actions that sit on the page background under the welcome card.
const quietAction = 'text-[10px] font-bold text-gray-400 hover:text-white uppercase tracking-widest transition-colors';

const Dashboard: React.FC = () => {
  const { t, tp } = useT();
  const { user, profile, refreshProfile } = useAuth();
  const { scope, memberships } = useScope();
  const navigate = useNavigate();
  const accessCtx = { profile, memberships };

  const [showHistory, setShowHistory] = useState(false);
  const [showReceipts, setShowReceipts] = useState(false);

  // Intelligence data for the ACTIVE scope (same readers as History/Reports, so the dashboard agrees
  // with them). In personal scope the analyses reader also folds in the bespoke tools (Angle Miner,
  // Conversion Doctor, TestLab), which write to their own collections and were missing from
  // "Recent activity" while this page read tool_analysis_results directly.
  const [analyses, setAnalyses] = useState<ToolAnalysisRecord[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [logs, setLogs] = useState<ActionLogEntry[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  // Bumped by the retry action so the effect below re-runs with the same cancellation guard.
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    if (!user) return;
    setLoadingData(true);
    setLoadError(null);
    Promise.all([
      getAnalysesForScope(user.uid, scope),
      getReportsForScope(user.uid, scope),
      getUserActionLogs(user.uid),
    ])
      .then(([a, r, l]) => {
        if (!active) return;
        setAnalyses(a); setReports(r); setLogs(l);
      })
      .catch((e) => {
        console.error(e);
        if (active) setLoadError(msg('We could not load your dashboard data. Please try again.'));
      })
      .finally(() => { if (active) setLoadingData(false); });
    return () => { active = false; };
  }, [user, scope, reloadTick]);

  const retryLoad = () => setReloadTick((t) => t + 1);

  const handleReplayTour = async () => {
    if (!user) return;
    await replayOnboarding(user.uid);
    await refreshProfile();
  };

  // --- Derived intelligence (client-side rollups; no backend work) ---
  const metrics = useMemo(() => {
    const moduleCounts = new Map<string, number>();
    analyses.forEach(a => moduleCounts.set(a.module, (moduleCounts.get(a.module) || 0) + 1));
    const mostUsed = [...moduleCounts.entries()]
      .map(([module, count]) => ({ module, count, label: moduleLabel(module) }))
      .sort((x, y) => y.count - x.count);

    const tokensUsed = logs.reduce(
      (n, l) => n + (l.status !== 'failed_refunded' && l.tokens_used ? l.tokens_used : 0), 0);

    const insightsGenerated = analyses.reduce(
      (n, a) => n + (Array.isArray(a.result?.sections) ? a.result.sections.length : 0), 0);

    const usedModules = new Set(analyses.map(a => a.module));
    const unusedTool = TOOL_CONFIG_LIST.find(t => !usedModules.has(t.module));

    const topModule = mostUsed[0]?.module;
    const recommended = topModule
      ? (TOOL_CONFIG_LIST.find(t => t.worksWith.includes(topModule) && !usedModules.has(t.module))
         || TOOL_CONFIG_LIST.find(t => t.worksWith.includes(topModule)))
      : TOOL_CONFIG_LIST[0];

    // Latest "Recommendations" section, if any, from the most recent analysis.
    const latest = analyses[0];
    const recSection = Array.isArray(latest?.result?.sections)
      ? latest.result.sections.find((s: any) => /recommend/i.test(s.title))
      : null;

    return { mostUsed, tokensUsed, insightsGenerated, unusedTool, recommended, recSection, topLabel: mostUsed[0]?.label };
  }, [analyses, logs]);

  const recentActivity = useMemo(() => {
    const items: { kind: string; label: string; ts: number }[] = [];
    analyses.slice(0, 6).forEach(a => items.push({ kind: msg('Analysis'), label: moduleLabel(a.module), ts: new Date(a.timestamp || 0).getTime() }));
    reports.slice(0, 6).forEach(r => items.push({ kind: msg('Report'), label: r.title || msg('Report'), ts: r.created_at ? new Date(r.created_at).getTime() : 0 }));
    return items.sort((a, b) => b.ts - a.ts).slice(0, 6);
  }, [analyses, reports]);

  const displayName = greetingName(profile);
  const tier = profile?.tier || 'free';
  const tierLabel = t(PLAN_META[tier]?.name || tier);
  const tokens = profile?.tokens ?? 0;
  const hasData = analyses.length > 0 || reports.length > 0;

  // The plan belongs to the ACCOUNT, not to the scope being viewed: a Free member browsing a Team
  // workspace still sees "Free" here. Naming the active scope next to it keeps the two from being
  // confused. Same derivation as ScopeSwitcher; memberships carry no client names, so a client scope
  // is labelled by its parent agency.
  const scopeName = (() => {
    if (scope.level === 'personal') return null;
    const m = memberships.find((x) =>
      (scope.level === 'team' && x.family === 'workspace' && x.containerId === scope.workspaceId) ||
      (scope.level === 'enterprise' && x.family === 'enterprise' && x.containerId === scope.enterpriseId) ||
      (scope.level === 'client' && x.family === 'agency' && x.containerId === scope.agencyId));
    const name = m?.name || t('Workspace');
    return scope.level === 'client' ? t('{name} (client)', { name }) : name;
  })();

  // Next collaboration tier the account has NOT unlocked yet, shown as an upsell card.
  const lockedFeature =
    !canSeeFeature('teamWorkspace', accessCtx) ? { title: t('Team Workspace'), planLabel: t('Team'), description: t('Unlock shared workspaces, member roles, and team analytics to collaborate on intelligence.') }
    : !canSeeFeature('agencyHub', accessCtx) ? { title: t('Agency Hub'), planLabel: t('Agency'), description: t('Manage multiple clients with isolated workspaces, assignments, and per-client reporting.') }
    : !canSeeFeature('enterpriseSuite', accessCtx) ? { title: t('Enterprise Suite'), planLabel: t('Enterprise'), description: t('Aggregate organization-wide intelligence with health scores, forecasts, and executive briefings.') }
    : null;

  const scrollToTools = () => document.getElementById('tools-section')?.scrollIntoView({ behavior: 'smooth' });

  // Gated quick actions (hidden = hidden everywhere; same access context as the sidebar).
  const quickActions: { label: string; onClick?: () => void; to?: string; primary?: boolean }[] = [
    { label: t('Run new analysis'), onClick: scrollToTools, primary: true },
    { label: t('View history'), to: '/history' },
    { label: t('Open reports'), to: '/reports' },
    /* Packs are bought through checkout on the store; the server credits them from the payment webhook. */
    ...(isPaidTier(tier) ? [{ label: t('Buy tokens'), to: '/store' }] : []),
    ...(!tierAtLeast(tier, 'team') ? [{ label: t('Upgrade plan'), to: '/pricing' }] : []),
  ];

  const insightGrid = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6';

  return (
    <div>
      {/* The banner renders nothing for a Pro account with a healthy balance; `empty:hidden` drops the
          wrapper (and its margin) in that case so the page does not start with a blank 32px strip. */}
      {profile && (
        <div className="mb-8 empty:hidden">
          <TokenStatusBanner tier={profile.tier} tokens={profile.tokens} />
        </div>
      )}
      {showHistory && <TokenHistoryModal onClose={() => setShowHistory(false)} />}
      {showReceipts && <PaymentHistoryModal onClose={() => setShowReceipts(false)} />}

      <div className="space-y-20">
        {/* ===================== ROW 1: WELCOME ===================== */}
        <AnimatedSection index={0}>
          <PageHeader
            title={displayName ? t('Welcome back, {name}', { name: displayName }) : t('Welcome back')}
            subtitle={t('Track your activity, surface insights, and launch your next analysis.')}
          />

          {loadError && (
            <ErrorMessage message={t(loadError)} action={{ label: t('Retry'), onClick: retryLoad }} className="mb-8" />
          )}

          <Card dark className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-8">
            <div className="flex flex-wrap items-center gap-x-12 gap-y-6">
              <Stat
                tone="dark"
                label={t('Account plan')}
                value={
                  <span className="inline-flex items-center gap-3">
                    {tierLabel}
                    {tier !== 'free' && <Badge tone="red">{t('Active')}</Badge>}
                  </span>
                }
                sub={scopeName ? <span className="block max-w-[220px] truncate" title={scopeName}>{t('Viewing {name}', { name: scopeName })}</span> : undefined}
              />
              <Stat
                tone="dark"
                label={t('Token balance')}
                value={<span className={tokens === 0 ? 'text-red-500' : undefined}>{tokens}</span>}
              />
              <div className="hidden sm:flex gap-12">
                {loadingData ? (
                  <>
                    <div><Skeleton tone="dark" className="h-3 w-16 mb-3" /><Skeleton tone="dark" className="h-7 w-10" /></div>
                    <div><Skeleton tone="dark" className="h-3 w-16 mb-3" /><Skeleton tone="dark" className="h-7 w-10" /></div>
                  </>
                ) : (
                  <>
                    <Stat tone="dark" label={t('Analyses')} value={analyses.length} />
                    <Stat tone="dark" label={t('Reports')} value={reports.length} />
                  </>
                )}
              </div>
            </div>

            {/* Quick actions (gated) */}
            {/* An even grid: wrapped as a flex row they broke 1 + 3 or 3 + 1 depending on the label lengths. */}
            <div data-quick-actions className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3 lg:w-[28rem] lg:ml-auto">
              {quickActions.map((qa) => qa.primary
                ? <PrimaryButton key={qa.label} size="sm" className="w-full" to={qa.to} onClick={qa.onClick}>{qa.label}</PrimaryButton>
                : <SecondaryButton key={qa.label} size="sm" tone="dark" className="w-full" to={qa.to} onClick={qa.onClick}>{qa.label}</SecondaryButton>)}
            </div>
          </Card>

          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
            <button onClick={() => setShowHistory(true)} className={quietAction}>{t('View usage history')}</button>
            {isPaidTier(tier) && <button onClick={() => setShowReceipts(true)} className={quietAction}>{t('View receipts')}</button>}
            <button onClick={handleReplayTour} className={quietAction}>{t('Replay tour')}</button>
          </div>
        </AnimatedSection>

        {/* ===================== ROW 2: AI INSIGHTS ===================== */}
        <AnimatedSection as="section" index={1}>
          <SectionLabel>{t('AI insights')}</SectionLabel>
          {loadingData ? (
            <div className={insightGrid} aria-busy="true">
              {[0, 1, 2].map((i) => (
                <Card key={i}>
                  <Skeleton className="h-3 w-28 mb-4" />
                  <Skeleton className="h-6 w-40 mb-3" />
                  <Skeleton className="h-3 w-48" />
                </Card>
              ))}
            </div>
          ) : hasData ? (
            <div className={insightGrid}>
              <Card accent>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3">{t('Most active tool')}</p>
                <p className="text-xl font-bold text-[#0B0B0B] tracking-tight">{metrics.topLabel ? t(metrics.topLabel) : t('None yet')}</p>
                <p className="text-[11px] text-gray-500 mt-2 font-medium">{t('Your most-used analysis so far.')}</p>
              </Card>
              <Card>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3">{t('Recommended next')}</p>
                {metrics.recommended ? (
                  <Link to={`/${metrics.recommended.slug}`} className="text-xl font-bold text-[#0B0B0B] tracking-tight hover:text-[#FF0000] transition-colors">{t(metrics.recommended.navLabel)}</Link>
                ) : <p className="text-xl font-bold text-[#0B0B0B]">{t('None yet')}</p>}
                <p className="text-[11px] text-gray-500 mt-2 font-medium">{t('Pairs well with your recent work.')}</p>
              </Card>
              <Card>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3">{t('Unused opportunity')}</p>
                {metrics.unusedTool ? (
                  <Link to={`/${metrics.unusedTool.slug}`} className="text-xl font-bold text-[#0B0B0B] tracking-tight hover:text-[#FF0000] transition-colors">{t(metrics.unusedTool.navLabel)}</Link>
                ) : <p className="text-xl font-bold text-[#0B0B0B]">{t('All tools explored')}</p>}
                <p className="text-[11px] text-gray-500 mt-2 font-medium">{t('A tool you have not tried yet.')}</p>
              </Card>
            </div>
          ) : (
            <EmptyState
              card
              message={t('Run your first analysis to start building your business profile')}
              submessage={t('As you use the tools, this space fills with personalized recommendations and next steps.')}
              action={<button onClick={scrollToTools} className={inlineLink}>{t('Browse tools →')}</button>}
            />
          )}
        </AnimatedSection>

        {/* ===================== ROW 3: PERFORMANCE METRICS ===================== */}
        <AnimatedSection as="section" index={2}>
          <SectionLabel>{t('Performance metrics')}</SectionLabel>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" aria-busy={loadingData || undefined}>
            {loadingData ? (
              [0, 1, 2, 3].map((i) => (
                <Card key={i}>
                  <Skeleton className="h-3 w-24 mb-4" />
                  <Skeleton className="h-8 w-16" />
                </Card>
              ))
            ) : (
              <>
                <Card><Stat label={t('Analyses generated')} value={analyses.length} /></Card>
                <Card><Stat label={t('Reports generated')} value={reports.length} /></Card>
                <Card><Stat label={t('Tokens used')} value={metrics.tokensUsed} /></Card>
                <Card><Stat label={t('Insights generated')} value={metrics.insightsGenerated} /></Card>
              </>
            )}
          </div>
        </AnimatedSection>

        {/* ===================== ROW 4: BI SUMMARY ===================== */}
        <AnimatedSection as="section" index={3}>
          <SectionLabel>{t('Business intelligence summary')}</SectionLabel>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card title={t('Most used tools')}>
              {loadingData ? (
                <div className="space-y-5" aria-busy="true">
                  {[0, 1, 2].map((i) => (
                    <div key={i}>
                      <Skeleton className="h-3 w-32 mb-2" />
                      <Skeleton className="h-1.5 w-full" />
                    </div>
                  ))}
                </div>
              ) : metrics.mostUsed.length === 0 ? (
                <EmptyState message={t('No tool usage yet')} submessage={t('Run any analysis and your most used tools will show up here.')} />
              ) : (
                <div className="space-y-4">
                  {metrics.mostUsed.slice(0, 5).map((m) => {
                    const pct = Math.round((m.count / metrics.mostUsed[0].count) * 100);
                    return (
                      <div key={m.module}>
                        <div className="flex justify-between gap-4 text-xs font-bold text-[#0B0B0B] mb-1.5">
                          <span className="truncate">{t(m.label)}</span><span className="text-gray-500 tabular-nums shrink-0">{m.count}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                          <div className="h-full bg-[#FF0000] rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
            <Card title={t('Recent recommendations')}>
              {loadingData ? (
                <div className="space-y-4" aria-busy="true">
                  {[0, 1, 2].map((i) => <Skeleton key={i} className="h-4 w-full" />)}
                </div>
              ) : metrics.recSection && Array.isArray(metrics.recSection.items) && metrics.recSection.items.length > 0 ? (
                <ul className="space-y-4">
                  {metrics.recSection.items.slice(0, 4).map((it: any, i: number) => (
                    <li key={i} className="flex gap-3 text-sm text-gray-600 font-medium leading-relaxed">
                      <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#FF0000] shrink-0" />{itemText(it)}
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState message={t('No recommendations yet')} submessage={t('Recommendations from your analyses will appear here.')} />
              )}
            </Card>
          </div>
        </AnimatedSection>

        {/* ===================== ROW 5: RECENT ACTIVITY ===================== */}
        <AnimatedSection as="section" index={4}>
          <SectionLabel>{t('Recent activity')}</SectionLabel>
          <Card>
            {loadingData ? (
              <div className="space-y-4" aria-busy="true">
                {[0, 1, 2].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : recentActivity.length === 0 ? (
              <EmptyState
                message={t('No activity yet')}
                submessage={t('Your latest analyses and reports will show up here as you work.')}
                action={<button onClick={scrollToTools} className={inlineLink}>{t('Browse tools →')}</button>}
              />
            ) : (
              <div className="divide-y divide-gray-100">
                {recentActivity.map((a, i) => (
                  <div key={i} className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-4 min-w-0">
                      <Badge tone="neutral">{t(a.kind)}</Badge>
                      <span className="text-sm font-bold text-[#0B0B0B] truncate">{t(a.label)}</span>
                    </div>
                    <span className="text-[11px] font-medium text-gray-500 tabular-nums shrink-0">{a.ts ? formatDate(a.ts) : ''}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </AnimatedSection>

        {/* ===================== SUBSCRIPTION + UPSELL ===================== */}
        <AnimatedSection as="section" index={5} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SubscriptionPanel />
          {lockedFeature
            ? <LockedFeatureCard title={lockedFeature.title} planLabel={lockedFeature.planLabel} description={lockedFeature.description} />
            : tier === 'free'
              ? <UpgradeCard onClick={() => navigate('/pricing')} />
              : null}
        </AnimatedSection>

        {/* ===================== ANALYSIS TOOLS ===================== */}
        <AnimatedSection as="section" index={6} id="tools-section" className="space-y-12 scroll-mt-8">
          <SectionLabel action={<span className="text-[11px] font-bold text-gray-400 tabular-nums">{tp('{n} tool', '{n} tools', TOOL_COUNT)}</span>}>
            {t('Analysis tools')}
          </SectionLabel>
          {NAV_SUITES.map((group, gi) => (
            <div key={group.suite}>
              <SectionLabel action={<span className="text-[11px] font-bold text-gray-400 tabular-nums">{tp('{n} tool', '{n} tools', group.items.length)}</span>}>
                {t(group.suite)}
              </SectionLabel>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {group.items.map((tool, ti) => (
                  <Card key={tool.path} accent={gi === 0 && ti === 0} className="group hover:shadow-2xl hover:shadow-black/10 duration-500">
                    <div className="flex flex-col h-full justify-between">
                      <div>
                        {/* Wraps: at a 1024px laptop a long title ("Audience Intelligence") left no room and
                            pushed the token badge past the card edge. Now the badge drops under the title. */}
                        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 mb-4">
                          <h3 className="min-w-0 break-words text-2xl font-bold text-[#0B0B0B] tracking-tight group-hover:text-[#FF0000] transition-colors duration-500">{t(tool.label)}</h3>
                          {typeof tool.cost === 'number' && (
                            <Badge tone="neutral" className="shrink-0 mt-1 tabular-nums">{tp('{n} token', '{n} tokens', tool.cost)}</Badge>
                          )}
                        </div>
                        <p className="text-gray-500 font-medium leading-relaxed mb-8">{tool.description ? t(tool.description) : ''}</p>
                      </div>
                      <PrimaryButton to={tool.path} size="sm" className="w-full">{t('Open tool')}</PrimaryButton>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </AnimatedSection>
      </div>
    </div>
  );
};

export default Dashboard;
