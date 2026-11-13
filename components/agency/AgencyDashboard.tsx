// Agency Hub — Dashboard panel (Phase 6.2)
import React from 'react';
import { Card, Stat, SecondaryButton, Badge, EmptyState } from '../UI';
import { Agency, AgencyClient, WorkspaceMember } from '../../types';
import { useT } from '../../i18n/react';
import { msg } from '../../i18n/core';

const STATUS_TONE: Record<string, 'green' | 'blue' | 'yellow' | 'neutral'> = {
  active: 'green', growing: 'blue', at_risk: 'yellow', inactive: 'neutral',
};

// Client status values stay English in logic; the label shown comes from this explicit map.
const STATUS_LABEL: Record<string, string> = {
  active: msg('active'), growing: msg('growing'), at_risk: msg('at risk'), inactive: msg('inactive'),
};

const QUICK_ACTIONS = [
  { label: msg('Add Client'), tab: 'Clients' },
  { label: msg('Invite Team Member'), tab: 'Members' },
  { label: msg('Agency Settings'), tab: 'Settings' },
];

const AgencyDashboard: React.FC<{
  agency: Agency; clients: AgencyClient[]; members: WorkspaceMember[];
  onQuickAction: (tab: string) => void; onOpenClient: (c: AgencyClient) => void;
}> = ({ agency, clients, members, onQuickAction, onOpenClient }) => {
  const { t } = useT();
  const activeClients = clients.filter(c => c.status === 'active' || c.status === 'growing').length;
  const totalAnalyses = clients.reduce((s, c) => s + (c.analysis_count || 0), 0);
  const topClients = [...clients].sort((a, b) => (b.analysis_count || 0) - (a.analysis_count || 0)).slice(0, 5);

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card><Stat label={t('Total Clients')} value={clients.length} /></Card>
        <Card><Stat label={t('Active Clients')} value={activeClients} /></Card>
        <Card><Stat label={t('Team Members')} value={members.length} /></Card>
        <Card><Stat label={t('Analyses')} value={totalAnalyses} /></Card>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {QUICK_ACTIONS.map(a => (
          <SecondaryButton key={a.tab} tone="dark" size="sm" onClick={() => onQuickAction(a.tab)}>{t(a.label)}</SecondaryButton>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card title={t('Client Health')}>
          {clients.length === 0 ? <EmptyState message={t('No clients yet')} submessage={t('Add your first client to start tracking client health.')} /> : (
            <div className="space-y-3">
              {clients.slice(0, 8).map(c => (
                <button key={c.id} onClick={() => onOpenClient(c)} className="w-full flex flex-wrap items-center justify-between gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100 hover:bg-gray-100 transition-colors text-left">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0B0B0B] truncate">{c.name}</p>
                    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{c.industry || t('No industry')}</p>
                  </div>
                  <Badge tone={STATUS_TONE[c.status] || 'neutral'}>{t(STATUS_LABEL[c.status] || c.status.replace('_', ' '))}</Badge>
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card title={t('Agency Intelligence')}>
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-3">{t('Most active clients')}</p>
          {topClients.length === 0 ? <p className="text-sm text-gray-500 font-medium">{t('No activity yet.')}</p> : (
            <div className="space-y-2">
              {topClients.map(c => (
                <div key={c.id} className="flex items-center justify-between gap-4">
                  <span className="text-xs font-bold text-[#0B0B0B] truncate">{c.name}</span>
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest tabular-nums">{t('{n} analyses', { n: c.analysis_count || 0 })}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default AgencyDashboard;
