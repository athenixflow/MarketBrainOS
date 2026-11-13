import React, { useEffect, useState } from 'react';
import { Card, PrimaryButton, SecondaryButton, Badge, SuccessMessage, ErrorMessage, useConfirmTap } from './UI';
import { useAuth } from '../context/AuthContext';
import { isPaidTier } from '../config/access';
import { SubscriptionStatus } from '../types';
import { DEFAULT_PRICING_CONFIG, PLAN_META } from '../config/pricingConfig';
import { track } from '../services/analytics';
import { fetchBillingStatus, BillingStatus, Currency, formatPrice, canPay, startCheckout, callManageBilling } from '../services/billing';
import { useCurrency } from './useCurrency';
import CurrencyToggle from './CurrencyToggle';
import { checkoutReturn, renewPassLabel } from '../services/planActions';
import { useT } from '../i18n/react';
import { msg, formatDate } from '../i18n/core';

// Derived, never hardcoded: plan copy must track the pricing config or it drifts (it previously
// advertised 200 tokens while the config granted 100).
const PRO = DEFAULT_PRICING_CONFIG.plans.pro;

type BadgeTone = 'neutral' | 'red' | 'green' | 'blue' | 'yellow' | 'dark';
const STATUS_BADGE: Record<SubscriptionStatus, { label: string; tone: BadgeTone }> = {
  free: { label: msg('Free'), tone: 'neutral' },
  active: { label: msg('Active'), tone: 'green' },
  past_due: { label: msg('Past due'), tone: 'yellow' },
  cancelled: { label: msg('Cancelled'), tone: 'yellow' },
  expired: { label: msg('Expired'), tone: 'red' },
};

/**
 * The account's plan and what can be done with it (spec §5). Every money action goes to Bachs:
 * a checkout for a new plan or pass, `manageBilling` for a USD subscription. Nothing here changes
 * a tier — the webhook does, once Bachs confirms the payment.
 *
 * There is no "Downgrade to Free": a cancelled USD subscription ends at the period's end through
 * Bachs, and a naira pass simply expires.
 */
const SubscriptionPanel: React.FC = () => {
  const { t } = useT();
  const { user, profile, refreshProfile } = useAuth();
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  // Tone of `msg` is tracked here rather than inferred from the text.
  const [msgErr, setMsgErr] = useState(false);
  const [billing, setBilling] = useState<BillingStatus | null>(null);
  const [currency, setCurrency] = useCurrency(profile?.billing_currency);

  useEffect(() => {
    let alive = true;
    void fetchBillingStatus().then((s) => { if (alive) setBilling(s); });
    const { outcome: q, kind } = checkoutReturn(window.location.search);
    if (q === 'success') {
      setMsg(kind === 'pack' ? t('Payment received — your tokens arrive within a minute.') : t('Payment received — your plan updates within a minute.'));
      void refreshProfile();
    }
    if (q === 'cancelled') { setMsgErr(true); setMsg(t('Checkout was cancelled. Nothing was charged.')); }
    return () => { alive = false; };
    /* Runs once on mount. Listing refreshProfile here would loop if it is not memoised:
       refresh → new profile → new function → effect → refresh. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cancelTap = useConfirmTap(() => act('cancel'));
  if (!profile) return null;

  const planName = t(PLAN_META[profile.tier]?.name || profile.tier);
  const planTokens = DEFAULT_PRICING_CONFIG.plans[profile.tier]?.monthlyTokens ?? PRO.monthlyTokens;
  const status: SubscriptionStatus = profile.subscription_status || (isPaidTier(profile.tier) ? 'active' : 'free');
  const badge = STATUS_BADGE[status] || STATUS_BADGE.free;
  const isPaid = isPaidTier(profile.tier);
  const isPass = profile.billing_mode === 'pass';
  const isSub = profile.billing_mode === 'subscription';
  const payable = canPay(billing, profile.role);
  const proPrice = currency === 'NGN' ? t('{price} for 30 days', { price: formatPrice(PRO.priceNgn ?? 0, 'NGN') }) : t('{price}/mo', { price: formatPrice(PRO.price, 'USD') });

  async function act(action: 'buy-pro' | 'renew-pass' | 'cancel' | 'portal') {
    if (!user) return;
    setBusy(action); setMsg(''); setMsgErr(false);
    try {
      if (action === 'buy-pro') {
        track('upgrade_clicked', { plan: 'pro', surface: 'subscription_panel', signed_in: true });
        await startCheckout(currency === 'USD' ? 'plan' : 'pass', 'pro', currency);
      } else if (action === 'renew-pass') {
        track('upgrade_clicked', { plan: String(profile!.tier), surface: 'subscription_panel', signed_in: true });
        await startCheckout('pass', String(profile!.tier), 'NGN');
      } else if (action === 'portal') {
        const r = await callManageBilling('portal');
        if (r.url) window.location.assign(r.url);
      } else {
        await callManageBilling('cancel');
        await refreshProfile();
        setMsg(t('Cancelled. You keep access until the end of the period.'));
      }
    } catch (e: any) {
      // The callables write their refusals for customers ("You have an active naira pass…"): shown as they are.
      setMsgErr(true); setMsg(e.message || t('That did not work.'));
    } finally { setBusy(''); }
  }

  const ends = profile.pass_expires_at || profile.plan_renews_at;

  return (
    <Card title={t('Subscription')}>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <span className="text-2xl font-black text-[#0B0B0B]">{planName}</span>
          <Badge tone={badge.tone}>{t(badge.label)}</Badge>
        </div>
        {isPaid && ends && (
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest tabular-nums">
            {isPass ? t('Ends {date}', { date: formatDate(ends, { year: 'numeric', month: 'numeric', day: 'numeric' }) }) : status === 'cancelled' ? t('Access until {date}', { date: formatDate(ends, { year: 'numeric', month: 'numeric', day: 'numeric' }) }) : t('Renews {date}', { date: formatDate(ends, { year: 'numeric', month: 'numeric', day: 'numeric' }) })}
          </p>
        )}
      </div>

      <p className="text-sm text-gray-500 font-medium leading-relaxed mb-8">
        {!isPaid && t('Your Free allowance is a one-time balance and does not refill. {plan} gives you {tokens} tokens every month and the ability to top up.', { plan: t(PLAN_META.pro.name), tokens: PRO.monthlyTokens })}
        {isPass && t('Your {plan} pass includes {tokens} tokens. It does not renew by itself — renewing early adds 30 days to the end.', { plan: planName, tokens: planTokens })}
        {isSub && status !== 'cancelled' && t('{plan} renews monthly and includes {tokens} tokens each period. Purchased tokens never expire.', { plan: planName, tokens: planTokens })}
        {isSub && status === 'cancelled' && t('Your {plan} plan is cancelled and will not renew. You keep access until the end of the period.', { plan: planName })}
        {isPaid && !isPass && !isSub && t('{plan} was set up by our team. Contact support to change it.', { plan: planName })}
      </p>

      {!payable && (isPaid ? isPass : true) && (
        <p className="text-sm text-gray-500 mb-6">{t('Card payments are not live yet. Email support and we will set your plan up by hand.')}</p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        {payable && !isPaid && (
          <>
            <CurrencyToggle value={currency} onChange={setCurrency} tone="light" />
            <PrimaryButton size="md" onClick={() => act('buy-pro')} disabled={!!busy}>
              {busy === 'buy-pro' ? t('Opening checkout…') : t('Get {plan}, {price}', { plan: t(PLAN_META.pro.name), price: proPrice })}
            </PrimaryButton>
          </>
        )}
        {payable && isPass && (
          <PrimaryButton size="md" onClick={() => act('renew-pass')} disabled={!!busy}>
            {busy === 'renew-pass' ? t('Opening checkout…') : renewPassLabel(String(profile.tier))}
          </PrimaryButton>
        )}
        {isSub && (
          <>
            <SecondaryButton onClick={() => act('portal')} disabled={!!busy}>{busy === 'portal' ? t('Opening…') : t('Update card')}</SecondaryButton>
            {status !== 'cancelled' && (
              <SecondaryButton onClick={cancelTap.tap} disabled={!!busy} className={cancelTap.armed ? '!border-[#FF0000] !text-[#FF0000]' : ''}>
                {busy === 'cancel' ? t('Cancelling…') : cancelTap.armed ? t('Tap again to cancel') : t('Cancel plan')}
              </SecondaryButton>
            )}
          </>
        )}
      </div>

      {msg && (msgErr ? <ErrorMessage message={msg} className="mt-6" /> : <SuccessMessage message={msg} className="mt-6" />)}
    </Card>
  );
};

export default SubscriptionPanel;
