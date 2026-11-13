import React, { useEffect, useState } from 'react';
import {
  PageHeader, Card, PrimaryButton, SecondaryButton, Stat, Skeleton, EmptyState, LedgerRow, ErrorMessage, SuccessMessage, LoadingState,
} from '../components/UI';
import { TokenStore } from '../components/TokenStore';
import { useAuth } from '../context/AuthContext';
import { getUserPaymentHistory } from '../services/persistenceService';
import { downloadAsCSV, paymentsToCSV } from '../services/exportService';
import { PaymentRecord } from '../types';
import { PLAN_META, DEFAULT_PRICING_CONFIG, Tier } from '../config/pricingConfig';
import { BillingStatus, callManageBilling, canPay, fetchBillingStatus, formatPrice, startCheckout } from '../services/billing';
import { paymentView } from '../services/payments';
import { checkoutReturn, isPassRenewal, renewPassLabel } from '../services/planActions';
import { track } from '../services/analytics';
import { useT } from '../i18n/react';
import { msg, formatDate, formatNumber } from '../i18n/core';

const LOAD_ERROR = msg('We could not load your billing history. Please try again.');

const BillingCenter: React.FC = () => {
  const { t, tp } = useT();
  const { user, profile, refreshProfile } = useAuth();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Where a Bachs checkout lands the customer (?checkout=success|cancelled&for=kind): say what happened.
  const [returned, setReturned] = useState<'success' | 'cancelled' | null>(null);
  const [returnedFor, setReturnedFor] = useState<'plan' | 'pass' | 'pack' | null>(null);
  /* The pass reminder and expiry emails link here, so a pass is renewed from this page (the same
     naira pass checkout as the plan panel), once payments are live. */
  const [billing, setBilling] = useState<BillingStatus | null>(null);
  const [renewing, setRenewing] = useState(false);
  const [openingPortal, setOpeningPortal] = useState(false);
  const [renewError, setRenewError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    void fetchBillingStatus().then((s) => { if (alive) setBilling(s); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    /* Bachs appends "?checkout_id=" to the return URL literally; checkoutReturn still reads it. */
    const { outcome: q, kind } = checkoutReturn(window.location.search);
    const timers: number[] = [];
    if (q === 'success') {
      setReturned('success');
      setReturnedFor(kind);
      void refreshProfile();
      /* The webhook grants the plan a few seconds after the redirect, so the first refresh can still show
         the old plan: look again at about 5s and 20s. The timers die with the page. */
      for (const ms of [5000, 20000]) timers.push(window.setTimeout(() => { void refreshProfile(); }, ms));
    }
    if (q === 'cancelled') setReturned('cancelled');
    return () => { timers.forEach((t) => window.clearTimeout(t)); };
    /* Runs once on mount. Listing refreshProfile here would loop if it is not memoised:
       refresh → new profile → new function → effect → refresh. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const load = () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    getUserPaymentHistory(user.uid)
      .then(setPayments)
      .catch(() => setError(t(LOAD_ERROR)))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [user]);

  if (!profile) return <LoadingState message={t('Loading your billing')} />;
  const tier = (profile.tier as Tier) || 'free';
  const isFree = tier === 'free';
  const monthly = profile.monthly_tokens ?? profile.tokens ?? 0;
  const purchased = profile.purchased_tokens ?? 0;
  // A naira pass is a one-off 30-day purchase: it has an end date and a naira price, and it does not renew.
  const isPass = !isFree && profile.billing_mode === 'pass';
  // The Free plan never renews: its allowance is a one-time balance.
  const renews = isFree
    ? t('Never')
    : isPass
      ? (profile.pass_expires_at ? formatDate(profile.pass_expires_at, { year: 'numeric', month: 'numeric', day: 'numeric' }) : t('Not set'))
      : profile.plan_renews_at ? formatDate(profile.plan_renews_at, { year: 'numeric', month: 'numeric', day: 'numeric' }) : t('Not set');
  const planName = t(PLAN_META[tier]?.name || tier);
  const price = DEFAULT_PRICING_CONFIG.plans[tier]?.price ?? 0;
  const priceNgn = DEFAULT_PRICING_CONFIG.plans[tier]?.priceNgn;
  /* Amount and cadence are set apart: "₦120,000/30 days" in stat type is wider than a column and
     has nowhere to wrap, so the cadence rides small beside the figure. */
  const priceAmount = isFree ? '$0' : isPass && priceNgn ? formatPrice(priceNgn, 'NGN') : `$${price}`;
  const priceCadence = isFree ? '' : isPass && priceNgn ? t('/30 days') : t('/mo');
  const canRenew = isPassRenewal(profile, tier, 'NGN') && canPay(billing, profile.role);
  const renew = async () => {
    setRenewing(true); setRenewError(null);
    try {
      track('upgrade_clicked', { plan: tier, surface: 'billing_center', signed_in: true });
      await startCheckout('pass', tier, 'NGN');
    } catch (e: any) {
      // The callable writes its refusals for customers: shown as they are.
      setRenewError(e?.message || t('Checkout could not be started.'));
    } finally { setRenewing(false); }
  };
  /* A failed dollar payment is told "Update your card from Billing": this is that action, the same
     manageBilling portal the plan panel opens. */
  const isSub = !isFree && profile.billing_mode === 'subscription';
  const updateCard = async () => {
    setOpeningPortal(true); setRenewError(null);
    try {
      const r = await callManageBilling('portal');
      if (r.url) window.location.assign(r.url);
    } catch (e: any) {
      setRenewError(e?.message || t('The card page could not be opened.'));
    } finally { setOpeningPortal(false); }
  };
  const views = payments.map((p) => ({ p, v: paymentView(p) }));
  const expansions = views.filter(({ v }) => v.kind === 'expansion');

  return (
    <div>
      <PageHeader title={t('Billing Center')} subtitle={t('Your plan, token balance, purchases, and invoices.')} />
      <div className="space-y-6">
        {returned === 'success' && (
          <SuccessMessage message={returnedFor === 'pack'
            ? t('Payment received — your tokens arrive within a minute.')
            : t('Payment received — your plan updates within a minute.')} />
        )}
        {returned === 'cancelled' && <ErrorMessage message={t('Checkout was cancelled. Nothing was charged.')} />}
        <Card title={t('Current plan')}>
          {/* Figures get the card's full width and the actions sit below them: side by side, the
              buttons squeezed three large figures into columns too narrow to hold them. */}
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <Stat label={t('Plan')} value={planName} />
              <Stat label={t('Price')} value={<>{priceAmount}{priceCadence && <span className="text-sm sm:text-base font-bold text-gray-500 tracking-normal">{priceCadence}</span>}</>} />
              <Stat label={isPass ? t('Ends') : t('Renews')} value={renews} />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {canRenew && (
                <PrimaryButton onClick={renew} disabled={renewing}>{renewing ? t('Opening checkout…') : renewPassLabel(tier)}</PrimaryButton>
              )}
              {isSub && (
                <SecondaryButton onClick={updateCard} disabled={openingPortal}>{openingPortal ? t('Opening…') : t('Update card')}</SecondaryButton>
              )}
              <PrimaryButton to="/pricing">{t('Change plan')}</PrimaryButton>
            </div>
          </div>
          {renewError && <ErrorMessage message={renewError} className="mt-6" />}
        </Card>

        <Card title={t('Token balance')}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <Stat label={t('Total')} value={formatNumber(monthly + purchased)} />
            <Stat label={isFree ? t('Free allowance') : t('Monthly allowance')} value={formatNumber(monthly)} />
            <Stat label={t('Purchased (never expire)')} value={formatNumber(purchased)} />
          </div>
          <p className="mt-6 text-sm text-gray-500 font-medium">
            {isFree
              ? t('Your Free allowance is a one-time balance and does not refill. Purchased tokens never expire.')
              : t('Monthly tokens reset each billing cycle; purchased tokens roll over and never expire.')}
          </p>
        </Card>

        <Card title={t('Token store')}>
          <TokenStore onPurchased={load} />
        </Card>

        {expansions.length > 0 && (
          <Card title={t('Expansion purchases')}>
            <div className="space-y-3">
              {expansions.map(({ p, v }) => (
                <LedgerRow
                  key={p.id}
                  when={v.date || new Date(0)}
                  title={v.label}
                  detail={t('Recurring')}
                  right={<p className="text-sm font-black text-[#0B0B0B]">{t('{price}/mo', { price: v.display })}</p>}
                />
              ))}
            </div>
          </Card>
        )}

        <Card title={t('Invoices')}>
          {loading ? (
            <div className="space-y-3" aria-busy="true">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : error ? (
            <ErrorMessage message={error} action={{ label: t('Retry'), onClick: load }} />
          ) : payments.length === 0 ? (
            <EmptyState message={t('No transactions yet')} submessage={t('Subscription payments, token packs and expansions will show up here.')} />
          ) : (
            <>
              <div className="space-y-3 mb-6">
                {views.map(({ p, v }) => (
                  <LedgerRow
                    key={p.id}
                    when={v.date || new Date(0)}
                    title={v.label}
                    detail={<span className="font-mono">{t('Ref: {ref}', { ref: v.reference || t('N/A') })}</span>}
                    right={
                      <div>
                        {p.tokens_credited ? <p className="text-sm font-black text-green-600">{tp('+{n} token', '+{n} tokens', p.tokens_credited)}</p> : null}
                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{v.display}</p>
                      </div>
                    }
                  />
                ))}
              </div>
              <button onClick={() => downloadAsCSV('MarketBrainOS_Billing_History', paymentsToCSV(payments))} className="text-[10px] font-bold text-gray-500 hover:text-[#0B0B0B] uppercase tracking-widest transition-colors">{t('Export CSV')}</button>
            </>
          )}
        </Card>
      </div>
    </div>
  );
};

export default BillingCenter;
