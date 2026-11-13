// Enterprise Suite — Department & Team Performance (Phase 6.3)
import React from 'react';
import { Card, EmptyState } from '../UI';
import { EnterpriseAnalyticsSnapshot, EnterpriseDepartment, EnterpriseBrand } from '../../types';
import { getToolMeta } from '../../config/toolConfigs';
import { useT } from '../../i18n/react';

const EnterprisePerformance: React.FC<{
  analytics: EnterpriseAnalyticsSnapshot | null; departments: EnterpriseDepartment[]; brands: EnterpriseBrand[];
}> = ({ analytics, departments, brands }) => {
  const { t } = useT();
  const byModule = analytics?.by_module || [];
  if (!analytics && departments.length === 0 && brands.length === 0) {
    return <EmptyState card message={t('No performance data yet')} submessage={t('Add departments or brands and refresh analytics to measure performance across the organization.')} />;
  }
  return (
    <div className="space-y-8">
      <Card title={t('Tool usage across the organization')}>
        {byModule.length === 0 ? <EmptyState message={t('No usage data yet')} submessage={t('Refresh analytics from the Dashboard to populate tool usage.')} /> : (
          <div className="space-y-2">
            {byModule.slice(0, 10).map(m => (
              <div key={m.module} className="flex items-center justify-between gap-4"><span className="text-xs font-bold text-[#0B0B0B] truncate">{getToolMeta(m.module)?.label || m.module}</span><span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest tabular-nums">{m.count}</span></div>
            ))}
          </div>
        )}
      </Card>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card title={t('Departments ({n})', { n: departments.length })}>
          {departments.length === 0 ? <EmptyState message={t('No departments defined')} submessage={t('Add departments in the Structure tab.')} /> : (
            <div className="space-y-2">
              {departments.map(d => (
                <div key={d.id} className="flex flex-wrap items-center justify-between gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                  <div className="min-w-0"><p className="text-sm font-bold text-[#0B0B0B] truncate">{d.name}</p><p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{d.type ? t(d.type) : t('General')}</p></div>
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest tabular-nums shrink-0">{t('{n} teams', { n: (d.linked_workspaces || []).length })}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card title={t('Brands ({n})', { n: brands.length })}>
          {brands.length === 0 ? <EmptyState message={t('No brands defined')} submessage={t('Add brands in the Structure tab.')} /> : (
            <div className="space-y-2">
              {brands.map(b => (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                  <div className="min-w-0"><p className="text-sm font-bold text-[#0B0B0B] truncate">{b.name}</p><p className="text-[10px] font-medium text-gray-500 truncate">{b.description || t('No description')}</p></div>
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest tabular-nums shrink-0">{t('{n} teams', { n: (b.linked_workspaces || []).length })}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default EnterprisePerformance;
