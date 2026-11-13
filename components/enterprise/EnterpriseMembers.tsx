// Enterprise Suite — Members panel. Two ways to add someone: invite by email (manageEnterpriseMember
// 'invite'; they accept from their own account, so tools/budget are set afterwards via Edit) or create
// the account for them (active immediately) with a role, tool allowlist, and token budget. The
// allowlist/budget are STORED now and will gate once an enterprise-scope analysis path exists (today
// enterprise members act in team/agency).
// Markup is kept identical to team/TeamMembers and agency/AgencyMembers.
import React, { useMemo, useState } from 'react';
import { Card, PrimaryButton, SecondaryButton, Input, Select, Checkbox, Stat, Badge, ErrorMessage, SuccessMessage, ConfirmTapButton } from '../UI';
import { SegmentedControl } from '../SegmentedControl';
import { Enterprise, WorkspaceMember, EnterpriseRole } from '../../types';
import { callCreateEnterpriseMember, callUpdateEnterpriseMember, callManageEnterpriseMember } from '../../services/persistenceService';
import { can, Membership, ROLE_LABELS } from '../../services/permissionService';
import { TOOL_CONFIG_LIST } from '../../config/toolConfigs';
import { DEFAULT_PRICING_CONFIG } from '../../config/pricingConfig';
import { track } from '../../services/analytics';
import { useT } from '../../i18n/react';
import { msg as mark, formatNumber } from '../../i18n/core';

const ASSIGNABLE: EnterpriseRole[] = ['executive_admin', 'department_director', 'department_manager', 'executive_viewer'];
const DEFAULT_BUDGET = 0;
const OWNER_ROLE = 'enterprise_owner';
const POOL_LABEL = mark('Enterprise pool');
const BUDGET_HINT = mark('0 = unlimited within the pool.');
const EMAIL_PLACEHOLDER = 'exec@company.com';

// Shared by the three members panels. The server's invite branch stores only email + role on the
// invitation (tools/budget are not applied at accept), so invite mode hides those fields rather than
// pretending they were saved.
type AddMode = 'invite' | 'create';
const MODE_HINT: Record<AddMode, string> = {
  invite: mark('They receive an email with a link, sign in with their own password, and appear here once they accept. Set their tools and budget from Edit after they join.'),
  create: mark('You set a temporary password and pass it on yourself. They are active immediately and can change it after first sign-in.'),
};
const PASSWORD_HINT = mark('Required if they do not have a MarketBrain OS account yet (min 6 characters).');

const roleTone = (role: string): 'red' | 'blue' | 'neutral' => {
  if (role === 'owner' || role === 'agency_owner' || role === 'enterprise_owner') return 'red';
  if (role === 'admin' || role === 'agency_director' || role === 'executive_admin') return 'blue';
  return 'neutral';
};
const rowAction = 'text-[10px] font-bold text-gray-500 hover:text-[#0B0B0B] uppercase tracking-widest transition-colors';

const EnterpriseMembers: React.FC<{
  enterprise: Enterprise; members: WorkspaceMember[]; membership: Membership | null; selfUid: string; onReload: () => void;
}> = ({ enterprise, members, membership, selfUid, onReload }) => {
  const { t, tp } = useT();
  const MODE_OPTIONS: Array<{ value: AddMode; label: React.ReactNode }> = [
    { value: 'invite', label: t('Invite by email') },
    { value: 'create', label: <><span className="sm:hidden">{t('Create account')}</span><span className="hidden sm:inline">{t('Create account for them')}</span></> },
  ];
  const canManage = can('members:manage', membership);
  const pool = DEFAULT_PRICING_CONFIG.plans.enterprise.monthlyTokens;
  const allocated = useMemo(() => members.reduce((s, m) => s + (m.token_budget || 0), 0), [members]);
  const remaining = Math.max(0, pool - allocated);

  const [editingUid, setEditingUid] = useState<string | null>(null); // null = add mode
  const [mode, setMode] = useState<AddMode>('invite'); // add mode only; reset() leaves it alone
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<EnterpriseRole>('executive_viewer');
  const [tools, setTools] = useState<Set<string>>(new Set());
  const [budget, setBudget] = useState<number>(DEFAULT_BUDGET);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3000); };
  const inviting = !editingUid && mode === 'invite';

  const reset = () => { setEditingUid(null); setEmail(''); setPassword(''); setRole('executive_viewer'); setTools(new Set()); setBudget(DEFAULT_BUDGET); };
  const toggleTool = (moduleKey: string) => setTools((prev) => { const n = new Set(prev); n.has(moduleKey) ? n.delete(moduleKey) : n.add(moduleKey); return n; });
  const startEdit = (m: WorkspaceMember) => {
    setEditingUid(m.uid); setEmail(m.email); setPassword(''); setRole((m.role as EnterpriseRole) || 'executive_viewer');
    setTools(new Set(m.allowed_tools || [])); setBudget(m.token_budget || 0);
  };

  const submit = async () => {
    setError(''); setBusy(true);
    try {
      const allowed_tools = Array.from(tools);
      if (editingUid) {
        await callUpdateEnterpriseMember({ enterpriseId: enterprise.id, targetUid: editingUid, role, allowed_tools, token_budget: budget });
        flash(t('Member updated.'));
      } else if (mode === 'invite') {
        // Wrapper posts { action, payload }; the server reads payload.enterpriseId/email/role only.
        await callManageEnterpriseMember('invite', { enterpriseId: enterprise.id, email, role });
        /* The invite loop is the product's only organic distribution today (part 03 §1),
           and `role` separates a colleague from a client seat. */
        track('invite_sent', { container_type: 'enterprise', role, surface: 'members_panel' });
        flash(t('Invitation sent to {email}.', { email }));
      } else {
        await callCreateEnterpriseMember({ enterpriseId: enterprise.id, email, password, role, allowed_tools, token_budget: budget });
        flash(t('{email} added.', { email }));
      }
      reset(); onReload();
    } catch (e: any) { setError(e.message || t('Failed.')); } finally { setBusy(false); }
  };
  const remove = async (uid: string) => {
    setError('');
    try { await callManageEnterpriseMember('remove', { enterpriseId: enterprise.id, targetUid: uid }); onReload(); }
    catch (e: any) { setError(e.message || t('Remove failed')); }
  };

  return (
    <div className="space-y-8">
      {canManage && (
        <Card title={editingUid ? t('Edit member') : t('Add a member')}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
            <Stat label={t(POOL_LABEL)} value={formatNumber(pool)} />
            <Stat label={t('Allocated')} value={formatNumber(allocated)} />
            <Stat label={t('Unallocated')} value={formatNumber(remaining)} />
          </div>

          {!editingUid && (
            <div className="mb-8">
              <SegmentedControl label={t('How to add this member')} value={mode} onChange={setMode} options={MODE_OPTIONS} />
              <p className="mt-3 text-xs text-gray-500 leading-relaxed">{t(MODE_HINT[mode])}</p>
            </div>
          )}

          <div className={`grid grid-cols-1 gap-3 items-end ${inviting ? 'md:grid-cols-[1fr_auto]' : 'md:grid-cols-[1fr_auto_auto]'}`}>
            <Input compact label={t('Email')} placeholder={EMAIL_PLACEHOLDER} value={email} onChange={(e) => setEmail(e.target.value)} disabled={!!editingUid} />
            <Select compact label={t('Role')} value={role} onChange={(v) => setRole(v as EnterpriseRole)} options={ASSIGNABLE.map(r => ({ value: r, label: t(ROLE_LABELS[r] || r) }))} className="md:w-52" />
            {!inviting && (
              <Input compact label={t('Monthly token budget')} type="number" placeholder="0" value={String(budget)} onChange={(e) => setBudget(Math.max(0, parseInt(e.target.value, 10) || 0))} className="md:w-44" />
            )}
          </div>
          {!inviting && <p className="mt-2 text-xs text-gray-500">{t(BUDGET_HINT)}</p>}
          {!editingUid && mode === 'create' && (
            <div className="mt-6">
              <Input compact label={t('Temporary password')} type="password" autoComplete="new-password" placeholder={t('They can change it after first login')} value={password} onChange={(e) => setPassword(e.target.value)} />
              <p className="mt-2 text-xs text-gray-500">{t(PASSWORD_HINT)}</p>
            </div>
          )}

          {!inviting && (
            <>
              <div className="mt-8">
                <p className="text-[11px] font-bold text-gray-500 tracking-widest uppercase mb-2">{t('Tools this member can use')}</p>
                <p className="text-xs text-gray-500 mb-3">{t('Leave all unchecked to allow every tool.')}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {TOOL_CONFIG_LIST.map((tool) => (
                    <div key={tool.slug} className="p-3 rounded-2xl bg-gray-50 border border-gray-100">
                      <Checkbox label={t(tool.navLabel)} checked={tools.has(tool.module)} onChange={() => toggleTool(tool.module)} className="w-full" />
                    </div>
                  ))}
                </div>
              </div>

              <p className="mt-6 text-xs text-gray-500 leading-relaxed bg-gray-50 border border-gray-100 rounded-2xl p-4">
                {t('Tool and budget limits are saved with the member and apply once enterprise-level analyses are available. Today, members run analyses within their team or agency, where those limits apply.')}
              </p>
            </>
          )}

          <div className="flex flex-wrap items-center gap-3 mt-8">
            <PrimaryButton size="sm" onClick={submit} disabled={busy || (!editingUid && !email)}>
              {busy ? (inviting ? t('Sending…') : t('Saving…')) : editingUid ? t('Save changes') : inviting ? t('Send invitation') : t('Create account')}
            </PrimaryButton>
            {editingUid && <SecondaryButton size="sm" onClick={reset}>{t('Cancel')}</SecondaryButton>}
          </div>
          {msg && <SuccessMessage message={msg} className="mt-4" />}
        </Card>
      )}

      {error && <ErrorMessage message={error} />}

      <Card title={t('Members ({n})', { n: members.length })}>
        <div className="space-y-3">
          {members.map(m => {
            const isOwner = m.role === OWNER_ROLE;
            const cap = m.token_budget || 0;
            const toolCount = (m.allowed_tools || []).length;
            return (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-[#0B0B0B] truncate">{m.uid === selfUid ? t('{email} (you)', { email: m.email }) : m.email}</p>
                    <Badge tone={roleTone(m.role)}>{t(ROLE_LABELS[m.role] || m.role)}</Badge>
                  </div>
                  {!isOwner && (
                    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest tabular-nums mt-1">
                      {t('{tools} · Budget {budget}', { tools: toolCount === 0 ? t('All tools') : tp('{n} tool', '{n} tools', toolCount), budget: cap > 0 ? cap : t('unlimited') })}
                    </p>
                  )}
                </div>
                {canManage && !isOwner && m.uid !== selfUid && (
                  <div className="flex items-center gap-3 shrink-0">
                    <button onClick={() => startEdit(m)} className={rowAction}>{t('Edit')}</button>
                    <ConfirmTapButton onConfirm={() => remove(m.uid)} label={t('Remove')} confirmLabel={t('Confirm remove')} className={`${rowAction} hover:text-[#FF0000]`} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
};

export default EnterpriseMembers;
