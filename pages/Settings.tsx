// Settings — account management hub. Real where supported (Profile, Account, Security via
// Firebase, Notifications, Subscription, Billing); polished "Coming soon" stubs for features
// without backend yet (2FA, sessions, login history, integrations, invoices). Profile/account/
// notification writes go through updateUserProfile (allowlisted; economy fields stay server-only).

import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  updatePassword, EmailAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup,
} from 'firebase/auth';
import {
  PageHeader, Card, PrimaryButton, SecondaryButton, Input, Select, Tabs, ComingSoon, LoadingState,
  SuccessMessage, ErrorMessage, Skeleton, EmptyState, LedgerRow,
} from '../components/UI';
import { GoogleButton } from '../components/auth/AuthField';
import SubscriptionPanel from '../components/SubscriptionPanel';
import { TokenStore } from '../components/TokenStore';
import { useAuth } from '../context/AuthContext';
import { useScope } from '../context/ScopeContext';
import { googleProvider } from '../services/firebase';
import {
  updateUserProfile, getUserPaymentHistory, callRequestPasswordReset, callDeleteAccount, DeleteAccountResult,
  callListShareLinks, callRevokeShareLink, ShareLinkRow,
} from '../services/persistenceService';
import { downloadAsCSV, paymentsToCSV } from '../services/exportService';
import { paymentView } from '../services/payments';
import { PaymentRecord, NotificationPrefs } from '../types';
import { canSeeFeature, tierAtLeast } from '../config/access';
import { PASSWORD_MIN, passwordProblem } from '../config/auth';
import { SecurityEngine } from '../services/securityEngine';
import { LANGUAGES, normaliseLanguage } from '../config/languages';
import { useT, T } from '../i18n/react';
import { msg, formatDate } from '../i18n/core';

const TIMEZONES = ['UTC', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'Europe/London', 'Europe/Berlin', 'Africa/Lagos', 'Asia/Dubai', 'Asia/Kolkata', 'Asia/Singapore', 'Australia/Sydney'];
// Stored as a code (en de fr es zh it). It sets the language analyses are written in; a name saved by the
// old dropdown ("Spanish") is read as its code, and a dropped language (Arabic) as English.
const LANGUAGE_OPTIONS = LANGUAGES.map((l) => ({ value: l.code, label: l.label }));

const toOptions = (values: string[], placeholder: string) => [
  { value: '', label: placeholder },
  ...values.map((v) => ({ value: v, label: v })),
];

// --- small local pieces ---
const Toggle: React.FC<{ label: string; description?: string; checked: boolean; onChange: (v: boolean) => void }> =
  ({ label, description, checked, onChange }) => (
    <div className="flex items-center justify-between gap-6 py-5 border-b border-gray-100 last:border-0">
      <div className="min-w-0">
        <p className="text-sm font-bold text-[#0B0B0B]">{label}</p>
        {description && <p className="text-xs text-gray-500 font-medium mt-1">{description}</p>}
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={`shrink-0 w-12 h-7 rounded-full p-1 transition-colors ${checked ? 'bg-[#FF0000]' : 'bg-gray-200'}`}
      >
        <span className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
      </button>
    </div>
  );

// A roadmap item: something the product will do, shown with a single shared "Coming soon" badge.
const RoadmapRow: React.FC<{ title: string; description: string }> = ({ title, description }) => (
  <div className="p-5 rounded-2xl bg-gray-50 border border-gray-100 flex items-center justify-between gap-4">
    <div className="min-w-0">
      <p className="text-sm font-bold text-[#0B0B0B]">{title}</p>
      <p className="text-xs text-gray-500 font-medium mt-1">{description}</p>
    </div>
    <ComingSoon className="shrink-0" />
  </div>
);

// Save feedback: the tone is tracked explicitly rather than inferred from the message text.
const Flash: React.FC<{ msg: string; error: boolean }> = ({ msg, error }) =>
  msg ? (error ? <ErrorMessage message={msg} className="mt-6" /> : <SuccessMessage message={msg} className="mt-6" />) : null;

// Container kinds arrive as data (and key CONTAINER_PATH); shown through t(kind).
const CONTAINER_KINDS = [msg('workspace'), msg('agency'), msg('enterprise')] as const;
// Where a container's settings live, for the refusal state's "archive or transfer first" links.
const CONTAINER_PATH: Record<string, string> = { workspace: '/team', agency: '/agency', enterprise: '/enterprise' };
const sum = (counts: Record<string, number> | undefined, keys: string[]) => keys.reduce((n, k) => n + (counts?.[k] || 0), 0);

const Settings: React.FC = () => {
  const { t, tp } = useT();
  const { user, profile, refreshProfile, profileError, signOut } = useAuth();
  const { memberships } = useScope();
  const navigate = useNavigate();
  const accessCtx = { profile, memberships };

  const showWorkspace = tierAtLeast(profile?.tier, 'team') || memberships.some(m => m.family === 'workspace');
  const tabs = useMemo(
    () => ['Profile', 'Account', 'Security', 'Notifications', 'Subscription', 'Billing', 'Integrations', ...(showWorkspace ? ['Workspace'] : [])],
    [showWorkspace]);
  const [activeTab, setActiveTab] = useState('Profile');

  // --- profile/account form state (seeded from profile) ---
  const [form, setForm] = useState({
    first_name: '', last_name: '', company_name: '', job_title: '', bio: '',
    username: '', timezone: '', language: '',
  });
  const [prefs, setPrefs] = useState<NotificationPrefs>({ analysis: true, token: true, product: true, workspace: true, email: true });

  useEffect(() => {
    if (!profile) return;
    setForm({
      first_name: profile.first_name || '', last_name: profile.last_name || '',
      company_name: profile.company_name || '', job_title: profile.job_title || '',
      bio: profile.bio || '', username: profile.username || '',
      timezone: profile.timezone || '', language: normaliseLanguage(profile.language),
    });
    setPrefs({
      analysis: profile.notification_prefs?.analysis ?? true,
      token: profile.notification_prefs?.token ?? true,
      product: profile.notification_prefs?.product ?? true,
      workspace: profile.notification_prefs?.workspace ?? true,
      email: profile.notification_prefs?.email ?? true,
    });
  }, [profile]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState(false);
  const saveProfile = async (fields: Partial<typeof form>) => {
    if (!user) return;
    setSavingProfile(true); setProfileMsg(''); setProfileErr(false);
    try {
      await updateUserProfile(user.uid, fields);
      await refreshProfile();
      setProfileMsg(t('Saved.'));
      setTimeout(() => setProfileMsg(''), 3000);
    } catch (e: any) {
      setProfileErr(true);
      setProfileMsg(e.message || t('Save failed.'));
    } finally { setSavingProfile(false); }
  };

  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsMsg, setPrefsMsg] = useState('');
  const [prefsErr, setPrefsErr] = useState(false);
  const savePrefs = async (next: NotificationPrefs) => {
    setPrefs(next);
    if (!user) return;
    setSavingPrefs(true); setPrefsMsg(''); setPrefsErr(false);
    try {
      await updateUserProfile(user.uid, { notification_prefs: next });
      await refreshProfile();
      setPrefsMsg(t('Preferences saved.'));
      setTimeout(() => setPrefsMsg(''), 3000);
    } catch (e: any) { setPrefsErr(true); setPrefsMsg(e.message || t('Save failed.')); }
    finally { setSavingPrefs(false); }
  };

  // --- security ---
  const isPasswordUser = !!user?.providerData?.some(p => p.providerId === 'password');
  const [pwd, setPwd] = useState({ current: '', next: '' });
  const [securityMsg, setSecurityMsg] = useState(''); const [securityErr, setSecurityErr] = useState(false);
  const sendReset = async () => {
    if (!user || !user.email) return;
    setSecurityMsg(''); setSecurityErr(false);
    try { await callRequestPasswordReset(user.email); setSecurityMsg(t('Password reset email sent.')); }
    catch (e: any) { setSecurityErr(true); setSecurityMsg(e.message || t('Could not send reset email.')); }
  };
  const changePassword = async () => {
    if (!user || !user.email) return;
    setSecurityMsg(''); setSecurityErr(false);
    const tooShort = passwordProblem(pwd.next);
    if (tooShort) { setSecurityErr(true); setSecurityMsg(tooShort); return; }
    try {
      const cred = EmailAuthProvider.credential(user.email, pwd.current);
      await reauthenticateWithCredential(user, cred);
      await updatePassword(user, pwd.next);
      setPwd({ current: '', next: '' });
      setSecurityMsg(t('Password updated.'));
    } catch (e: any) { setSecurityErr(true); setSecurityMsg(e.message || t('Could not update password.')); }
  };

  // --- danger zone: account deletion (docs/qa-fix-deletion-flow.md) ---
  // Check (dry run) → Verify (re-auth) → Confirm (type DELETE) → sign out → /auth?deleted=1.
  type CheckState = { status: 'idle' | 'checking' | 'ready' | 'refused' | 'failed'; manifest?: DeleteAccountResult };
  const [confirming, setConfirming] = useState(false);
  const [check, setCheck] = useState<CheckState>({ status: 'idle' });
  const [confirmText, setConfirmText] = useState('');
  const [reauthPwd, setReauthPwd] = useState('');
  const [reauthed, setReauthed] = useState(false);          // Google users, after reauthenticateWithPopup
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const canDelete = check.status === 'ready' && confirmText === 'DELETE' && (isPasswordUser ? reauthPwd.length > 0 : reauthed) && !deleting;

  const runCheck = async () => {
    setCheck({ status: 'checking' }); setDeleteError('');
    try {
      const manifest = await callDeleteAccount({ confirm: 'DELETE', dryRun: true });
      setCheck({ status: manifest.refusal ? 'refused' : 'ready', manifest });
    } catch {
      setCheck({ status: 'failed' });
      setDeleteError(t("We couldn't check your account. Check your connection and try again."));
    }
  };
  const openDeletion = () => { setConfirming(true); runCheck(); };
  const closeDeletion = () => {
    setConfirming(false); setCheck({ status: 'idle' });
    setConfirmText(''); setReauthPwd(''); setReauthed(false); setDeleteError('');
  };

  const reauthWithGoogle = async () => {
    if (!user) return;
    setDeleteError('');
    try { await reauthenticateWithPopup(user, googleProvider); setReauthed(true); }
    catch (err: any) {
      const code = err?.code || '';
      setDeleteError(
        code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' ? t('The Google window closed before we could verify you.')
        : code === 'auth/popup-blocked' ? t('Your browser blocked the Google popup. Allow popups for this site, then retry.')
        : code === 'auth/user-mismatch' ? t('That Google account is not the one you are signed in with.')
        : SecurityEngine.sanitizeErrorMessage(err?.message || t('Google verification failed.')));
    }
  };

  const deleteAccountNow = async () => {
    if (!user || !canDelete) return;
    setDeleteError('');
    // Step 1: fresh client credential. Password users prove it here; Google users already did.
    if (isPasswordUser) {
      try {
        if (!user.email) throw new Error(t('No email on this account.'));
        await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, reauthPwd));
      } catch (err: any) {
        const code = err?.code || '';
        setDeleteError(code === 'auth/wrong-password' || code === 'auth/invalid-credential' || code === 'auth/invalid-login-credentials'
          ? t("That password doesn't match. Nothing was deleted.")
          : code === 'auth/too-many-requests' ? t('Too many attempts. Wait a few minutes and try again. Nothing was deleted.')
          : SecurityEngine.sanitizeErrorMessage(err?.message || t('Could not verify your password.')));
        return;
      }
    }
    // Step 2: the callable carries the new auth_time (server refuses anything older than 5 minutes).
    setDeleting(true);
    try {
      await user.getIdToken(true);
      const result = await callDeleteAccount({ confirm: 'DELETE' });
      if (result.refusal) { setCheck({ status: 'refused', manifest: result }); setDeleting(false); return; }
      // Sign out first, or the /auth route's `user ? <Navigate to="/" />` fires.
      await signOut();
      navigate('/auth?deleted=1', { replace: true });
    } catch (err: any) {
      setDeleting(false);
      const code = (err?.code || '').toString().replace(/^functions\//, '');
      const details = err?.details || {};
      if (code === 'failed-precondition' && Array.isArray(details.containers)) {
        // Ownership changed mid-flow: show the same refusal state as the check.
        setCheck({ status: 'refused', manifest: { ok: false, deleted: {}, retained: [], refusal: details } });
      } else if (code === 'failed-precondition' && details.reason === 'reauth-required') {
        setReauthed(false); setReauthPwd('');
        setDeleteError(t('Your verification expired. Verify again to continue.'));
      } else if (code === 'permission-denied') {
        setDeleteError(err?.message || t('Admin accounts are deleted from the admin console.'));
      } else if (code === 'unauthenticated' || err?.code === 'auth/requires-recent-login') {
        setDeleteError(t('Please sign out, sign in again, and retry.'));
      } else {
        setDeleteError(SecurityEngine.sanitizeErrorMessage(err?.message || t('Deletion did not finish. Nothing you did caused this; try again in a moment.')));
      }
    }
  };

  // --- share links (Account tab) ---
  const [shares, setShares] = useState<ShareLinkRow[] | null>(null);
  const [sharesErr, setSharesErr] = useState('');
  const [revoking, setRevoking] = useState('');
  useEffect(() => {
    if (!user || activeTab !== 'Account') return;
    let live = true;
    callListShareLinks()
      .then((rows) => { if (live) { setShares(rows); setSharesErr(''); } })
      .catch(() => { if (live) { setShares([]); setSharesErr(t('We could not load your share links. Try again in a moment.')); } });
    return () => { live = false; };
  }, [user, activeTab]);

  const revokeShare = async (id: string) => {
    setRevoking(id);
    try {
      await callRevokeShareLink(id);
      /* Dropped from the list rather than re-fetched: the row's only action is done, and
         a spinner over a list of one is worse than the row simply leaving. */
      setShares((rows) => (rows || []).filter((r) => r.id !== id));
    } catch {
      setSharesErr(t('That link could not be switched off. Try again in a moment.'));
    } finally {
      setRevoking('');
    }
  };

  // --- billing ---
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [paymentsErr, setPaymentsErr] = useState<string | null>(null);
  useEffect(() => {
    if (!user || activeTab !== 'Billing') return;
    setLoadingPayments(true);
    setPaymentsErr(null);
    getUserPaymentHistory(user.uid)
      .then(setPayments)
      .catch(() => setPaymentsErr(t('We could not load your transactions. Please try again.')))
      .finally(() => setLoadingPayments(false));
  }, [user, activeTab]);

  // While the server purges, the profile read may already fail; this must win over the retry card below.
  if (deleting) return <LoadingState message={t('Deleting your account')} />;

  if (!profile) {
    // Spun forever when the read failed; now it says so and offers a retry.
    if (profileError) {
      return (
        <div className="max-w-md">
          <ErrorMessage message={t("We couldn't load your account: {error}", { error: profileError })} />
          <SecondaryButton onClick={() => refreshProfile()} className="mt-6" tone="dark">{t('Retry')}</SecondaryButton>
        </div>
      );
    }
    return <LoadingState message={t('Loading your settings')} />;
  }
  const initials = (profile.first_name?.[0] || profile.email?.[0] || 'U').toUpperCase();
  const isFree = profile.tier === 'free';

  return (
    <div>
      <PageHeader title={t('Settings')} subtitle={t('Manage your profile, account, security, notifications, and subscription.')} />
      <Tabs tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} label={t('Sections')} />

      {/* ---------- PROFILE ---------- */}
      {activeTab === 'Profile' && (
        <Card>
          <div className="flex flex-wrap items-center gap-6 mb-10">
            <div className="w-20 h-20 rounded-full bg-[#FF0000] text-white flex items-center justify-center text-2xl font-black shrink-0">{initials}</div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#0B0B0B] truncate">{[form.first_name, form.last_name].filter(Boolean).join(' ') || profile.email}</p>
              <div className="mt-2"><ComingSoon label={t('Photo upload coming soon')} /></div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
            <Input label={t('First name')} placeholder={t('Your first name')} autoComplete="given-name" value={form.first_name} onChange={set('first_name')} />
            <Input label={t('Last name')} placeholder={t('Your last name')} autoComplete="family-name" value={form.last_name} onChange={set('last_name')} />
            <Input label={t('Company')} placeholder={t('Where you work')} autoComplete="organization" value={form.company_name} onChange={set('company_name')} />
            <Input label={t('Job title')} placeholder={t('Your role')} autoComplete="organization-title" value={form.job_title} onChange={set('job_title')} />
          </div>
          <Input label={t('Bio')} placeholder={t('A short description of you and what you do')} value={form.bio} onChange={set('bio')} multiline />
          <PrimaryButton onClick={() => saveProfile({ first_name: form.first_name, last_name: form.last_name, company_name: form.company_name, job_title: form.job_title, bio: form.bio })} disabled={savingProfile}>
            {savingProfile ? t('Saving…') : t('Save profile')}
          </PrimaryButton>
          <Flash msg={profileMsg} error={profileErr} />
        </Card>
      )}

      {/* ---------- ACCOUNT ---------- */}
      {activeTab === 'Account' && (
        <>
        <Card>
          <Input
            label={t('Email address')}
            placeholder=""
            value={profile.email}
            onChange={() => {}}
            disabled
            labelRight={<ComingSoon label={t('Changes coming soon')} />}
          />
          <Input label={t('Username')} placeholder={t('Choose a username')} autoComplete="username" value={form.username} onChange={set('username')} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
            <Select label={t('Time zone')} value={form.timezone} options={toOptions(TIMEZONES, t('Select a time zone'))} onChange={(v) => setForm(f => ({ ...f, timezone: v }))} />
            <div className="mb-6">
              <Select compact label={t('Language')} value={form.language} options={LANGUAGE_OPTIONS} onChange={(v) => setForm(f => ({ ...f, language: v }))} />
              <p className="mt-2 text-xs text-gray-500">{t('Your analyses are written in this language.')}</p>
            </div>
          </div>
          <PrimaryButton onClick={() => saveProfile({ username: form.username, timezone: form.timezone, language: form.language })} disabled={savingProfile}>
            {savingProfile ? t('Saving…') : t('Save account')}
          </PrimaryButton>
          <Flash msg={profileMsg} error={profileErr} />
        </Card>

        {/* ---------- SHARE LINKS ----------
            The page at /s/:id tells its reader the sharer can switch it off at any time.
            This is where they do it; without it that sentence is a promise the product
            does not keep. */}
        <Card className="mt-6" title={t('Share links')}>
          <p className="text-sm text-gray-500 font-medium leading-relaxed mb-5">
            {t('Anyone holding one of these links can read that result without signing in. Switching a link off takes effect immediately.')}
          </p>
          {sharesErr && <ErrorMessage message={sharesErr} />}
          {shares === null ? <Skeleton className="h-16" /> : shares.length === 0 ? (
            <p className="text-sm text-gray-500 font-medium"><T k="You have not shared any results yet. Use {share} on a result to create a link." share={<strong>{t('Share')}</strong>} /></p>
          ) : (
            <div className="divide-y divide-gray-100">
              {shares.map((row) => (
                <div key={row.id} className="flex flex-wrap items-center gap-4 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-[#0B0B0B]">
                      {row.label}{row.score != null && <span className="text-gray-500"> · {t('{score}/100', { score: row.score })}</span>}
                    </p>
                    <p className="text-xs text-gray-500 font-medium break-all">{row.url}</p>
                    <p className="text-[11px] text-gray-500 font-medium mt-1">
                      {tp('{n} view', '{n} views', row.views)}
                      {row.created_at && ` · ${t('shared {date}', { date: formatDate(row.created_at, { year: 'numeric', month: 'numeric', day: 'numeric' }) })}`}
                    </p>
                  </div>
                  <SecondaryButton tone="dark" onClick={() => revokeShare(row.id)} disabled={revoking === row.id}>
                    {revoking === row.id ? t('Switching off…') : t('Turn link off')}
                  </SecondaryButton>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* ---------- DANGER ZONE (Privacy §8; flow in docs/qa-fix-deletion-flow.md) ---------- */}
        <Card className="mt-6 !border-red-200">
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#B91C1C] mb-3">{t('Danger zone')}</p>
          <h3 className="text-lg font-bold tracking-tight text-[#0B0B0B] mb-3">{t('Delete your account')}</h3>
          <p className="text-sm text-gray-500 font-medium leading-relaxed mb-3">
            {t('This permanently deletes your profile, saved analyses, history, reports, notifications and your seats in any workspace. Unused tokens are forfeited and cannot be refunded.')}
          </p>
          <p className="text-sm text-gray-500 font-medium leading-relaxed mb-8">
            <T k="Payment receipts and audit records are kept for as long as the law requires, with your name and email replaced by an anonymous id ({link})." link={<Link to="/privacy#s6" className="font-bold text-[#0B0B0B] hover:text-[#FF0000] transition-colors">{t('Privacy policy §6')}</Link>} />
          </p>

          {!confirming ? (
            <SecondaryButton tone="danger" onClick={openDeletion}>{t('Delete account')}</SecondaryButton>
          ) : (
            <div role="group" aria-label={t('Confirm account deletion')} aria-busy={check.status === 'checking'} className="p-5 sm:p-6 rounded-2xl bg-red-50 border border-red-100 animate-in fade-in duration-300">
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#B91C1C] mb-5">{t('Confirm deletion')}</p>

              {check.status === 'checking' && (
                <p className="text-sm text-gray-500 font-medium mb-6">{t('Checking your account…')}</p>
              )}

              {check.status === 'refused' && check.manifest?.refusal && (() => {
                const r = check.manifest.refusal;
                return r.reason === 'suspended' ? (
                  <p className="text-sm text-gray-600 font-medium leading-relaxed mb-6">
                    <T k="This account is suspended, so it has to be closed by support. Email {email} and we will take it from there." email={<a href="mailto:support@marketbrainos.app" className="font-bold text-[#0B0B0B] hover:text-[#FF0000] transition-colors">support@marketbrainos.app</a>} />
                  </p>
                ) : (
                  <div className="mb-6">
                    <p className="text-sm font-bold text-[#0B0B0B] mb-2">{tp('You still own {n} team.', 'You still own {n} teams.', r.containers.length)}</p>
                    <p className="text-sm text-gray-600 font-medium leading-relaxed mb-4">
                      {r.containers.length === 1
                        ? t('Before you can delete your account, archive it or hand it to another member. Archive from its Settings tab; transfer from Members → Make owner (you stay on as admin), then come back here.')
                        : t('Before you can delete your account, archive each one or hand it to another member. Archive from its Settings tab; transfer from Members → Make owner (you stay on as admin), then come back here.')}
                    </p>
                    <ul className="space-y-2">
                      {r.containers.map((c) => (
                        <li key={`${c.kind}_${c.id}`} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-white border border-red-100">
                          <span className="text-sm font-bold text-[#0B0B0B] min-w-0 truncate">{c.name}</span>
                          <Link to={CONTAINER_PATH[c.kind] || '/'} className="text-[10px] font-bold uppercase tracking-widest text-[#E00000] hover:text-[#D40000] transition-colors whitespace-nowrap">
                            {t('{kind} settings →', { kind: t(c.kind) })}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })()}

              {check.status === 'ready' && (() => {
                const d = check.manifest?.deleted;
                const analyses = sum(d, ['tool_analysis_results', 'angleminer_results', 'testlab_results', 'conversion_doctor_results', 'workflow_runs']);
                const reports = d?.reports || 0;
                const sentInvites = sum(d, ['workspace_invitations_sent', 'agency_invitations_sent', 'enterprise_invitations_sent']);
                const myInvites = sum(d, ['workspace_invitations', 'agency_invitations', 'enterprise_invitations']);
                const paid = profile.tier !== 'free' && profile.subscription_status !== 'cancelled';
                const tierLabel = t(profile.tier.charAt(0).toUpperCase() + profile.tier.slice(1));
                return (
                  <div className="mb-6 space-y-3 text-sm text-gray-600 font-medium leading-relaxed">
                    <p><T k="{label} your profile, sign-in, every analysis and report you created — including ones shared with your team — your history, notifications, memberships and open invitations." label={<strong className="text-[#0B0B0B]">{t('Deleted now:')}</strong>} /></p>
                    <p><T k="{label} payment records and security logs, because the law and our accountants require them ({link}). Your name and email are removed from them; only a scrambled reference remains." label={<strong className="text-[#0B0B0B]">{t('Kept:')}</strong>} link={<Link to="/privacy#s6" className="font-bold text-[#0B0B0B] hover:text-[#FF0000] transition-colors">{t('Privacy Policy §6')}</Link>} /></p>
                    {(analyses > 0 || reports > 0) && (
                      <p>{t('{analyses} and {reports} you created will be deleted.', { analyses: tp('{n} analysis', '{n} analyses', analyses), reports: tp('{n} report', '{n} reports', reports) })}</p>
                    )}
                    {profile.billing_mode === 'subscription' && (
                      <p>{t("Your dollar subscription is cancelled when the account is deleted, so you won't be charged again.")}</p>
                    )}
                    {paid && (
                      <p><T k="Your {plan} plan ends immediately. {monthly} monthly and {purchased} purchased tokens are forfeited — they are not refunded and cannot move to another account. If you want to spend them first, keep your account and come back later." plan={<strong className="text-[#0B0B0B]">{tierLabel}</strong>} monthly={<strong className="text-[#0B0B0B]">{profile.monthly_tokens ?? profile.tokens}</strong>} purchased={<strong className="text-[#0B0B0B]">{profile.purchased_tokens ?? 0}</strong>} /></p>
                    )}
                    {sentInvites > 0 && <p>{t('{invitations} you sent will be withdrawn.', { invitations: tp('{n} invitation', '{n} invitations', sentInvites) })}</p>}
                    {myInvites > 0 && <p>{t('{invitations} waiting for you will be removed.', { invitations: tp('{n} invitation', '{n} invitations', myInvites) })}</p>}
                  </div>
                );
              })()}

              {check.status === 'ready' && (
                <>
                  <Input
                    label={t('Type DELETE to confirm')}
                    placeholder="DELETE"
                    autoComplete="off"
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    disabled={deleting}
                    hint={t('Upper case, exactly as shown.')}
                  />
                  {isPasswordUser ? (
                    <Input
                      label={t('Your password')}
                      type="password"
                      autoComplete="current-password"
                      placeholder={t('Enter your password to continue')}
                      value={reauthPwd}
                      onChange={(e) => setReauthPwd(e.target.value)}
                      disabled={deleting}
                      hint={t('We check it is really you before deleting anything.')}
                    />
                  ) : (
                    <div className="mb-6">
                      <p className="text-[11px] font-bold tracking-widest uppercase text-gray-500 mb-2">{t('Confirm it is you')}</p>
                      <GoogleButton onClick={reauthWithGoogle} disabled={deleting || reauthed} label={reauthed ? t('Verified with Google') : t('Continue with Google')} />
                    </div>
                  )}
                </>
              )}

              {/* Live region is always present so the first error is announced, not just later ones. */}
              <div aria-live="polite">
                {deleteError && <ErrorMessage message={deleteError} className="mb-6" />}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {check.status === 'ready' && (
                  <PrimaryButton danger onClick={deleteAccountNow} disabled={!canDelete} className="w-full sm:w-auto">
                    {deleting ? t('Deleting…') : t('Delete my account permanently')}
                  </PrimaryButton>
                )}
                {check.status === 'failed' && (
                  <SecondaryButton onClick={runCheck}>{t('Retry')}</SecondaryButton>
                )}
                <SecondaryButton onClick={closeDeletion} disabled={deleting}>
                  {check.status === 'ready' ? t('Keep my account') : t('Close')}
                </SecondaryButton>
              </div>
            </div>
          )}
        </Card>
        </>
      )}

      {/* ---------- SECURITY ---------- */}
      {activeTab === 'Security' && (
        <div className="space-y-6">
          <Card title={t('Password')}>
            {isPasswordUser ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
                  <Input label={t('Current password')} type="password" autoComplete="current-password" placeholder={t('Enter your current password')} value={pwd.current} onChange={(e) => setPwd(p => ({ ...p, current: e.target.value }))} />
                  <Input label={t('New password')} type="password" autoComplete="new-password" placeholder={t('At least {n} characters', { n: PASSWORD_MIN })} value={pwd.next} onChange={(e) => setPwd(p => ({ ...p, next: e.target.value }))} />
                </div>
                <div className="flex flex-wrap gap-4">
                  <PrimaryButton onClick={changePassword}>{t('Update password')}</PrimaryButton>
                  <SecondaryButton onClick={sendReset}>{t('Send reset email')}</SecondaryButton>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-gray-500 font-medium leading-relaxed mb-8">{t('You signed in with Google, so there is no password to change here. You can still send a reset email to set one.')}</p>
                <SecondaryButton onClick={sendReset}>{t('Send password reset email')}</SecondaryButton>
              </>
            )}
            <Flash msg={securityMsg} error={securityErr} />
          </Card>
          <Card title={t('Advanced security')}>
            <div className="space-y-3">
              <RoadmapRow title={t('Two-factor authentication')} description={t('Add a second step at sign-in for extra protection.')} />
              <RoadmapRow title={t('Active sessions')} description={t('See and revoke devices currently signed in.')} />
              <RoadmapRow title={t('Login history')} description={t('Review recent sign-in activity on your account.')} />
            </div>
          </Card>
        </div>
      )}

      {/* ---------- NOTIFICATIONS ---------- */}
      {activeTab === 'Notifications' && (
        <Card title={t('Notification preferences')}>
          <Toggle label={t('Analysis complete')} description={t('When an analysis finishes running.')} checked={!!prefs.analysis} onChange={(v) => savePrefs({ ...prefs, analysis: v })} />
          <Toggle label={t('Token alerts')} description={t('Low balance and top-up confirmations.')} checked={!!prefs.token} onChange={(v) => savePrefs({ ...prefs, token: v })} />
          <Toggle label={t('Product updates')} description={t('New features and improvements.')} checked={!!prefs.product} onChange={(v) => savePrefs({ ...prefs, product: v })} />
          <Toggle label={t('Workspace notifications')} description={t('Member, client, and report activity.')} checked={!!prefs.workspace} onChange={(v) => savePrefs({ ...prefs, workspace: v })} />
          <Toggle label={t('Email')} description={t('Master switch for the email channel.')} checked={!!prefs.email} onChange={(v) => savePrefs({ ...prefs, email: v })} />
          <Flash msg={prefsMsg} error={prefsErr} />
          {savingPrefs && <p className="mt-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest">{t('Saving…')}</p>}
        </Card>
      )}

      {/* ---------- SUBSCRIPTION ---------- */}
      {activeTab === 'Subscription' && <SubscriptionPanel />}

      {/* ---------- BILLING ---------- */}
      {activeTab === 'Billing' && (
        <div className="space-y-6">
          <Card title={t('Billing center')}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-gray-500 font-medium">{t('See your plan, renewal date, token balance, expansions and invoices in one place.')}</p>
              <PrimaryButton to="/billing" size="sm">{t('Open billing center')}</PrimaryButton>
            </div>
          </Card>
          <Card title={t('Token store')}>
            <p className="text-sm text-gray-500 font-medium mb-8">
              {isFree
                ? t('Token packs are available on Pro and higher. Your Free allowance is a one-time balance and does not refill.')
                : t('Buy token packs to top up your balance. Purchased tokens never expire and are spent only after your monthly allowance runs out.')}
            </p>
            <TokenStore onPurchased={() => { if (user) getUserPaymentHistory(user.uid).then(setPayments).catch(() => {}); }} />
          </Card>
          <Card title={t('Transaction history')}>
            {loadingPayments ? (
              <div className="space-y-3" aria-busy="true">
                {[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : paymentsErr ? (
              <ErrorMessage message={paymentsErr} />
            ) : payments.length === 0 ? (
              <EmptyState message={t('No transactions yet')} submessage={t('Token purchases and plan changes will show up here.')} />
            ) : (
              <>
                <div className="space-y-3 mb-8">
                  {payments.map(p => {
                    const v = paymentView(p);
                    return (
                      <LedgerRow
                        key={p.id}
                        when={v.date || new Date(0)}
                        title={v.label}
                        detail={<span className="font-mono">{t('Ref {ref}', { ref: v.reference || t('N/A') })}</span>}
                        right={
                          <div>
                            {p.tokens_credited ? <p className="text-sm font-black text-green-600">{tp('+{n} token', '+{n} tokens', p.tokens_credited)}</p> : null}
                            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{v.display}</p>
                          </div>
                        }
                      />
                    );
                  })}
                </div>
                <button onClick={() => downloadAsCSV('MarketBrainOS_Billing_History', paymentsToCSV(payments))} className="text-[10px] font-bold text-gray-500 hover:text-[#0B0B0B] uppercase tracking-widest transition-colors">{t('Export CSV')}</button>
              </>
            )}
          </Card>
          <Card title={t('Invoices')}>
            <RoadmapRow title={t('Downloadable PDF invoices')} description={t('Formatted invoices for each transaction.')} />
          </Card>
        </div>
      )}

      {/* ---------- INTEGRATIONS ---------- */}
      {activeTab === 'Integrations' && (
        <Card title={t('Integrations')}>
          <p className="text-sm text-gray-500 font-medium mb-8">{t('Connect your marketing stack to enrich analyses. These integrations are on the roadmap.')}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {['Google Analytics', 'Search Console', 'Meta', 'LinkedIn', 'HubSpot', t('CRM systems')].map(name => (
              <RoadmapRow key={name} title={name} description={t('Connect to import data and context.')} />
            ))}
          </div>
        </Card>
      )}

      {/* ---------- WORKSPACE ---------- */}
      {activeTab === 'Workspace' && showWorkspace && (
        <Card title={t('Workspace')}>
          <p className="text-sm text-gray-500 font-medium leading-relaxed mb-8">
            {t('Manage your workspace (members, permissions, branding, and settings) from the Team Workspace.')}
          </p>
          <PrimaryButton to="/team">{t('Open Team Workspace')}</PrimaryButton>
          {canSeeFeature('agencyHub', accessCtx) && (
            <div className="mt-6">
              <Link to="/agency" className="text-[10px] font-bold text-[#E00000] uppercase tracking-widest hover:opacity-60 transition-opacity border-b border-[#FF0000]/20 pb-1">{t('Manage agency clients →')}</Link>
            </div>
          )}
        </Card>
      )}
    </div>
  );
};

export default Settings;
