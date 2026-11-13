import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import AnimatedSection from '../components/AnimatedSection';
import { PageHeader, Card, EmptyState, Skeleton, ErrorMessage, Input, Select, Badge, ConfirmTapButton } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import { getAnalysesForScope, deleteAnalysisRecord, ToolAnalysisRecord } from '../services/persistenceService';
import { useScope } from '../context/ScopeContext';
import { getToolMeta } from '../config/toolConfigs';
import { getScoreBand } from '../services/scoreBands';
import { canExport } from '../config/access';
import { downloadAsCSV, toolResultToCSV, exportResultPdf } from '../services/exportService';
import { ResultItemList } from '../components/ResultSections';
import { useT } from '../i18n/react';
import { msg, formatDate } from '../i18n/core';

// The bespoke tools are not in TOOL_CONFIG_LIST, so getToolMeta cannot resolve their route.
const BESPOKE_SLUG: Record<string, string> = {
  angleminer_results: 'angle-miner',
  testlab_results: 'test-lab',
  conversion_doctor_results: 'conversion-doctor',
  workflow_runs: 'workflow',
};

const LOAD_ERROR = msg('We could not load your history. Please try again.');
// inline-flex min-h-6: a 24px tap target on phones (the bare text was 15px tall), same row height.
const rowAction = 'inline-flex items-center min-h-6 -my-1 text-[10px] font-bold text-gray-500 hover:text-[#0B0B0B] uppercase tracking-widest transition-colors';

const History: React.FC = () => {
  const { t } = useT();
  const { user, profile } = useAuth();
  const { scope, memberships } = useScope();
  // Exports are a paid feature everywhere; this page used to show them to Free accounts.
  const exportsAllowed = canExport({ profile, memberships });
  const [records, setRecords] = useState<ToolAnalysisRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [search, setSearch] = useState('');
  const [toolFilter, setToolFilter] = useState('all');
  const [expandedId, setExpandedId] = useState<string>('');
  // Per-row PDF state: the file is built on demand, and a failure must be visible on the row.
  const [pdfState, setPdfState] = useState<{ id: string; status: 'busy' | 'fail' } | null>(null);

  // Unified history: results shown reflect the ACTIVE scope (personal vs a shared container).
  useEffect(() => {
    if (!user) { setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    setError(null);
    getAnalysesForScope(user.uid, scope)
      .then((rows) => { if (!cancelled) setRecords(rows); })
      .catch((e) => { console.error(e); if (!cancelled) setError(LOAD_ERROR); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [user, scope, reloadTick]);

  // Distinct tools present in history, for the filter dropdown.
  const toolOptions = useMemo(() => {
    const seen = new Map<string, string>();
    records.forEach((r) => seen.set(r.module, getToolMeta(r.module)?.label || r.module));
    return Array.from(seen.entries());
  }, [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (toolFilter !== 'all' && r.module !== toolFilter) return false;
      if (!q) return true;
      const hay = [
        getToolMeta(r.module)?.label || r.module,
        r.result?.summary || '',
        ...Object.values(r.inputs || {}),
      ].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }, [records, search, toolFilter]);

  // Routed by record source: bespoke rows live in their own collections, so deleting them via the
  // generic deleter would target the wrong collection and silently do nothing.
  const exportPdf = async (id: string, title: string, result: any) => {
    setPdfState({ id, status: 'busy' });
    try {
      await exportResultPdf(title, result);
      setPdfState(null);
    } catch {
      setPdfState({ id, status: 'fail' });
      setTimeout(() => setPdfState((s) => (s?.id === id ? null : s)), 3000);
    }
  };

  const handleDelete = async (rec: ToolAnalysisRecord) => {
    // Unguarded before: a rejected delete became an unhandled promise rejection, the row stayed put,
    // and the click looked like it simply did nothing.
    try {
      setError(null);
      await deleteAnalysisRecord(rec);
      setRecords((prev) => prev.filter((r) => r.id !== rec.id));
    } catch (e: any) {
      console.error(e);
      setError(e?.message || msg('Could not delete that analysis. Please try again.'));
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title={t('Analysis History')}
        subtitle={t('Every analysis you run is saved here. Search, revisit, reopen, or remove past results.')}
      />

      {error && <ErrorMessage message={t(error)} action={{ label: t('Retry'), onClick: () => setReloadTick((n) => n + 1) }} />}

      {loading && (
        <div className="space-y-4" aria-busy="true">
          {[0, 1, 2].map((i) => <Skeleton key={i} tone="dark" className="h-32 w-full" />)}
        </div>
      )}

      {!loading && !error && records.length === 0 && (
        <EmptyState
          card
          message={t('No saved analyses yet')}
          submessage={t('Run any analysis tool and it appears here automatically: searchable, exportable, and saved for good.')}
          action={
            <Link to="/" className="text-[10px] font-bold text-[#E00000] uppercase tracking-widest hover:opacity-60 transition-opacity border-b border-[#FF0000]/20 pb-1">
              {t('Run your first analysis →')}
            </Link>
          }
        />
      )}

      {!loading && records.length > 0 && (
        <>
          {/* Controls sit on the page background, so they use the dark field tone. */}
          <AnimatedSection index={0} className="flex flex-col sm:flex-row gap-3">
            <Input
              tone="dark"
              compact
              type="search"
              ariaLabel={t('Search analyses')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('Search analyses…')}
              className="flex-grow"
            />
            <Select
              tone="dark"
              compact
              ariaLabel={t('Filter by tool')}
              value={toolFilter}
              onChange={setToolFilter}
              options={[{ value: 'all', label: t('All tools') }, ...toolOptions.map(([mod, label]) => ({ value: mod, label: t(label) }))]}
              className="sm:w-64"
            />
          </AnimatedSection>

          {filtered.length === 0 && (
            <EmptyState card message={t('No analyses match your filters')} submessage={t('Try a different search term or clear the tool filter.')} />
          )}

          <div className="space-y-4">
            {filtered.map((rec) => {
              const meta = getToolMeta(rec.module);
              const label = t(meta?.label || rec.module);
              const slug = meta?.slug || (rec.source ? BESPOKE_SLUG[rec.source] : undefined);
              const isOpen = expandedId === rec.id;
              const score = typeof rec.result?.score === 'number' ? rec.result.score : undefined;
              return (
                <Card key={rec.id}>
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 flex-wrap mb-2">
                        <h3 className="text-lg font-bold text-[#0B0B0B] tracking-tight">{label}</h3>
                        {typeof score === 'number' && (() => {
                          const b = getScoreBand(score);
                          return <span className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border tabular-nums ${b.bgClass} ${b.textClass}`}>{score} · {t(b.band)}</span>;
                        })()}
                        {rec.result?.verdict && <Badge tone="dark" wrap>{t(rec.result.verdict)}</Badge>}
                      </div>
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3 tabular-nums">
                        {rec.timestamp ? formatDate(new Date(rec.timestamp), { dateStyle: 'medium', timeStyle: 'short' }) : t('Date unknown')}
                      </p>
                      {rec.result?.summary && (
                        <p className="text-sm text-gray-500 font-medium leading-relaxed line-clamp-2">{rec.result.summary}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-5 flex-wrap pt-5 mt-5 border-t border-gray-100">
                    <button onClick={() => setExpandedId(isOpen ? '' : rec.id)} aria-expanded={isOpen} className={rowAction}>
                      {isOpen ? t('Hide') : t('View')}
                    </button>
                    {slug && <Link to={`/${slug}`} className={rowAction}>{t('Reopen tool')}</Link>}
                    {rec.result && exportsAllowed && (
                      <>
                        <button onClick={() => downloadAsCSV(`${label.replace(/\s+/g, '_')}_Report`, toolResultToCSV(rec.result))} className={rowAction}>
                          {t('Export CSV')}
                        </button>
                        <button
                          onClick={() => exportPdf(rec.id, t('{tool} Report', { tool: label }), rec.result)}
                          disabled={pdfState?.id === rec.id && pdfState.status === 'busy'}
                          className={`${rowAction} ${pdfState?.id === rec.id && pdfState.status === 'fail' ? '!text-[#FF0000]' : ''} disabled:opacity-60`}
                        >
                          {pdfState?.id === rec.id ? (pdfState.status === 'busy' ? t('Preparing PDF…') : t('PDF failed')) : t('Export PDF')}
                        </button>
                      </>
                    )}
                    <ConfirmTapButton onConfirm={() => handleDelete(rec)} className="inline-flex items-center min-h-6 -my-1 text-[10px] font-bold text-gray-500 hover:text-[#FF0000] uppercase tracking-widest transition-colors" />
                  </div>

                  {isOpen && (
                    <div className="mt-6 space-y-6 animate-in fade-in duration-300">
                      {/* Without this, a record with no sections expanded to literally nothing. */}
                      {(rec.result?.sections || []).length === 0 && (
                        <p className="text-sm text-gray-500 font-medium">
                          {rec.result?.summary || t('This record has no saved detail sections.')}
                        </p>
                      )}
                      {(rec.result?.sections || []).map((section: any, si: number) => (
                        <div key={si}>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-3">{t(section.title)}</p>
                          <ResultItemList items={section.items || []} compact />
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

export default History;
