// Enterprise Analytics Suite — container page (Phase 6.3)
import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  PageHeader, Card, PrimaryButton, SecondaryButton, Input, Select, LoadingState, ErrorMessage, Tabs, Badge, PermissionDenied,
} from '../components/UI';
import AnimatedSection from '../components/AnimatedSection';
import VerifyEmailNotice from '../components/VerifyEmailNotice';
import { useAuth } from '../context/AuthContext';
import { useScope } from '../context/ScopeContext';
import { Membership, can, ROLE_LABELS } from '../services/permissionService';
import {
  Enterprise, WorkspaceMember, EnterpriseDepartment, EnterpriseBrand,
  EnterpriseHealthScore, EnterpriseAnalyticsSnapshot, EnterpriseForecast, EnterpriseBriefing, EnterpriseInvitation,
} from '../types';
import {
  getEnterprise, getEnterpriseMembers, getEnterpriseDepartments, getEnterpriseBrands,
  getLatestHealthScore, getLatestAnalyticsSnapshot, getEnterpriseForecasts, getEnterpriseBriefings,
  getEnterpriseInvitations, callManageEnterprise, callManageEnterpriseMember, callRunEnterpriseAggregation, callPurchaseExpansion,
  getAgenciesByIds,
} from '../services/persistenceService';
import { DEFAULT_PRICING_CONFIG } from '../config/pricingConfig';
import CapacityPanel from '../components/CapacityPanel';
import EnterpriseDashboard from '../components/enterprise/EnterpriseDashboard';
import EnterpriseIntelligence from '../components/enterprise/EnterpriseIntelligence';
import EnterprisePerformance from '../components/enterprise/EnterprisePerformance';
import EnterpriseStructure from '../components/enterprise/EnterpriseStructure';
import EnterpriseBriefings from '../components/enterprise/EnterpriseBriefings';
import EnterpriseMembers from '../components/enterprise/EnterpriseMembers';
import EnterpriseBudgets from '../components/enterprise/EnterpriseBudgets';
import { track } from '../services/analytics';
import { useT } from '../i18n/react';
import { msg } from '../i18n/core';

const TABS = [msg('Dashboard'), msg('Intelligence'), msg('Performance'), msg('Briefings'), msg('Structure'), msg('Members'), msg('Budgets'), msg('Settings')] as const;
type Tab = typeof TABS[number];

// Container switcher pills sit on the dark page, so the active state is white-on-dark.
const switcherPill = (on: boolean) =>
  `px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest border transition-colors ${
    on ? 'bg-white text-[#0B0B0B] border-white' : 'border-gray-700 text-gray-400 hover:border-white hover:text-white'
  }`;

// Link toggles live inside a white Card, so the "on" state is the dark chip.
const linkChip = (on: boolean) =>
  `px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-colors ${
    on ? 'bg-[#0B0B0B] text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
  }`;

const EnterpriseSuite: React.FC = () => {
  const { t } = useT();
  const { user, profile, refreshProfile } = useAuth();
  const { memberships, resetToPersonal, refreshMemberships } = useScope();
  const entMemberships = useMemo(() => memberships.filter(m => m.family === 'enterprise'), [memberships]);
  const linkableWorkspaces = useMemo(() => memberships.filter(m => m.family === 'workspace'), [memberships]);
  const linkableAgencies = useMemo(() => memberships.filter(m => m.family === 'agency'), [memberships]);

  const [activeId, setActiveId] = useState('');
  const [enterprise, setEnterprise] = useState<Enterprise | null>(null);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [departments, setDepartments] = useState<EnterpriseDepartment[]>([]);
  const [brands, setBrands] = useState<EnterpriseBrand[]>([]);
  const [health, setHealth] = useState<EnterpriseHealthScore | null>(null);
  const [analytics, setAnalytics] = useState<EnterpriseAnalyticsSnapshot | null>(null);
  const [forecasts, setForecasts] = useState<EnterpriseForecast[]>([]);
  const [briefings, setBriefings] = useState<EnterpriseBriefing[]>([]);
  const [invites, setInvites] = useState<EnterpriseInvitation[]>([]);
  const [linkedAgencies, setLinkedAgencies] = useState<any[]>([]);
  const [tab, setTab] = useState<Tab>('Dashboard');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => { setActiveId(entMemberships[0]?.containerId || ''); }, [entMemberships]);

  const selfMember = members.find(m => m.uid === user?.uid);
  const membership: Membership | null = selfMember ? { family: 'enterprise', role: selfMember.role as any } : null;
  const isOwner = selfMember?.role === 'enterprise_owner';

  const loadAll = useCallback(async () => {
    if (!activeId) { setEnterprise(null); return; }
    const [ent, mem, depts, brs, h, a, f, b] = await Promise.all([
      getEnterprise(activeId), getEnterpriseMembers(activeId), getEnterpriseDepartments(activeId), getEnterpriseBrands(activeId),
      getLatestHealthScore(activeId), getLatestAnalyticsSnapshot(activeId), getEnterpriseForecasts(activeId), getEnterpriseBriefings(activeId),
    ]);
    setEnterprise(ent); setMembers(mem); setDepartments(depts); setBrands(brs);
    setHealth(h); setAnalytics(a); setForecasts(f); setBriefings(b);
    setLinkedAgencies(await getAgenciesByIds((ent as any)?.linked_agencies || []));
  }, [activeId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      if (user?.email) setInvites(await getEnterpriseInvitations(user.email));
      await loadAll();
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [user, loadAll]);

  const create = async () => {
    if (name.trim().length < 2) { setError(t('Enter an enterprise name.')); return; }
    setError(''); setBusy(true);
    try {
      const res: any = await callManageEnterprise('create', { name: name.trim(), description: description.trim() });
      await refreshProfile(); await refreshMemberships();
      if (res?.enterpriseId) setActiveId(res.enterpriseId);
      setName(''); setDescription('');
    } catch (e: any) { setError(e.message || t('Could not create enterprise.')); }
    finally { setBusy(false); }
  };

  const acceptInvite = async (inv: EnterpriseInvitation) => {
    setBusy(true); setError('');
    try { await callManageEnterpriseMember('accept', { enterpriseId: inv.enterprise_id, invitationId: inv.id });
      /* The other end of the loop — see the workspace copy. */
      track('invite_accepted', { container_type: 'enterprise' });
      await refreshMemberships(); if (user?.email) setInvites(await getEnterpriseInvitations(user.email)); setActiveId(inv.enterprise_id); }
    catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  const refreshAnalytics = async () => {
    setRefreshing(true); setError('');
    try { await callRunEnterpriseAggregation(activeId); await loadAll(); }
    catch (e: any) { setError(e.message || t('We could not aggregate this data right now. Please try again later.')); }
    finally { setRefreshing(false); }
  };

  // Settings
  const [entName, setEntName] = useState('');
  useEffect(() => { setEntName(enterprise?.name || ''); }, [enterprise]);
  const [transferTo, setTransferTo] = useState('');
  const [confirmArchive, setConfirmArchive] = useState(false);
  const saveEnt = async () => { try { await callManageEnterprise('update', { enterpriseId: activeId, name: entName }); loadAll(); } catch (e: any) { setError(e.message); } };
  const archiveEnt = async () => { try { await callManageEnterprise('archive', { enterpriseId: activeId }); resetToPersonal(); await refreshMemberships(); } catch (e: any) { setError(e.message); } };
  const transferEnt = async () => { if (!transferTo) return; try { await callManageEnterprise('transfer', { enterpriseId: activeId, targetUid: transferTo }); loadAll(); } catch (e: any) { setError(e.message); } };
  const toggleLink = async (kind: 'workspace' | 'agency', id: string) => {
    if (!enterprise) return;
    const key = kind === 'workspace' ? 'linked_workspaces' : 'linked_agencies';
    const cur = (enterprise as any)[key] as string[] || [];
    const next = cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id];
    try { await callManageEnterprise('link', { enterpriseId: activeId, [key]: next }); loadAll(); } catch (e: any) { setError(e.message); }
  };

  if (loading) return <LoadingState message={t('Loading the enterprise suite…')} />;

  if (!enterprise) {
    return (
      <div>
        <PageHeader title={t('Enterprise Suite')} subtitle={t('Executive intelligence across your entire organization — health, risks, opportunities, forecasts, and AI briefings.')} />
        <div className="space-y-10">
          {error && <ErrorMessage message={error} />}
          <VerifyEmailNotice onVerified={loadAll} />
          {invites.length > 0 && (
            <AnimatedSection index={0}><Card title={t('Pending invitations')}>
              <div className="space-y-3">{invites.map(inv => (
                <div key={inv.id} className="flex flex-wrap items-center justify-between gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0B0B0B] truncate">{inv.enterprise_name}</p>
                    <div className="mt-1.5"><Badge tone="neutral">{t(ROLE_LABELS[inv.role] || inv.role.replace('_', ' '))}</Badge></div>
                  </div>
                  <PrimaryButton size="sm" onClick={() => acceptInvite(inv)} disabled={busy}>{t('Accept & Join')}</PrimaryButton>
                </div>
              ))}</div>
            </Card></AnimatedSection>
          )}
          {/* Only an Enterprise-plan account may create one (the server refuses anyone else), and the
              plan is set up with us rather than bought online — so everyone else sees the way in. */}
          {profile?.tier === 'enterprise' ? (
            <AnimatedSection index={1}><Card title={t('Create an Enterprise organization')}>
              <p className="text-sm text-gray-500 font-medium mb-6 leading-relaxed">
                {t('The Enterprise layer aggregates intelligence across all your teams and agencies — it never alters underlying work.')}
              </p>
              <div className="max-w-xl">
                <Input label={t('Organization name')} placeholder={t('e.g. Northwind Holdings')} value={name} onChange={(e) => setName(e.target.value)} />
                <Input label={t('Description (optional)')} placeholder={t('What your organization does')} value={description} onChange={(e) => setDescription(e.target.value)} multiline />
                <PrimaryButton onClick={create} disabled={busy}>{busy ? t('Creating…') : t('Create Enterprise')}</PrimaryButton>
              </div>
            </Card></AnimatedSection>
          ) : (
            <AnimatedSection index={1}><Card title={t('Enterprise is set up with our team')}>
              <p className="text-sm text-gray-500 font-medium mb-6 leading-relaxed max-w-xl">
                {t("The Enterprise layer aggregates intelligence across all your teams and agencies — it never alters underlying work. It isn't sold online: tell us about your organization and we'll set it up with you. If a colleague has already set one up, ask them to invite you.")}
              </p>
              <PrimaryButton onClick={() => { window.location.href = '/support'; }}>{t('Contact sales')}</PrimaryButton>
            </Card></AnimatedSection>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title={enterprise.name} subtitle={enterprise.description || t('Enterprise Analytics Suite')} />

      {entMemberships.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 mb-8" role="group" aria-label={t('Switch organization')}>
          {entMemberships.map(m => (
            <button key={m.containerId} aria-pressed={activeId === m.containerId} onClick={() => setActiveId(m.containerId)} className={switcherPill(activeId === m.containerId)}>{m.name}</button>
          ))}
        </div>
      )}

      <Tabs tabs={TABS.map(x => t(x))} activeTab={t(tab)} onTabChange={(label) => setTab(TABS.find(x => t(x) === label) || 'Dashboard')} tone="dark" />

      <div className="space-y-8">
        {error && <ErrorMessage message={error} />}

        {tab === 'Dashboard' && <EnterpriseDashboard enterprise={enterprise} health={health} analytics={analytics} memberCount={members.length} onRefresh={refreshAnalytics} refreshing={refreshing} onQuickAction={(target) => setTab(target as Tab)} />}
        {tab === 'Intelligence' && <EnterpriseIntelligence latest={briefings[0] || null} forecasts={forecasts} />}
        {tab === 'Performance' && <EnterprisePerformance analytics={analytics} departments={departments} brands={brands} />}
        {tab === 'Briefings' && <EnterpriseBriefings enterprise={enterprise} briefings={briefings} canGenerate={can('reports:create', membership)} onReload={loadAll} />}
        {tab === 'Structure' && <EnterpriseStructure enterprise={enterprise} departments={departments} brands={brands} canManage={can('departments:manage', membership)} onReload={loadAll} />}
        {tab === 'Members' && (
          <div className="space-y-6">
            <CapacityPanel
              title={t('Plan capacity & expansions')}
              rows={[
                {
                  label: t('Agencies'),
                  used: (enterprise?.linked_agencies || []).length,
                  cap: (DEFAULT_PRICING_CONFIG.plans.enterprise.agencies || 0) + (enterprise?.extra_agencies || 0),
                  ...(enterprise && enterprise.owner_id === user?.uid ? {
                    buyLabel: t('Add agency ${price}', { price: DEFAULT_PRICING_CONFIG.expansion.agency }),
                    onBuy: async () => { await callPurchaseExpansion({ type: 'agency', level: 'enterprise', containerId: enterprise.id }); await loadAll(); },
                  } : {}),
                },
                {
                  label: t('Members'),
                  used: members.length,
                  cap: (DEFAULT_PRICING_CONFIG.plans.enterprise.maxMembers || 0) + (enterprise?.extra_members || 0),
                  ...(enterprise && enterprise.owner_id === user?.uid ? {
                    buyLabel: t('Add seat ${price}', { price: DEFAULT_PRICING_CONFIG.expansion.member }),
                    onBuy: async () => { await callPurchaseExpansion({ type: 'member', level: 'enterprise', containerId: enterprise.id }); await loadAll(); },
                  } : {}),
                },
              ]}
            />
            <EnterpriseMembers enterprise={enterprise} members={members} membership={membership} selfUid={user?.uid || ''} onReload={loadAll} />
          </div>
        )}
        {tab === 'Budgets' && (
          <EnterpriseBudgets enterprise={enterprise} agencies={linkedAgencies} enterpriseId={activeId} canManage={enterprise?.owner_id === user?.uid} onReload={loadAll} />
        )}
        {tab === 'Settings' && (
          can('settings:manage', membership) ? (
            <div className="space-y-6 max-w-2xl">
              <Card title={t('General')}>
                <Input label={t('Organization name')} placeholder={t('Organization name')} value={entName} onChange={(e) => setEntName(e.target.value)} />
                <PrimaryButton onClick={saveEnt}>{t('Save changes')}</PrimaryButton>
              </Card>
              <Card title={t('Linked containers (aggregation scope)')}>
                <p className="text-xs text-gray-500 mb-6">{t('Select which teams and agencies the analytics engine aggregates over.')}</p>
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-3">{t('Teams')}</p>
                {linkableWorkspaces.length === 0 ? <p className="text-sm text-gray-500 font-medium mb-6">{t('You do not belong to any teams yet.')}</p> : (
                  <div className="flex flex-wrap gap-2 mb-6">
                    {linkableWorkspaces.map(w => {
                      const on = (enterprise.linked_workspaces || []).includes(w.containerId);
                      return <button key={w.containerId} aria-pressed={on} onClick={() => toggleLink('workspace', w.containerId)} className={linkChip(on)}>{w.name}</button>;
                    })}
                  </div>
                )}
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-3">{t('Agencies')}</p>
                {linkableAgencies.length === 0 ? <p className="text-sm text-gray-500 font-medium">{t('You do not belong to any agencies yet.')}</p> : (
                  <div className="flex flex-wrap gap-2">
                    {linkableAgencies.map(a => {
                      const on = (enterprise.linked_agencies || []).includes(a.containerId);
                      return <button key={a.containerId} aria-pressed={on} onClick={() => toggleLink('agency', a.containerId)} className={linkChip(on)}>{a.name}</button>;
                    })}
                  </div>
                )}
              </Card>
              {isOwner && (
                <Card title={t('Danger zone')}>
                  <div className="space-y-8">
                    <div>
                      <Select
                        label={t('Transfer ownership')}
                        value={transferTo}
                        onChange={setTransferTo}
                        compact
                        options={[
                          { value: '', label: t('Select a member…') },
                          ...members.filter(m => m.uid !== user?.uid).map(m => ({ value: m.uid, label: m.email })),
                        ]}
                      />
                      <div className="mt-4">
                        <SecondaryButton size="sm" onClick={transferEnt} disabled={!transferTo}>{t('Transfer ownership')}</SecondaryButton>
                      </div>
                    </div>
                    <div className="pt-8 border-t border-gray-100">
                      <p className="text-[10px] font-bold text-[#E00000] uppercase tracking-widest mb-2">{t('Archive organization')}</p>
                      <p className="text-xs text-gray-500 mb-4 leading-relaxed">{t('Archiving disables the organization for every member.')}</p>
                      {confirmArchive ? (
                        <div className="flex flex-wrap items-center gap-3">
                          <PrimaryButton size="sm" onClick={archiveEnt}>{t('Yes, archive organization')}</PrimaryButton>
                          <SecondaryButton size="sm" onClick={() => setConfirmArchive(false)}>{t('Cancel')}</SecondaryButton>
                        </div>
                      ) : (
                        <SecondaryButton size="sm" onClick={() => setConfirmArchive(true)}>{t('Archive organization')}</SecondaryButton>
                      )}
                    </div>
                  </div>
                </Card>
              )}
            </div>
          ) : <PermissionDenied message={t('You do not have permission to manage enterprise settings')} />
        )}
      </div>
    </div>
  );
};

export default EnterpriseSuite;
