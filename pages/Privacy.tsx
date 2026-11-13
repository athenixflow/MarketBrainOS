import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import LegalPage, { LegalSection, LegalList } from '../components/LegalPage';
import { MARKETING_SEO } from '../config/seo';
import { useT, T } from '../i18n/react';
import { CONSENT_STORAGE_KEY, CONSENT_ANALYTICS_YES, readStoredConsent, disableAnalytics } from '../services/firebase';

const UPDATED = '10 November 2026';
const CONTACT = 'support@marketbrainos.app';

// "Manage analytics choice": clears the stored decision (turning collection off first, so an
// accepted visitor is not tracked between clearing and re-deciding) and reloads so the banner
// returns. Reads as a link inside the policy prose. Rendered only once mounted, so the prerendered
// HTML shows the neutral copy and the live page shows the current state.
const ManageConsentButton: React.FC = () => {
  const { t } = useT();
  const [state, setState] = useState<'unknown' | 'yes' | 'no' | 'none'>('unknown');
  useEffect(() => {
    const v = readStoredConsent();
    setState(v === CONSENT_ANALYTICS_YES ? 'yes' : v === null ? 'none' : 'no');
  }, []);

  const reset = () => {
    disableAnalytics();
    try { localStorage.removeItem(CONSENT_STORAGE_KEY); } catch { /* storage blocked: the banner is already showing */ }
    window.location.reload();
  };

  const current =
    state === 'yes' ? t('Analytics is currently on for this device.') :
    state === 'no' ? t('Analytics is currently off for this device.') :
    state === 'none' ? t('You have not made a choice on this device yet.') : '';

  return (
    <>
      {current && <span className="block mb-2 text-gray-300">{current}</span>}
      <button
        type="button"
        onClick={reset}
        className="text-[#FF0000] hover:opacity-70 transition-opacity font-bold underline-offset-4 hover:underline"
      >
        {t('Manage analytics choice')}
      </button>
    </>
  );
};

const Privacy: React.FC = () => {
  const { t } = useT();
  return (
  <LegalPage
    seo={MARKETING_SEO.privacy}
    eyebrow={t('Legal')}
    title={t('Privacy Policy')}
    lastUpdated={UPDATED}
    intro={t('This Privacy Policy explains how MarketBrain OS (“MarketBrain OS”, “we”, “us”, or “our”) collects, uses, shares, and protects your information when you use our website and platform (the “Service”). By using the Service, you agree to the practices described here.')}
  >
    <LegalSection id="s1" heading={t('1. Who we are')}>
      <p>{t('MarketBrain OS is an AI marketing-intelligence platform that helps you validate strategy, audit landing pages, compare marketing variants, and generate marketing insights. This policy applies to the Service available at www.marketbrainos.app and the associated application.')}</p>
    </LegalSection>

    <LegalSection id="s2" heading={t('2. Information we collect')}>
      <p>{t('We collect the following categories of information:')}</p>
      <LegalList
        items={[
          <T k="{label} — your name, email address, and profile details, provided when you sign up with email/password or Google Sign-In." label={<strong className="text-gray-200">{t('Account information')}</strong>} />,
          <T k="{label} — the ideas, campaigns, copy, URLs, offers, and other inputs you submit to our tools, together with the results we generate and save to your history." label={<strong className="text-gray-200">{t('Analysis content')}</strong>} />,
          <T k="{label} — team, agency, and enterprise memberships, roles, and permissions where you collaborate with others." label={<strong className="text-gray-200">{t('Workspace & membership data')}</strong>} />,
          <T k="{label} — your plan, subscription status, token balances, and transaction records. Payment card details are processed by our payment provider; we do not store full card numbers." label={<strong className="text-gray-200">{t('Billing information')}</strong>} />,
          <T k="{label} — device, browser, and log information (such as IP address and timestamps) generated automatically when you use the Service, including for security and abuse prevention." label={<strong className="text-gray-200">{t('Technical data')}</strong>} />,
        ]}
      />
    </LegalSection>

    <LegalSection id="s3" heading={t('3. How we use your information')}>
      <p>{t('We use your information to:')}</p>
      <LegalList
        items={[
          t('Provide, operate, and maintain the Service and your account.'),
          t('Generate the analyses and results you request, and save them to your history.'),
          t('Process payments, manage subscriptions, and track token usage.'),
          t('Send transactional emails (account verification, password resets, receipts, invitations, and important account notices).'),
          t('Secure the Service, detect and prevent fraud or abuse, and enforce our terms.'),
          t('Improve and develop features, and provide customer support.'),
        ]}
      />
      <p>{t('We rely on your consent, the performance of our contract with you, and our legitimate interests in operating a secure and effective Service as the legal bases for these uses, where applicable.')}</p>
    </LegalSection>

    <LegalSection id="s4" heading={t('4. AI processing')}>
      <p>{t('To generate analyses, the content you submit to our tools is sent to a third-party AI model provider for processing. Our current provider is DeepSeek, whose API processes and stores data on servers in the People’s Republic of China; Google’s Gemini API is our alternate provider and may be used instead. This is essential to delivering the core functionality of the Service. Your inputs are transmitted securely and used to return results to you; we do not use your private analysis content to train our own models. The provider processes this data under its own terms as our service provider.')}</p>
    </LegalSection>

    <LegalSection id="s5" heading={t('5. How we share information')}>
      <p>{t('We do not sell your personal information. We share information only with:')}</p>
      <LegalList
        items={[
          <T k="{label} that power the Service — including Google Firebase (authentication and database), DeepSeek and Google Gemini (AI processing; see {s4}), Google Analytics (usage analytics, only after you accept in the banner — see {s11}), Resend (transactional email), our payment processor (billing), and Vercel (hosting)." label={<strong className="text-gray-200">{t('Service providers')}</strong>} s4={<Link to="/privacy#s4" className="text-[#FF0000] hover:opacity-70 transition-opacity">{t('section 4')}</Link>} s11={<Link to="/privacy#s11" className="text-[#FF0000] hover:opacity-70 transition-opacity">{t('section 11')}</Link>} />,
          <T k="{label} — when you collaborate in a team, agency, or enterprise, relevant activity and content may be visible to authorized members and administrators of that group." label={<strong className="text-gray-200">{t('Members of your workspace')}</strong>} />,
          <T k="{label} — where required by law, or to protect the rights, property, or safety of MarketBrain OS, our users, or others." label={<strong className="text-gray-200">{t('Legal and safety')}</strong>} />,
          <T k="{label} — in connection with a merger, acquisition, or sale of assets, subject to this policy." label={<strong className="text-gray-200">{t('Business transfers')}</strong>} />,
        ]}
      />
    </LegalSection>

    <LegalSection id="s6" heading={t('6. Data retention')}>
      <p>{t('We retain your information for as long as your account is active or as needed to provide the Service. Your saved analyses remain available until you delete them or close your account. We may retain certain records (such as transaction and security logs) for longer where required for legal, accounting, or fraud-prevention purposes. When you delete your account, those retained records are anonymised: your name and email address are removed from them and only an internal reference remains.')}</p>
      <p>{t('One exception: our administrative audit trail is tamper-evident (each entry is chained to the previous one), so it cannot be edited after the fact. If an administrator acted on your account (for example, created it for you or adjusted your balance), that entry keeps the details it was written with. It is visible only to administrators and is kept for the security and fraud-prevention purposes above.')}</p>
    </LegalSection>

    <LegalSection id="s7" heading={t('7. Security')}>
      <p>{t('We use industry-standard measures to protect your data, including encryption in transit, authenticated access, and role-based permissions. No method of transmission or storage is completely secure, so we cannot guarantee absolute security, but we work continuously to protect your information.')}</p>
    </LegalSection>

    <LegalSection id="s8" heading={t('8. Your rights')}>
      <p>{t('Depending on your location, you may have the right to:')}</p>
      <LegalList
        items={[
          t('Access the personal information we hold about you.'),
          t('Correct inaccurate or incomplete information (much of which you can update in your account settings).'),
          <T k="Delete your account and associated data (Settings → Account → Delete account; see {s6} for the records we must keep)." s6={<Link to="/privacy#s6" className="text-[#FF0000] hover:opacity-70 transition-opacity">{t('section 6')}</Link>} />,
          t('Export your saved analyses and data.'),
          t('Object to or restrict certain processing, and withdraw consent where processing is based on consent.'),
        ]}
      />
      <p>
        <T k="You can exercise many of these directly in the app, or contact us at {email} and we will respond in line with applicable law." email={<a href={`mailto:${CONTACT}`} className="text-[#FF0000] hover:opacity-70 transition-opacity">{CONTACT}</a>} />
      </p>
    </LegalSection>

    <LegalSection id="s9" heading={t('9. International transfers')}>
      <p>{t('Our providers may process and store data in countries other than your own, including the People’s Republic of China for content sent to our AI provider (section 4). Where we transfer personal information internationally, we take steps to ensure it remains protected consistent with this policy and applicable law.')}</p>
    </LegalSection>

    <LegalSection id="s10" heading={t('10. Children')}>
      <p>{t('The Service is not intended for individuals under the age of 16, and we do not knowingly collect personal information from children. If you believe a child has provided us with personal information, please contact us and we will delete it.')}</p>
    </LegalSection>

    <LegalSection id="s11" heading={t('11. Cookies and similar technologies')}>
      <p>{t('We use two kinds of cookies and local storage, and we treat them differently:')}</p>
      <LegalList
        items={[
          <T k="{label} — keep you signed in, remember your preferences (including your analytics choice), and secure the Service. These are necessary for the Service to function, so they are always on and disabling them in your browser may affect your experience." label={<strong className="text-gray-200">{t('Essential')}</strong>} />,
          <T k="{label} — Google Analytics cookies that tell us which tools get used and where they break. They are {off} and are only set after you choose “Accept analytics” in the banner shown on your first visit. If you decline, nothing is sent to Google Analytics." label={<strong className="text-gray-200">{t('Analytics (optional)')}</strong>} off={<strong className="text-gray-200">{t('off by default')}</strong>} />,
        ]}
      />
      <p>{t('You can change your mind at any time. Your choice is stored on this device only; clearing it brings the banner back so you can choose again, and declining stops collection immediately.')}</p>
      <p>
        <ManageConsentButton />
      </p>
    </LegalSection>

    <LegalSection id="s12" heading={t('12. Changes to this policy')}>
      <p>{t('We may update this Privacy Policy from time to time. When we make material changes, we will update the “Last updated” date above and, where appropriate, notify you. Your continued use of the Service after an update means you accept the revised policy.')}</p>
    </LegalSection>

    <LegalSection id="s13" heading={t('13. Contact us')}>
      <p>
        <T k="If you have questions about this Privacy Policy or how we handle your data, contact us at {email}. See also our {terms}." email={<a href={`mailto:${CONTACT}`} className="text-[#FF0000] hover:opacity-70 transition-opacity">{CONTACT}</a>} terms={<Link to="/terms" className="text-[#FF0000] hover:opacity-70 transition-opacity">{t('Terms of Service')}</Link>} />
      </p>
    </LegalSection>
  </LegalPage>
  );
};

export default Privacy;
