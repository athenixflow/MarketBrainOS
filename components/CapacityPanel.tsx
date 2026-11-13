// Org capacity + paid expansions (Phase 5). Shows used/cap per resource and lets the owner buy extra
// seats/workspaces/agencies. Effective cap = plan base + purchased extras. Reused by the
// Agency Hub, Team Workspace and Enterprise Suite.

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, PrimaryButton, Badge, SuccessMessage, ErrorMessage } from './UI';
import { useT, T } from '../i18n/react';
import { formatNumber } from '../i18n/core';

export interface CapacityRow {
  label: string;
  used: number;
  cap: number;
  buyLabel?: string;
  onBuy?: () => Promise<void>;
}

const CapacityPanel: React.FC<{ title?: string; rows: CapacityRow[] }> = ({ title, rows }) => {
  const { t } = useT();
  const [busy, setBusy] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  // Tone of `msg` is tracked here rather than inferred from the text.
  const [msgErr, setMsgErr] = useState(false);
  /* Expansions have no checkout yet (purchaseExpansion always refuses), so there is no Buy button, live or not. */
  const canBuy = false;

  const buy = async (i: number, fn: () => Promise<void>) => {
    setBusy(i); setMsg(''); setMsgErr(false);
    try { await fn(); setMsg(t('Capacity added.')); setTimeout(() => setMsg(''), 3000); }
    catch (e: any) { setMsgErr(true); setMsg(e.message || t('Purchase failed.')); }
    finally { setBusy(null); }
  };

  return (
    <Card title={title ?? t('Plan capacity')}>
      <div className="space-y-3">
        {rows.map((r, i) => {
          const full = r.used >= r.cap;
          return (
            <div key={i} className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6 rounded-2xl bg-gray-50 border border-gray-100">
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#0B0B0B]">{r.label}</p>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <p className={`text-[10px] font-bold uppercase tracking-widest tabular-nums ${full ? 'text-[#E00000]' : 'text-gray-500'}`}>
                    {t('{used} of {cap} used', { used: formatNumber(r.used), cap: formatNumber(r.cap) })}
                  </p>
                  {full && <Badge tone="red">{t('Full')}</Badge>}
                </div>
              </div>
              {canBuy && r.onBuy && r.buyLabel && (
                <PrimaryButton size="sm" onClick={() => buy(i, r.onBuy!)} disabled={busy !== null}>
                  {busy === i ? t('Processing…') : r.buyLabel}
                </PrimaryButton>
              )}
            </div>
          );
        })}
      </div>
      {!canBuy && rows.some((r) => r.onBuy) && (
        <p className="mt-6 text-sm text-gray-500 font-medium">
          <T k="Need more capacity? {link}" link={<Link to="/support" className="font-bold text-[#0B0B0B] hover:text-[#FF0000] transition-colors">{t('Contact us.')}</Link>} />
        </p>
      )}
      {msg && (msgErr ? <ErrorMessage message={msg} className="mt-6" /> : <SuccessMessage message={msg} className="mt-6" />)}
    </Card>
  );
};

export default CapacityPanel;
