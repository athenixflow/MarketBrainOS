// Enterprise Suite — Dashboard panel (Phase 6.3)
import React from 'react';
import { Card, Stat, PrimaryButton, SecondaryButton, EmptyState } from '../UI';
import { Enterprise, EnterpriseHealthScore, EnterpriseAnalyticsSnapshot } from '../../types';
import { useT } from '../../i18n/react';
import { msg, formatDate } from '../../i18n/core';

const BAND_COLOR: Record<string, string> = {
  critical: 'text-red-600', weak: 'text-orange-500', stable: 'text-yellow-500', strong: 'text-blue-500', excellent: 'text-green-600',
};

// Health band values stay English in logic; the label shown comes from this explicit map.
const BAND_LABEL: Record<string, string> = {
  critical: msg('critical'), weak: msg('weak'), stable: msg('stable'), strong: msg('strong'), excellent: msg('excellent'),
};
// Tab names double as the keys the parent switches on, so they stay English here and are translated where shown.
const QUICK_TABS = [msg('Intelligence'), msg('Briefings'), msg('Structure')];

const EnterpriseDashboard: React.FC<{
  enterprise: Enterprise; health: EnterpriseHealthScore | null; analytics: EnterpriseAnalyticsSnapshot | null;
  memberCount: number; onRefresh: () => void; refreshing: boolean; onQuickAction: (tab: string) => void;
}> = ({ enterprise, health, analytics, memberCount, onRefresh, refreshing, onQuickAction }) => {
  const { t } = useT();
  return (
  <div className="space-y-10">
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <Card className="lg:col-span-1 flex flex-col items-center justify-center text-center">
        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-4">{t('Enterprise Health')}</p>
        {health ? (
          <>
            <p className={`text-6xl font-black tabular-nums leading-none ${BAND_COLOR[health.band] || 'text-[#0B0B0B]'}`}>{health.score}</p>
            <p className={`text-xs font-bold uppercase tracking-widest mt-3 ${BAND_COLOR[health.band] || 'text-gray-500'}`}>{BAND_LABEL[health.band] ? t(BAND_LABEL[health.band]) : health.band}</p>
            <p className="text-[10px] text-gray-500 mt-3 tabular-nums">{t('Updated {date}', { date: formatDate(health.computed_at) })}</p>
          </>
        ) : (
          <>
            <p className="text-4xl font-black text-gray-200">—</p>
            <p className="text-xs text-gray-500 font-medium mt-3">{t('No health score yet. Refresh analytics to compute one.')}</p>
          </>
        )}
      </Card>
      {/* Six tiles inside a two-thirds column: three across at lg keeps two clean rows. */}
      <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card><Stat label={t('Members')} value={memberCount} /></Card>
        <Card><Stat label={t('Departments')} value={enterprise.department_count || 0} /></Card>
        <Card><Stat label={t('Brands')} value={enterprise.brand_count || 0} /></Card>
        <Card><Stat label={t('Linked Teams')} value={(enterprise.linked_workspaces || []).length} /></Card>
        <Card><Stat label={t('Total Analyses')} value={analytics?.total_analyses ?? '—'} /></Card>
        <Card><Stat label={t('Active Users')} value={analytics?.active_users ?? '—'} /></Card>
      </div>
    </div>

    {health && (
      <Card title={t('Health signals')}>
        {(health.signals || []).length === 0 ? (
          <EmptyState message={t('No health signals for this period')} submessage={t('Signals appear after the next analytics refresh.')} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(health.signals || []).map(s => (
              <div key={s.label} className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
                <Stat label={s.label} value={s.value} />
              </div>
            ))}
          </div>
        )}
      </Card>
    )}

    <div>
      <div className="flex flex-wrap items-center gap-3">
        <PrimaryButton onClick={onRefresh} disabled={refreshing}>{refreshing ? t('Aggregating…') : t('Refresh Analytics')}</PrimaryButton>
        {QUICK_TABS.map(tab => (
          <SecondaryButton key={tab} tone="dark" onClick={() => onQuickAction(tab)}>{t(tab)}</SecondaryButton>
        ))}
      </div>
      <p className="mt-4 text-xs text-gray-500">{t('Refreshing recalculates health and analytics across every linked team and agency. This can take a moment.')}</p>
    </div>
  </div>
  );
};

export default EnterpriseDashboard;
