// Enterprise Suite — Executive Intelligence Center (Phase 6.3)
import React from 'react';
import { Card, EmptyState } from '../UI';
import { EnterpriseBriefing, EnterpriseForecast } from '../../types';
import { useT } from '../../i18n/react';
import { msg, formatDate } from '../../i18n/core';

// items defaults to [] - these are server-written docs, so a missing field must not throw on .length.
const List: React.FC<{ title: string; items?: string[]; color: string }> = ({ title, items = [], color }) => {
  const { t } = useT();
  return (
  <Card title={title}>
    {items.length === 0 ? <EmptyState message={t('Nothing surfaced yet')} /> : (
      <div className="space-y-2">
        {items.map((it, i) => (
          <div key={i} className="flex items-start gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
            <div className={`w-1.5 h-1.5 rounded-full mt-2 shrink-0 ${color}`} />
            <p className="text-sm text-gray-600 font-medium flex-1">{it}</p>
          </div>
        ))}
      </div>
    )}
  </Card>
  );
};

const TREND: Record<string, string> = { up: '↑', flat: '→', down: '↓' };
const TREND_LABEL: Record<string, string> = { up: msg('up'), flat: msg('flat'), down: msg('down') };
const TREND_COLOR: Record<string, string> = { up: 'text-green-700', flat: 'text-gray-500', down: 'text-red-700' };

const EnterpriseIntelligence: React.FC<{ latest: EnterpriseBriefing | null; forecasts: EnterpriseForecast[] }> = ({ latest, forecasts }) => {
  const { t } = useT();
  if (!latest && forecasts.length === 0) {
    return <EmptyState card message={t('No executive intelligence yet')} submessage={t('Generate a briefing in the Briefings tab and refresh analytics to populate strategic priorities, risks, and forecasts.')} />;
  }
  return (
    <div className="space-y-8">
      {latest && (
        <>
          <Card title={latest.title}>
            <p className="text-sm text-gray-600 leading-relaxed font-medium">{latest.summary}</p>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest tabular-nums mt-4">{latest.period} · {formatDate(latest.created_at)}</p>
          </Card>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <List title={t('Strategic Opportunities')} items={latest.opportunities} color="bg-green-500" />
            <List title={t('Emerging Risks')} items={latest.risks} color="bg-red-500" />
            <List title={t('Executive Recommendations')} items={latest.recommendations} color="bg-blue-500" />
            <List title={t('Major Wins')} items={latest.wins} color="bg-purple-500" />
          </div>
        </>
      )}
      {forecasts.length > 0 && (
        <Card title={t('Forecasting')}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {forecasts.map(f => (
              <div key={f.id} className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{f.label}</p>
                  <span aria-label={t('Trend {trend}', { trend: TREND_LABEL[f.trend] ? t(TREND_LABEL[f.trend]) : f.trend })} className={`text-lg font-black ${TREND_COLOR[f.trend] || ''}`}>{TREND[f.trend] || ''}</span>
                </div>
                <p className="text-sm text-gray-700 font-medium mt-1">{f.projection}</p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};

export default EnterpriseIntelligence;
