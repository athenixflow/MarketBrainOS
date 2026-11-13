// Token Store — token packs. Purchased tokens credit `purchased_tokens`
// (never expire) and are spent only after the plan allowance is exhausted. Reused by the Token
// Store page, the Settings billing tab and the Billing Center.

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, Badge, PrimaryButton, SuccessMessage, ErrorMessage } from './UI';
import { useAuth } from '../context/AuthContext';
import { DEFAULT_PRICING_CONFIG } from '../config/pricingConfig';
import { fetchBillingStatus, BillingStatus, Currency, formatPrice, canPay, startCheckout, defaultCurrency } from '../services/billing';
import { useCurrency } from './useCurrency';
import CurrencyToggle from './CurrencyToggle';
import { usdChargeNote } from '../services/planActions';
import { track } from '../services/analytics';
import { useT } from '../i18n/react';
import { formatNumber } from '../i18n/core';

// The pack with the most tokens per dollar gets the "Best value" badge. Derived from config so it
// can never disagree with the prices shown.
const PACKS = DEFAULT_PRICING_CONFIG.tokenPacks;
const BEST_VALUE_ID = PACKS.reduce((best, p) => (p.tokens / p.price > best.tokens / best.price ? p : best), PACKS[0]).id;

export const TokenStore: React.FC<{ onPurchased?: () => void; compact?: boolean; onDark?: boolean }> = ({ onPurchased, compact, onDark }) => {
  // The footer lines sit outside the pack cards: on the dark page at /store, inside a white Card elsewhere.
  const { t } = useT();
  const footText = onDark ? 'text-gray-400' : 'text-gray-500';
  const { user, profile } = useAuth();
  const packs = PACKS;
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  // Tone of `msg` is tracked here rather than inferred from the text.
  const [msgErr, setMsgErr] = useState(false);
  const isFree = !profile || profile.tier === 'free';
  /* The server no longer credits a pack on the client's say-so (confirmTopUp refuses), so the
     store offers nothing the server would refuse — the same switch as the plan panel. Packs are
     credited by the webhook once Bachs confirms the payment, never from here. */
  const [billing, setBilling] = useState<BillingStatus | null>(null);
  const [currency, setCurrency] = useCurrency(profile?.billing_currency);
  const usdNote = usdChargeNote(defaultCurrency(), currency);
  useEffect(() => {
    let alive = true;
    void fetchBillingStatus().then((s) => { if (alive) setBilling(s); });
    return () => { alive = false; };
  }, []);
  const closed = !canPay(billing, profile?.role);

  const buy = async (packId: string, tokens: number) => {
    /* The other half of `token_wall_viewed` — of everyone who hit the wall, who acted. */
    track('token_wall_action', { action: 'store', pack_id: packId, tokens });
    if (!user) return;
    if (isFree) { setMsgErr(true); setMsg(t('Upgrade to a paid plan to buy token packs.')); return; }
    if (closed) { setMsgErr(false); setMsg(t('Token packs open when payments go live.')); return; }
    setBusy(packId); setMsgErr(false); setMsg(t('Opening checkout…'));
    try { await startCheckout('pack', packId, currency); }
    catch (e: any) { setMsgErr(true); setMsg(e.message || t('Checkout could not be started.')); setBusy(null); }
  };

  return (
    <div>
      <CurrencyToggle value={currency} onChange={setCurrency} tone={onDark ? 'dark' : 'light'} className="mb-4" />
      <div className={`grid gap-4 ${compact ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5'}`}>
        {packs.map((p) => (
          <Card key={p.id} className="flex flex-col">
            <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">{t(p.label)}</p>
              {p.id === BEST_VALUE_ID && <Badge tone="red">{t('Best value')}</Badge>}
            </div>
            <p className="text-2xl sm:text-3xl font-black tracking-tight tabular-nums leading-none text-[#0B0B0B]">{formatNumber(p.tokens)}</p>
            <p className="mt-2 text-[11px] font-bold text-gray-500 uppercase tracking-widest">{t('tokens')}</p>
            <p className="mt-4 text-lg font-black tabular-nums text-[#0B0B0B]">{currency === 'NGN' && p.priceNgn ? formatPrice(p.priceNgn, 'NGN') : formatPrice(p.price, 'USD')}</p>
            {usdNote && !(currency === 'NGN' && p.priceNgn) && <p className="mt-1 text-[10px] font-bold uppercase tracking-widest text-gray-600">{usdNote}</p>}
            <div className="mt-3 mb-6"><Badge tone="green">{t('Never expires')}</Badge></div>
            {/* Free tier: the button is greyed (PrimaryButton's disabled recipe) with a lock glyph, and the
                reason sits right under it so the card explains itself without scrolling to the note below. */}
            <div className="mt-auto">
              <PrimaryButton
                size="sm"
                onClick={() => buy(p.id, p.tokens)}
                disabled={busy !== null || isFree || closed}
                className="w-full"
              >
                {busy === p.id ? t('Processing…') : isFree ? (
                  <span className="inline-flex items-center justify-center gap-2">
                    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                    </svg>
                    {t('Buy')}
                  </span>
                ) : closed ? t('Opens soon') : t('Buy')}
              </PrimaryButton>
              {isFree && (
                <p className="mt-3 text-[10px] font-bold uppercase tracking-widest leading-relaxed">
                  <Link to="/pricing" className="text-[#E00000] hover:text-[#D40000] underline-offset-4 hover:underline transition-colors">
                    {t('Upgrade to Pro to buy tokens →')}
                  </Link>
                </p>
              )}
            </div>
          </Card>
        ))}
      </div>
      {!isFree && closed && (
        <p className={`mt-6 text-sm ${footText} font-medium`}>{t('Token packs open when payments go live.')}</p>
      )}
      {isFree && (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Badge tone="neutral">{t('Paid plans only')}</Badge>
          <p className={`text-sm ${footText} font-medium`}>
            {t('Token packs are available on Pro and higher. Your Free allowance is a one-time balance and does not refill; upgrade to Pro for a monthly allowance and the ability to top up.')}
          </p>
        </div>
      )}
      {msg && (
        busy !== null
          ? <p className={`mt-6 text-[10px] font-bold ${footText} uppercase tracking-widest`}>{msg}</p>
          : msgErr
            ? <ErrorMessage message={msg} className="mt-6" />
            : <SuccessMessage message={msg} className="mt-6" />
      )}
    </div>
  );
};

export default TokenStore;
