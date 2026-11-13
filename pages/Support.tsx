// Support — lightweight help surface. A full ticketing system (PRD §48) is a documented
// follow-up; for now this routes users to docs, FAQ, and email so the Account nav is complete.

import React from 'react';
import { Link } from 'react-router-dom';
import { PageHeader, Card } from '../components/UI';
import { useT } from '../i18n/react';

const SUPPORT_EMAIL = 'support@marketbrainos.app';

const Support: React.FC = () => {
  const { t } = useT();
  const channels = [
    {
      title: t('Documentation'),
      body: t('Guides and reference for every tool, the token system, and the organizational layers.'),
      cta: t('Open docs'),
      to: '/documentation',
    },
    {
      title: t('FAQ'),
      body: t('Quick answers to the most common questions about plans, tokens, and analyses.'),
      cta: t('Read FAQ'),
      to: '/faq',
    },
  ];

  return (
    <div>
      <PageHeader
        title={t('Support')}
        subtitle={t('Find answers fast, or reach the team directly. We are here to help you get the most out of MarketBrain OS.')}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {channels.map((c) => (
          <Card key={c.title} accent>
            <h3 className="text-lg font-bold text-[#0B0B0B] tracking-tight mb-3">{c.title}</h3>
            <p className="text-sm text-gray-500 font-medium leading-relaxed mb-8">{c.body}</p>
            <Link
              to={c.to}
              className="text-[10px] font-bold text-[#E00000] uppercase tracking-widest hover:opacity-60 transition-opacity border-b border-[#FF0000]/20 pb-1"
            >
              {c.cta} →
            </Link>
          </Card>
        ))}
      </div>

      <Card>
        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3">{t('Contact')}</p>
        <h3 className="text-lg font-bold text-[#0B0B0B] tracking-tight mb-3">{t('Email our team')}</h3>
        <p className="text-sm text-gray-500 font-medium leading-relaxed mb-8">
          {t("Can't find what you need? Send us a message and we will get back to you. Include your account email and a description of what you are trying to do.")}
        </p>
        <a
          href={`mailto:${SUPPORT_EMAIL}`}
          className="text-[10px] font-bold text-[#E00000] uppercase tracking-widest hover:opacity-60 transition-opacity border-b border-[#FF0000]/20 pb-1 break-all"
        >
          {SUPPORT_EMAIL} →
        </a>
      </Card>
    </div>
  );
};

export default Support;
