import React from 'react';
import { Link } from 'react-router-dom';
import { STATUS, STATE_LABEL } from '../config/status';
import { useT } from '../i18n/react';
import LanguageSwitcher from './LanguageSwitcher';

const PublicFooter: React.FC = () => {
  const { t } = useT();
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-gray-900/50 py-16 px-6 md:px-12 bg-[#0B0B0B]">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start gap-12">
        <div className="max-w-xs">
          <div className="w-8 h-8 bg-[#FF0000] rounded-lg flex items-center justify-center font-bold text-white text-xs mb-6">M</div>
          <p className="text-gray-400 text-sm leading-relaxed">
            {t('MarketBrain OS is the operating system for business decision-making — turning ideas, campaigns, and funnels into actionable strategic intelligence.')}
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-12 sm:gap-16">
          <div>
            <h4 className="text-white font-bold mb-6 text-sm">{t('Product')}</h4>
            <ul className="text-sm text-gray-400">
              <li><Link to="/features" className="block py-4 hover:text-white transition-colors">{t('Features')}</Link></li>
              <li><Link to="/pricing" className="block py-4 hover:text-white transition-colors">{t('Pricing')}</Link></li>
              <li><Link to="/auth" className="block py-4 hover:text-white transition-colors">{t('Sign In')}</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-bold mb-6 text-sm">{t('Resources')}</h4>
            <ul className="text-sm text-gray-400">
              <li><Link to="/documentation" className="block py-4 hover:text-white transition-colors">{t('Documentation')}</Link></li>
              <li><Link to="/faq" className="block py-4 hover:text-white transition-colors">{t('FAQ')}</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-bold mb-6 text-sm">{t('Company')}</h4>
            <ul className="text-sm text-gray-400">
              <li><Link to="/about" className="block py-4 hover:text-white transition-colors">{t('About')}</Link></li>
              <li><Link to="/privacy" className="block py-4 hover:text-white transition-colors">{t('Privacy Policy')}</Link></li>
              <li><Link to="/terms" className="block py-4 hover:text-white transition-colors">{t('Terms of Service')}</Link></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="max-w-7xl mx-auto mt-16 pt-8 border-t border-gray-900/50 text-xs text-gray-400 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p>© {year} MarketBrain OS Intelligence.</p>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
          <LanguageSwitcher />
          {/* Read from config/status.ts, not hard-coded: this used to say Operational whatever was true. */}
          <Link to="/status" className="hover:text-white transition-colors">{t('System status: {state}', { state: t(STATE_LABEL[STATUS.state]) })}</Link>
        </div>
      </div>
    </footer>
  );
};

export default PublicFooter;
