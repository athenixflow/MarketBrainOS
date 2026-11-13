// Agency Hub — container page (Phase 6.2)
import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  PageHeader, Card, PrimaryButton, SecondaryButton, Input, Select, LoadingState, ErrorMessage, Tabs, Badge, PermissionDenied,
} from '../components/UI';
import { Link } from 'react-router-dom';
import AnimatedSection from '../components/AnimatedSection';
import VerifyEmailNotice from '../components/VerifyEmailNotice';
import { useAuth } from '../context/AuthContext';
import { tierAtLeast } from '../config/access';
import { useScope } from '../context/ScopeContext';
import { Membership, can, ROLE_LABELS } from '../services/permissionService';
import { Agency, AgencyClient, WorkspaceMember, AgencyInvitation } from '../types';
import {
  getAgency, getAgencyClients, getClient, getAgencyMembers, getUserClientAssignments,
  getAgencyInvitations, callManageAgency, callManageAgencyMember,
} from '../services/persistenceService';
import AgencyDashboard from '../components/agency/AgencyDashboard';
import ClientDirectory from '../components/agency/ClientDirectory';
import ClientWorkspace from '../components/agency/ClientWorkspace';
import AgencyMembers from '../components/agency/AgencyMembers';
import AgencyAnalytics from '../components/agency/AgencyAnalytics';
import TokenBudgets from '../components/agency/TokenBudgets';
import CapacityPanel from '../components/CapacityPanel';
import { callPurchaseExpansion } from '../services/persistenceService';
import { DEFAULT_PRICING_CONFIG } from '../config/pricingConfig';
import { track } from '../services/analytics';
import { useT, T } from '../i18n/react';
import { msg } from '../i18n/core';

const TABS = [msg('Dashboard'), msg('Clients'), msg('Members'), msg('Analytics'), msg('Budgets'), msg('Settings')] as const;
type Tab = typeof TABS[number];

// Container switcher pills sit on the dark page, so the active state is white-on-dark.
const switcherPill = (on: boolean) =>
  `px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest border transition-colors ${
    on ? 'bg-white text-[#0B0B0B] border-white' : 'border-gray-700 text-gray-400 hover:border-white hover:text-white'
  }`;

const AgencyHub: React.FC = () => {
  const { t } = useT();
  const { user, profile, refreshProfile } = useAuth();
  const { memberships, setScope, resetToPersonal, refreshMemberships } = useScope();
  const agencyMemberships = useMemo(() => memberships.filter(m => m.family === 'agency'), [memberships]);

  const [activeId, setActiveId] = useState('');
  const [agency, setAgency] = useState<Agency | null>(null);
  const [clients, setClients] = useState<AgencyClient[]>([]);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [invites, setInvites] = useState<AgencyInvitation[]>([]);
  const [selectedClient, setSelectedClient] = useState<AgencyClient | null>(null);
  const [tab, setTab] = useState<Tab>('Dashboard');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => { setActiveId(agencyMemberships[0]?.containerId || ''); }, [agencyMemberships]);

  const selfMember = members.find(m => m.uid === user?.uid);
  const membership: Membership | null = selfMember ? { family: 'agency', role: selfMember.role as any } : null;
  const isPrivileged = selfMember?.role === 'agency_owner' || selfMember?.role === 'agency_director';
  const selfName = profile?.email || user?.email || 'You';

  const loadAgency = useCallback(async () => {
    if (!activeId || !user) { setAgency(null); setClients([]); setMembers([]); return; }
    const [ag, mem] = await Promise.all([getAgency(activeId), getAgencyMembers(activeId)]);
    setAgency(ag); setMembers(mem);
    const myRole = mem.find(m => m.uid === user.uid)?.role;
    const privileged = myRole === 'agency_owner' || myRole === 'agency_director';
    // Non-privileged members can only read clients they're assigned to (rules enforce this).
    if (privileged) {
      setClients(await getAgencyClients(activeId));
    } else {
      const mine = (await getUserClientAssignments(user.uid)).filter(a => a.agency_id === activeId);
      const cs = await Promise.all(mine.map(a => getClient(a.client_id)));
      setClients(cs.filter(Boolean) as AgencyClient[]);
    }
  }, [activeId, user]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      if (user?.email) setInvites(await getAgencyInvitations(user.email));
      await loadAgency();
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [user, loadAgency]);

  const createAgency = async () => {
    if (name.trim().length < 2) { setError(t('Enter an agency name.')); return; }
    setError(''); setBusy(true);
    try {
      const res: any = await callManageAgency('create', { name: name.trim(), description: description.trim() });
      await refreshProfile(); await refreshMemberships();
      if (res?.agencyId) setActiveId(res.agencyId);
      setName(''); setDescription('');
    } catch (e: any) { setError(e.message || t('Could not create agency.')); }
    finally { setBusy(false); }
  };

  const acceptInvite = async (inv: AgencyInvitation) => {
    setBusy(true); setError('');
    try {
      await callManageAgencyMember('accept', { agencyId: inv.agency_id, invitationId: inv.id });
      /* The other end of the loop: sent minus accepted is the number that says
         whether invitations reach people or bounce off an inbox. */
      track('invite_accepted', { container_type: 'agency' });
      await refreshMemberships();
      if (user?.email) setInvites(await getAgencyInvitations(user.email));
      setActiveId(inv.agency_id);
    } catch (e: any) { setError(e.message || t('Could not accept invite.')); }
    finally { setBusy(false); }
  };

  // Agency settings (inline)
  const [agName, setAgName] = useState('');
  useEffect(() => { setAgName(agency?.name || ''); }, [agency]);
  const [transferTo, setTransferTo] = useState('');
  const [confirmArchive, setConfirmArchive] = useState(false);
  const saveAgency = async () => { try { await callManageAgency('update', { agencyId: activeId, name: agName }); loadAgency(); } catch (e: any) { setError(e.message); } };
  const archiveAgency = async () => { try { await callManageAgency('archive', { agencyId: activeId }); resetToPersonal(); await refreshMemberships(); } catch (e: any) { setError(e.message); } };
  const transferAgency = async () => { if (!transferTo) return; try { await callManageAgency('transfer', { agencyId: activeId, targetUid: transferTo }); loadAgency(); } catch (e: any) { setError(e.message); } };

  if (loading) return <LoadingState message={t('Loading your agency…')} />;

  if (!agency) {
    return (
      <div>
        <PageHeader title={t('Agency Hub')} subtitle={t('Manage multiple clients from one account — isolated workspaces, reports, and intelligence.')} />
        <div className="space-y-10">
          {error && <ErrorMessage message={error} />}
          <VerifyEmailNotice onVerified={loadAgency} />
          {invites.length > 0 && (
            <AnimatedSection index={0}><Card title={t('Pending invitations')}>
              <div className="space-y-3">{invites.map(inv => (
                <div key={inv.id} className="flex flex-wrap items-center justify-between gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0B0B0B] truncate">{inv.agency_name}</p>
                    <div className="mt-1.5"><Badge tone="neutral">{t(ROLE_LABELS[inv.role] || inv.role.replace('_', ' '))}</Badge></div>
                  </div>
                  <PrimaryButton size="sm" onClick={() => acceptInvite(inv)} disabled={busy}>{t('Accept & Join')}</PrimaryButton>
                </div>
              ))}</div>
            </Card></AnimatedSection>
          )}
          <AnimatedSection index={1}><Card title={t('Create an Agency')}>
            <p className="text-sm text-gray-500 font-medium mb-6 leading-relaxed">
              {t('Set up an agency to manage multiple clients with isolated data, team assignments, and per-client intelligence.')}
            </p>
            {/* The server refuses to create one below the Agency plan, so the form says so up front. */}
            {!tierAtLeast(profile?.tier, 'agency') && (
              <p className="text-sm text-gray-600 font-medium mb-6">
                <T k="Agencies need the Agency plan. {link}" link={<Link to="/pricing" className="font-bold text-[#0B0B0B] underline underline-offset-4 hover:text-[#FF0000]">{t('See plans')}</Link>} />
              </p>
            )}
            <div className="max-w-xl">
              <Input label={t('Agency name')} placeholder={t('e.g. Northwind Growth Partners')} value={name} onChange={(e) => setName(e.target.value)} />
              <Input label={t('Description (optional)')} placeholder={t('What your agency does')} value={description} onChange={(e) => setDescription(e.target.value)} multiline />
              <PrimaryButton onClick={createAgency} disabled={busy || !tierAtLeast(profile?.tier, 'agency')}>{busy ? t('Creating…') : t('Create Agency')}</PrimaryButton>
            </div>
          </Card></AnimatedSection>
        </div>
      </div>
    );
  }

  // Client workspace view (nested)
  if (selectedClient) {
    return (
      <ClientWorkspace
        agency={agency} client={selectedClient} agencyMembers={members} membership={membership}
        selfUid={user?.uid || ''} selfName={selfName}
        onBack={() => { setSelectedClient(null); }}
        onChanged={loadAgency}
      />
    );
  }

  const openClient = (c: AgencyClient) => setSelectedClient(c);

  return (
    <div>
      <PageHeader title={agency.name} subtitle={agency.description || t('Agency Hub')} />

      {agencyMemberships.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 mb-8" role="group" aria-label={t('Switch agency')}>
          {agencyMemberships.map(m => (
            <button key={m.containerId} aria-pressed={activeId === m.containerId} onClick={() => setActiveId(m.containerId)} className={switcherPill(activeId === m.containerId)}>{m.name}</button>
          ))}
        </div>
      )}

      <Tabs tabs={TABS.map(x => t(x))} activeTab={t(tab)} onTabChange={(label) => setTab(TABS.find(x => t(x) === label) || 'Dashboard')} tone="dark" />

      <div className="space-y-8">
        {error && <ErrorMessage message={error} />}

        {tab === 'Dashboard' && <AgencyDashboard agency={agency} clients={clients} members={members} onQuickAction={(target) => setTab(target as Tab)} onOpenClient={openClient} />}
        {tab === 'Clients' && <ClientDirectory agency={agency} clients={clients} canManage={can('clients:manage', membership)} onOpenClient={openClient} onReload={loadAgency} />}
        {tab === 'Members' && <AgencyMembers agency={agency} members={members} membership={membership} selfUid={user?.uid || ''} onReload={loadAgency} />}
        {tab === 'Analytics' && <AgencyAnalytics agency={agency} clients={clients} members={members} />}
        {tab === 'Budgets' && (
          <div className="space-y-6">
            <CapacityPanel
              title={t('Plan capacity & expansions')}
              rows={[
                {
                  label: t('Workspaces (clients)'),
                  used: clients.length,
                  cap: (DEFAULT_PRICING_CONFIG.plans.agency.workspaces || 0) + (agency?.extra_workspaces || 0),
                  ...(agency?.owner_id === user?.uid ? {
                    buyLabel: t('Add workspace ${price}', { price: DEFAULT_PRICING_CONFIG.expansion.workspace }),
                    onBuy: async () => { await callPurchaseExpansion({ type: 'workspace', level: 'agency', containerId: activeId }); await loadAgency(); },
                  } : {}),
                },
                {
                  label: t('Members'),
                  used: agency?.member_count || members.length,
                  cap: (DEFAULT_PRICING_CONFIG.plans.agency.maxMembers || 0) + (agency?.extra_members || 0),
                  ...(agency?.owner_id === user?.uid ? {
                    buyLabel: t('Add seat ${price}', { price: DEFAULT_PRICING_CONFIG.expansion.member }),
                    onBuy: async () => { await callPurchaseExpansion({ type: 'member', level: 'agency', containerId: activeId }); await loadAgency(); },
                  } : {}),
                },
              ]}
            />
            <TokenBudgets agency={agency} clients={clients} agencyId={activeId} canManage={can('clients:manage', membership)} onReload={loadAgency} />
          </div>
        )}
        {tab === 'Settings' && (
          can('settings:manage', membership) ? (
            <div className="space-y-6 max-w-2xl">
              <Card title={t('General')}>
                <Input label={t('Agency name')} placeholder={t('Agency name')} value={agName} onChange={(e) => setAgName(e.target.value)} />
                <PrimaryButton onClick={saveAgency}>{t('Save changes')}</PrimaryButton>
              </Card>
              {isPrivileged && selfMember?.role === 'agency_owner' && (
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
                        <SecondaryButton size="sm" onClick={transferAgency} disabled={!transferTo}>{t('Transfer ownership')}</SecondaryButton>
                      </div>
                    </div>
                    <div className="pt-8 border-t border-gray-100">
                      <p className="text-[10px] font-bold text-[#E00000] uppercase tracking-widest mb-2">{t('Archive agency')}</p>
                      <p className="text-xs text-gray-500 mb-4 leading-relaxed">{t('Archiving disables the agency for every member.')}</p>
                      {confirmArchive ? (
                        <div className="flex flex-wrap items-center gap-3">
                          <PrimaryButton size="sm" onClick={archiveAgency}>{t('Yes, archive agency')}</PrimaryButton>
                          <SecondaryButton size="sm" onClick={() => setConfirmArchive(false)}>{t('Cancel')}</SecondaryButton>
                        </div>
                      ) : (
                        <SecondaryButton size="sm" onClick={() => setConfirmArchive(true)}>{t('Archive agency')}</SecondaryButton>
                      )}
                    </div>
                  </div>
                </Card>
              )}
            </div>
          ) : <PermissionDenied message={t('You do not have permission to manage agency settings')} />
        )}
      </div>
    </div>
  );
};

export default AgencyHub;
