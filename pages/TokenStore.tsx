import React from 'react';
import { PageHeader, Card, Stat, Skeleton } from '../components/UI';
import { TokenStore } from '../components/TokenStore';
import { useAuth } from '../context/AuthContext';
import { useT } from '../i18n/react';
import { formatNumber } from '../i18n/core';

const TokenStorePage: React.FC = () => {
  const { t } = useT();
  const { profile } = useAuth();
  const monthly = profile?.monthly_tokens ?? profile?.tokens ?? 0;
  const purchased = profile?.purchased_tokens ?? 0;
  const isFree = !profile || profile.tier === 'free';

  return (
    <div>
      <PageHeader
        title={t('Token Store')}
        subtitle={isFree
          ? t('Token packs are available on Pro and higher. Purchased tokens never expire and are spent only after your plan allowance runs out.')
          : t('Buy token packs to top up your balance. Purchased tokens never expire and are spent only after your monthly allowance runs out.')}
      />
      {/* The balance tiles wait on the auth profile; the pack list below is built from static pricing
          config and renders immediately. */}
      <Card className="mb-8">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {profile ? (
            <>
              <Stat label={t('Current balance')} value={formatNumber(monthly + purchased)} />
              <Stat label={isFree ? t('Free allowance') : t('Monthly allowance')} value={formatNumber(monthly)} />
              <Stat label={t('Purchased (never expire)')} value={formatNumber(purchased)} />
            </>
          ) : (
            <>
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </>
          )}
        </div>
      </Card>
      <TokenStore onDark />
    </div>
  );
};

export default TokenStorePage;
