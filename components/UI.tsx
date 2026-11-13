
import React, { useState, useEffect, useId } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import { useOverlayLock } from './useOverlayLock';
import { isPaidTier } from '../config/access';
import { SecurityEngine } from '../services/securityEngine';
import { useAuth } from '../context/AuthContext';
import { UserTier, ActionLogEntry, PaymentRecord } from '../types';
import { getUserActionLogs, getUserPaymentHistory } from '../services/persistenceService';
import { downloadAsCSV, paymentsToCSV } from '../services/exportService';
import { paymentView, topUpLogPrice } from '../services/payments';
import { toDate } from '../services/time';
import { DEFAULT_PRICING_CONFIG } from '../config/pricingConfig';
import { useT } from '../i18n/react';
import { formatDate } from '../i18n/core';

// Plan figures are derived from the pricing config so on-screen copy can never contradict what the
// account actually receives.
const PRO_TOKENS = DEFAULT_PRICING_CONFIG.plans.pro.monthlyTokens;
const PRO_PRICE = DEFAULT_PRICING_CONFIG.plans.pro.price;
const STARTER_PACK = DEFAULT_PRICING_CONFIG.tokenPacks[0];

// ---------------------------------------------------------------------------------------------------
// SURFACE MODEL. The signed-in app is a dark shell (#0B0B0B) holding white "paper" Cards. Every primitive
// below is either paper-only, shell-only, or takes a `tone` so it can sit on either. Nothing may render
// #0B0B0B text straight onto the #0B0B0B page. Geometry follows tailwind.config.js: surfaces and controls
// are rounded-2xl, chips are rounded-full, eyebrows are tracking-widest, numbers are tabular-nums.
// ---------------------------------------------------------------------------------------------------

type Tone = 'light' | 'dark';
type ButtonSize = 'sm' | 'md' | 'lg';

const PRIMARY_SIZE: Record<ButtonSize, string> = {
  sm: 'px-6 py-3 text-xs',
  md: 'px-10 py-4 text-sm',
  lg: 'px-14 py-5 text-base',
};
const SECONDARY_SIZE: Record<ButtonSize, string> = {
  sm: 'px-5 py-2.5 text-[11px]',
  md: 'px-8 py-3.5 text-xs',
  lg: 'px-12 py-5 text-sm',
};

// 1. PRIMARY ACTION BUTTON
// Disabled is a real greyed recipe (gray-100 fill, gray-500 text, inset gray-200 ring so the box does not
// grow by 1px), not `opacity-30`: a faded red still read as "red, dimmer" and, because a disabled button
// still matches :hover, it turned darker red under the pointer. Hover/active are gated on `enabled:`.
// `danger` swaps the accent for the destructive red (#B91C1C) used by ErrorMessage, for irreversible actions.
export const PrimaryButton: React.FC<{
  onClick?: () => void;
  children: React.ReactNode;
  disabled?: boolean;
  className?: string;
  type?: 'button' | 'submit' | 'reset';
  /** sm for in-card actions, md (default) for page actions, lg for a single hero CTA. */
  size?: ButtonSize;
  /** Destructive tone for irreversible actions (delete account, archive). */
  danger?: boolean;
  /** Navigates instead of acting: renders a link styled as this button. A <button> inside a <Link>
      is two interactive elements in one (invalid HTML, announced twice by screen readers). */
  to?: string;
  ariaLabel?: string;
}> = ({ onClick, children, disabled, className = '', type = 'button', size = 'md', danger, to, ariaLabel }) => {
  const classes = `${
    danger
      ? 'bg-[#B91C1C] enabled:hover:bg-[#991B1B] enabled:hover:shadow-[#B91C1C]/10'
      : 'bg-[#E00000] enabled:hover:bg-[#D40000] enabled:hover:shadow-[#FF0000]/10'
  } text-white ${PRIMARY_SIZE[size]} font-bold rounded-2xl shadow-sm tracking-widest uppercase transition-all duration-300 enabled:hover:shadow-xl enabled:active:scale-[0.99] disabled:bg-gray-100 disabled:text-gray-600 disabled:shadow-none disabled:ring-1 disabled:ring-inset disabled:ring-gray-200 disabled:cursor-not-allowed ${className}`;
  if (to) return <RouterLink to={to} onClick={onClick} aria-label={ariaLabel} className={asLink(classes)}>{children}</RouterLink>;
  return <button type={type} onClick={onClick} disabled={disabled} aria-label={ariaLabel} className={classes}>{children}</button>;
};

/* A link has no enabled/disabled state: its hover styles apply directly, and it lays out like a button. */
const asLink = (classes: string) =>
  `inline-flex items-center justify-center text-center ${classes.replace(/\benabled:/g, '').replace(/\bdisabled:\S+/g, '')}`;

// 2. SECONDARY BUTTON. `tone="dark"` is the variant for the page background (white text, grey border);
// the default light tone is for use inside white Cards; `tone="danger"` is the paper variant for a
// destructive action that must not read as a primary CTA (red text, red hairline).
export const SecondaryButton: React.FC<{
  onClick?: () => void;
  children: React.ReactNode;
  disabled?: boolean;
  className?: string;
  type?: 'button' | 'submit' | 'reset';
  size?: ButtonSize;
  tone?: Tone | 'danger';
  /** Navigates instead of acting (see PrimaryButton). */
  to?: string;
  ariaLabel?: string;
}> = ({ onClick, children, disabled, className = '', type = 'button', size = 'md', tone = 'light', to, ariaLabel }) => {
  const classes = `bg-transparent border ${SECONDARY_SIZE[size]} font-bold rounded-2xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed tracking-widest uppercase active:scale-[0.99] ${
    tone === 'dark'
      ? 'text-white border-gray-700 hover:border-white hover:bg-white/5'
      : tone === 'danger'
        ? 'text-[#B91C1C] border-red-200 hover:bg-red-50 hover:border-red-300'
        : 'text-[#0B0B0B] border-gray-200 hover:bg-gray-50 hover:border-gray-300'
  } ${className}`;
  if (to) return <RouterLink to={to} onClick={onClick} aria-label={ariaLabel} className={asLink(classes)}>{children}</RouterLink>;
  return <button type={type} onClick={onClick} disabled={disabled} aria-label={ariaLabel} className={classes}>{children}</button>;
};

// 3. CARD COMPONENT
// Padding is responsive: a flat p-12 left only 246px of interior on a 390px screen, which clipped
// numbers and table cells. `dark` is a real variant because overriding the base bg via className left
// `text-[#0B0B0B]` in place (near-black text on a near-black card) and depended on utility order.
export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  title?: string;
  accent?: boolean;
  dark?: boolean;
  onClick?: () => void;
}> = ({ children, className = '', title, accent, dark, onClick }) => (
  <div
    onClick={onClick}
    className={`${dark ? 'bg-[#121212] text-white border-gray-900' : 'paper bg-[#FFFFFF] text-[#0B0B0B] border-gray-100'} p-6 sm:p-8 rounded-2xl shadow-[0_15px_50px_rgba(0,0,0,0.02)] border relative overflow-hidden transition-all duration-500 ${className}`}
  >
    {accent && <div className="absolute top-8 left-0 w-1 h-8 bg-[#FF0000] rounded-r-full" />}
    {title && (
      <div className="flex items-center gap-4 mb-6">
        <div className="w-1.5 h-1.5 rounded-full bg-[#FF0000] flex-shrink-0" />
        <h2 className={`text-sm font-bold uppercase tracking-widest ${dark ? 'text-white/90' : 'text-[#0B0B0B]/80'}`}>{title}</h2>
      </div>
    )}
    {children}
  </div>
);

// 4. SCORE / INTELLIGENCE INDICATOR
export const IntelligenceIndicator: React.FC<{ score: number }> = ({ score }) => (
  <div className="inline-flex items-center gap-4 px-6 py-3 rounded-full border border-gray-100 bg-white shadow-sm font-bold text-xs text-[#0B0B0B] tracking-widest uppercase tabular-nums">
    <div className="flex h-2 w-2 relative">
      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF0000] opacity-30"></span>
      <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FF0000]"></span>
    </div>
    Intelligence Grade: {score}
  </div>
);

// 5. TABS. `tone="dark"` (default) sits on the page; `tone="light"` sits inside a white Card.
// The rail scrolls horizontally on narrow screens instead of wrapping, so 5+ tabs stay on one line;
// when it is cut off, the cut edge fades so it reads as "more this way". Keyboard: only the selected
// tab is in the Tab order, and the arrow keys (plus Home/End) move between tabs and select them.
export const Tabs: React.FC<{
  tabs: string[];
  activeTab: string;
  onTabChange: (tab: string) => void;
  tone?: Tone;
  className?: string;
  label?: string;
}> = ({ tabs, activeTab, onTabChange, tone = 'dark', className = '', label }) => {
  const { t } = useT();
  const rail = React.useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const measure = () => setEdges({ left: el.scrollLeft > 2, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });
    measure();
    el.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => { el.removeEventListener('scroll', measure); window.removeEventListener('resize', measure); };
  }, [tabs.length]);
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const next = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const j = (next + tabs.length) % tabs.length;
    onTabChange(tabs[j]);
    (rail.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[j])?.focus();
  };
  const fade = edges.left && edges.right ? 'linear-gradient(to right, transparent, #000 24px, #000 calc(100% - 24px), transparent)'
    : edges.right ? 'linear-gradient(to right, #000 calc(100% - 24px), transparent)'
    : edges.left ? 'linear-gradient(to right, transparent, #000 24px)' : undefined;
  return (
    <div
      ref={rail}
      role="tablist"
      aria-label={label ?? t('Sections')}
      style={fade ? { WebkitMaskImage: fade, maskImage: fade } : undefined}
      className={`flex gap-6 border-b ${tone === 'dark' ? 'border-gray-900/50' : 'border-gray-100'} mb-8 overflow-x-auto no-scrollbar ${className}`}
    >
      {tabs.map((tab, i) => {
        const active = activeTab === tab;
        return (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onTabChange(tab)}
            onKeyDown={(e) => onKey(e, i)}
            className={`pb-4 text-[11px] font-bold uppercase tracking-widest whitespace-nowrap transition-all relative rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF0000] focus-visible:ring-offset-2 ${tone === 'dark' ? 'focus-visible:ring-offset-[#0B0B0B]' : 'focus-visible:ring-offset-white'} ${
              active
                ? tone === 'dark' ? 'text-white' : 'text-[#0B0B0B]'
                : tone === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {t(tab)}
            {active && <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#FF0000] rounded-full" />}
          </button>
        );
      })}
    </div>
  );
};

// Shared field chrome for Input and Select. Geometry matches components/auth/AuthField.
const fieldClasses = (tone: Tone, error?: boolean) =>
  // 16px, not 15: iOS Safari auto-zooms the page on focus of any field under 16px and leaves it zoomed.
  `w-full min-w-0 border px-4 py-3.5 rounded-2xl outline-none transition-all text-base focus:ring-4 focus:ring-[#FF0000]/10 focus:border-[#FF0000] disabled:opacity-50 ${
    tone === 'dark'
      ? `bg-[#121212] text-white placeholder:text-gray-400 ${error ? 'border-red-500/60' : 'border-gray-800'}`
      : `bg-[#FBFBFB] text-[#0B0B0B] placeholder:text-gray-500 ${error ? 'border-red-300' : 'border-gray-200'}`
  }`;

const FieldLabel: React.FC<{ htmlFor: string; label?: string; right?: React.ReactNode; tone: Tone }> = ({ htmlFor, label, right, tone }) => {
  if (!label && !right) return null;
  return (
    <div className="flex items-center justify-between gap-4 mb-2">
      {label ? (
        <label htmlFor={htmlFor} className={`text-[11px] font-bold tracking-widest uppercase ${tone === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
          {label}
        </label>
      ) : <span />}
      {right}
    </div>
  );
};

// 6. INPUT FIELDS
export const Input: React.FC<{
  /** Optional only for search boxes that carry their meaning in the placeholder; pass `ariaLabel` then. */
  label?: string;
  ariaLabel?: string;
  placeholder: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => void;
  multiline?: boolean;
  error?: string;
  /** Helper text or a char counter under the field. Replaces the old `-mt-4 mb-6` hack at call sites. */
  hint?: React.ReactNode;
  /** Something small to the right of the label, e.g. a mode pill. */
  labelRight?: React.ReactNode;
  disabled?: boolean;
  name?: string;
  /** Defaults to "text". MUST be set to "password" for secrets, or the value renders in clear text. */
  type?: 'text' | 'email' | 'password' | 'number' | 'url' | 'search';
  autoComplete?: string;
  maxLength?: number;
  /** Removes the bottom margin for fields inside a grid or a toolbar. */
  compact?: boolean;
  tone?: Tone;
  className?: string;
}> = ({ label, ariaLabel, placeholder, value, onChange, multiline, error, hint, labelRight, disabled, name, type = 'text', autoComplete, maxLength, compact, tone = 'light', className = '' }) => {
  const id = useId();
  // The bottom margin is mb-6, not mb-12: the old 48px was un-overridable and every consumer cancelled
  // it with a -mt-10 hack, which in one case dragged the char counter on top of its own helper text.
  return (
    <div className={`flex flex-col ${compact ? '' : 'mb-6'} ${className}`}>
      <FieldLabel htmlFor={id} label={label} right={labelRight} tone={tone} />
      {multiline ? (
        <textarea
          id={id}
          name={name}
          disabled={disabled}
          maxLength={maxLength}
          aria-label={label ? undefined : ariaLabel || placeholder}
          aria-invalid={!!error}
          className={`${fieldClasses(tone, !!error)} min-h-[150px] leading-relaxed`}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e)}
        />
      ) : (
        <input
          id={id}
          name={name}
          type={type}
          autoComplete={autoComplete}
          disabled={disabled}
          maxLength={maxLength}
          aria-label={label ? undefined : ariaLabel || placeholder}
          aria-invalid={!!error}
          className={fieldClasses(tone, !!error)}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e)}
        />
      )}
      {error && <p className="mt-2 text-[13px] font-medium text-red-600">{error}</p>}
      {hint && !error && <div className={`mt-2 text-xs leading-relaxed ${tone === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>{hint}</div>}
    </div>
  );
};

// 6b. SELECT. Same geometry as Input; replaces the 19 raw <select> elements that each had their own.
export const Select: React.FC<{
  label?: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string; disabled?: boolean }>;
  disabled?: boolean;
  name?: string;
  compact?: boolean;
  tone?: Tone;
  className?: string;
}> = ({ label, ariaLabel, value, onChange, options, disabled, name, compact, tone = 'light', className = '' }) => {
  const id = useId();
  return (
    <div className={`flex flex-col ${compact ? '' : 'mb-6'} ${className}`}>
      <FieldLabel htmlFor={id} label={label} tone={tone} />
      <div className="relative">
        <select
          id={id}
          name={name}
          value={value}
          disabled={disabled}
          aria-label={label ? undefined : ariaLabel}
          onChange={(e) => onChange(e.target.value)}
          className={`${fieldClasses(tone)} appearance-none pr-11 cursor-pointer`}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>
          ))}
        </select>
        <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 ${tone === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
        </svg>
      </div>
    </div>
  );
};

// 6c. CHECKBOX
export const Checkbox: React.FC<{
  label: React.ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  tone?: Tone;
  className?: string;
}> = ({ label, checked, onChange, disabled, tone = 'light', className = '' }) => (
  <label className={`inline-flex items-center gap-3 text-sm font-medium cursor-pointer select-none ${tone === 'dark' ? 'text-gray-300' : 'text-[#0B0B0B]'} ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}>
    <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="w-4 h-4 rounded accent-[#FF0000]" />
    {label}
  </label>
);

// 7. SECTION HEADER. Pass `onDark` when it sits on the page background rather than inside a Card;
// without it the title was #0B0B0B on #0B0B0B (AngleMinerX / TestLabPro result headings were invisible).
export const SectionHeader: React.FC<{ title: string; subtitle?: string; onDark?: boolean; className?: string }> = ({ title, subtitle, onDark, className = '' }) => (
  <div className={`mb-8 mt-12 ${className}`}>
    <div className="flex items-center gap-4 mb-4">
      <div className="w-8 h-[2px] bg-[#FF0000] rounded-full flex-shrink-0" />
      <h3 className={`text-xl font-bold uppercase tracking-widest ${onDark ? 'text-white' : 'text-[#0B0B0B]'}`}>{title}</h3>
    </div>
    {subtitle && <p className={`font-medium text-base ml-12 ${onDark ? 'text-gray-400' : 'text-gray-500'}`}>{subtitle}</p>}
  </div>
);

// 7b. SECTION LABEL. The small eyebrow above a group of cards on the page (Dashboard "AI Insights").
// One style for all of them instead of the six hand-rolled variants that used to exist.
export const SectionLabel: React.FC<{ children: React.ReactNode; className?: string; action?: React.ReactNode }> = ({ children, className = '', action }) => (
  <div className={`flex items-center justify-between gap-4 mb-6 ${className}`}>
    <h2 className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">{children}</h2>
    {action}
  </div>
);

// 8. EMPTY STATE. Renders inside whatever paper surface it is placed on; `card` wraps it in a white Card
// for the pages that show it directly on the dark background.
export const EmptyState: React.FC<{
  message: string;
  submessage?: string;
  action?: React.ReactNode;
  card?: boolean;
  className?: string;
}> = ({ message, submessage, action, card, className = '' }) => {
  const body = (
    <div className={`py-16 flex flex-col items-center justify-center text-center animate-in fade-in duration-500 ${className}`}>
      <div className="w-12 h-12 bg-[#F9F9F9] border border-gray-100 rounded-full mb-8 flex items-center justify-center">
        <div className="w-1.5 h-1.5 bg-[#FF0000] rounded-full opacity-30" />
      </div>
      <h3 className="text-xl font-bold text-gray-500 mb-3">{message}</h3>
      {submessage && <p className="text-gray-500 text-sm max-w-xs leading-relaxed">{submessage}</p>}
      {action && <div className="mt-8">{action}</div>}
    </div>
  );
  return card ? <Card>{body}</Card> : body;
};

// 8b. PERMISSION DENIED. Replaces the plain <p>You don't have permission…</p> lines in the org hubs.
export const PermissionDenied: React.FC<{ message?: string; submessage?: string; card?: boolean }> = ({
  message,
  submessage,
  card = true,
}) => {
  const { t } = useT();
  const body = (
    <div className="py-16 flex flex-col items-center justify-center text-center animate-in fade-in duration-500">
      <div className="w-12 h-12 bg-[#F9F9F9] border border-gray-100 rounded-full mb-8 flex items-center justify-center text-gray-400">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
        </svg>
      </div>
      <h3 className="text-xl font-bold text-gray-500 mb-3">{message ?? t('You do not have access to this section')}</h3>
      <p className="text-gray-500 text-sm max-w-xs leading-relaxed">{submessage ?? t('Ask an owner or admin of this workspace to grant you the right role.')}</p>
    </div>
  );
  return card ? <Card>{body}</Card> : body;
};

// 8c. SKELETON. A loading placeholder shaped like the content it stands in for. Use instead of a bare
// "Loading…" line inside cards and lists.
export const Skeleton: React.FC<{ className?: string; tone?: Tone }> = ({ className = 'h-4 w-full', tone = 'light' }) => (
  <div aria-hidden="true" className={`animate-pulse rounded-2xl ${tone === 'dark' ? 'bg-[#1A1A1A]' : 'bg-gray-100'} ${className}`} />
);

// 8d. BADGE / PILL
export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: 'neutral' | 'red' | 'green' | 'blue' | 'yellow' | 'dark';
  className?: string;
  /** For free text such as an AI verdict: wraps inside its container instead of running off it. */
  wrap?: boolean;
}> = ({ children, tone = 'neutral', className = '', wrap = false }) => {
  const shape = wrap ? 'rounded-xl whitespace-normal break-words max-w-full text-left' : 'rounded-full whitespace-nowrap';
  const tones = {
    neutral: 'bg-gray-100 text-gray-600',
    red: 'bg-red-50 text-red-700',
    green: 'bg-green-50 text-green-700',
    blue: 'bg-blue-50 text-blue-600',
    yellow: 'bg-yellow-50 text-yellow-700',
    dark: 'bg-[#1A1A1A] text-gray-300 border border-gray-800',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-1 ${shape} text-[10px] font-bold uppercase tracking-widest ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
};

// 8e. STAT / KPI TILE. One implementation for Dashboard, TokenStore and BillingCenter.
export const Stat: React.FC<{
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  tone?: Tone;
  size?: 'md' | 'lg';
  className?: string;
}> = ({ label, value, sub, tone = 'light', size = 'md', className = '' }) => (
  <div className={`min-w-0 ${className}`}>
    <p className={`text-[10px] font-bold uppercase tracking-widest mb-2 ${tone === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>{label}</p>
    <p className={`${size === 'lg' ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'} font-black tracking-tight tabular-nums leading-none ${tone === 'dark' ? 'text-white' : 'text-[#0B0B0B]'}`}>{value}</p>
    {sub && <div className={`mt-2 text-xs font-medium ${tone === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>{sub}</div>}
  </div>
);

// 8f. COMING SOON. Single source (Settings and the admin primitives used to carry identical copies).
export const ComingSoon: React.FC<{ label?: string; className?: string }> = ({ label, className = '' }) => {
  const { t } = useT();
  return (
  <Badge tone="neutral" className={className}>{label ?? t('Coming soon')}</Badge>
  );
};

// 9. LOADING / PROCESSING STATE
export const LoadingState: React.FC<{
  message?: string;
  isTakingLong?: boolean;
  onCancel?: () => void;
}> = ({ message, isTakingLong, onCancel }) => {
  const { t } = useT();
  return (
  <div role="status" aria-live="polite" className="flex flex-col items-center justify-center py-24 animate-in fade-in duration-500">
    <div className="w-1.5 h-1.5 bg-[#FF0000] rounded-full mb-6 animate-pulse" />
    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-4">{message ?? t('Analyzing...')}</span>
    {isTakingLong && (
      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest animate-in fade-in">
        {t('This is taking longer than usual. Still working…')}
      </p>
    )}
    {onCancel && (
      <>
        <button
          onClick={onCancel}
          className="mt-8 text-[10px] font-bold text-gray-400 hover:text-white uppercase tracking-widest transition-colors"
        >
          {t('Stop waiting')}
        </button>
        {/* Was "Cancel and retry", which only hid the spinner: the server keeps running and bills the run. */}
        <p className="mt-3 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-center max-w-xs">
          {t('The analysis keeps running on the server and its tokens are spent; the result will be discarded.')}
        </p>
      </>
    )}
  </div>
  );
};

// 10. ERROR MESSAGE COMPONENT (GENERIC / CLIENT)
// Solid deep-red alert. Most call sites render this straight onto the near-black page (the org hubs,
// Workflow, admin) while a few sit inside a white Card, and the old light-grey panel was unreadable on
// dark. An opaque fill reads correctly on BOTH surfaces, so there is no `dark` prop to forget. Red-700
// rather than the brand #FF0000 so it never reads as a primary CTA. White on #B91C1C = 6.0:1 (AA).
export const ErrorMessage: React.FC<{
  message: string;
  action?: { label: string; onClick: () => void };
  className?: string;
}> = ({ message, action, className = '' }) => (
  <div
    role="alert"
    className={`rounded-2xl bg-[#B91C1C] px-4 py-3.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 animate-in fade-in duration-300 ${className}`}
  >
    <div className="flex items-start gap-3 min-w-0">
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 text-white/90 flex-shrink-0 mt-px">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
      </svg>
      {/* break-words so an unbroken token in an error (a URL, a doc id) wraps instead of overflowing. */}
      <p className="text-[13px] font-medium text-white leading-relaxed min-w-0 break-words">{message}</p>
    </div>
    {action && (
      <button
        onClick={action.onClick}
        className="text-[10px] font-bold text-white uppercase tracking-widest hover:opacity-70 transition-opacity border-b border-white/40 pb-0.5 flex-shrink-0"
      >
        {action.label}
      </button>
    )}
  </div>
);

// 10b. SUCCESS MESSAGE. The counterpart to ErrorMessage for "Saved." style confirmations, so pages stop
// colouring a <p> by string equality.
export const SuccessMessage: React.FC<{ message: string; className?: string }> = ({ message, className = '' }) => (
  <div role="status" className={`rounded-2xl bg-green-50 border border-green-100 px-4 py-3 flex items-center gap-3 animate-in fade-in duration-300 ${className}`}>
    <div className="w-1.5 h-1.5 rounded-full bg-green-500 flex-shrink-0" />
    <p className="text-[13px] font-medium text-green-700">{message}</p>
  </div>
);

// Shared shell for the four result-blocking states below. Solid light panels so they read as paper on the
// dark page (the old 30-50% tints turned near-black there, with #0B0B0B text on top).
const StatePanel: React.FC<{
  bg: string;
  border: string;
  iconBg: string;
  iconColor: string;
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}> = ({ bg, border, iconBg, iconColor, icon, title, children }) => (
  <div className={`paper py-12 px-6 sm:px-8 rounded-2xl ${bg} border ${border} flex flex-col items-center text-center animate-in fade-in duration-500 my-8`}>
    <div className={`w-12 h-12 ${iconBg} ${iconColor} rounded-full flex items-center justify-center mb-6 shadow-sm`}>
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">{icon}</svg>
    </div>
    <h3 className="text-lg font-bold text-[#0B0B0B] mb-2 uppercase tracking-wide">{title}</h3>
    {children}
  </div>
);

const NoTokensChip: React.FC<{ className?: string }> = ({ className = 'mb-8' }) => {
  const { t } = useT();
  return (
  <div className={`flex items-center gap-3 px-5 py-2.5 bg-white rounded-full border border-gray-100 shadow-sm ${className}`}>
    <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]" />
    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{t('No tokens were deducted')}</span>
  </div>
  );
};

// 11. ANALYSIS FAILURE STATE (SERVER / TOKENS)
export const AnalysisFailureState: React.FC<{
  message: string;
  onRetry?: () => void;
}> = ({ message, onRetry }) => {
  const { t } = useT();
  return (
  <StatePanel
    bg="bg-red-50" border="border-red-100" iconBg="bg-red-100" iconColor="text-red-500"
    icon={<path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />}
    title={t('Analysis interrupted')}
  >
    <p className="text-sm font-medium text-gray-600 mb-8 max-w-md leading-relaxed">{message}</p>
    <NoTokensChip />
    {onRetry && (
      <button
        onClick={onRetry}
        className="text-[10px] font-bold text-[#E00000] uppercase tracking-widest hover:text-[#D40000] hover:underline underline-offset-4 transition-all"
      >
        {t('Adjust inputs and retry')}
      </button>
    )}
  </StatePanel>
  );
};

// 11b. SYSTEM BLOCK STATE (MAINTENANCE / PAUSE)
export const SystemBlockState: React.FC<{ message: string }> = ({ message }) => {
  const { t } = useT();
  return (
  <StatePanel
    bg="bg-yellow-50" border="border-yellow-100" iconBg="bg-yellow-100" iconColor="text-yellow-600"
    icon={<path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />}
    title={t('Analysis unavailable')}
  >
    <p className="text-sm font-medium text-gray-500 mb-8 max-w-md leading-relaxed">{message}</p>
    <NoTokensChip className="mb-6" />
    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{t('Please check back shortly.')}</p>
  </StatePanel>
  );
};

// 11c. RATE LIMIT STATE (COOLDOWN)
export const RateLimitState: React.FC<{ message: string }> = ({ message }) => {
  const { t } = useT();
  return (
  <StatePanel
    bg="bg-blue-50" border="border-blue-100" iconBg="bg-blue-100" iconColor="text-blue-600"
    icon={<path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />}
    title={t('Cooldown active')}
  >
    <p className="text-sm font-medium text-gray-600 mb-2">{t('You’re making requests too quickly.')}</p>
    <p className="text-xs text-gray-600 mb-8 max-w-md leading-relaxed">
      {message.toLowerCase().includes('wait') || message.toLowerCase().includes('limit')
        ? message
        : t('To keep the platform stable, we limit how often complex analyses can run.')}
    </p>
    <NoTokensChip className="mb-6" />
    <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest">{t('Please try again in a moment.')}</p>
  </StatePanel>
  );
};

// 11d. NETWORK ERROR STATE (CONNECTIVITY/CORS)
export const NetworkErrorState: React.FC<{ message: string; onRetry?: () => void }> = ({ message, onRetry }) => {
  const { t } = useT();
  return (
  <StatePanel
    bg="bg-gray-50" border="border-gray-200" iconBg="bg-gray-200" iconColor="text-gray-500"
    icon={<path strokeLinecap="round" strokeLinejoin="round" d="M3 3l1.664 1.664M21 21l-1.5-1.5m-5.485-1.242L12 17.25 4.5 12.75m0 0l7.5-4.5 4.885 2.932m-4.885 5.568l3-1.8m-3 1.8L9 15.75m3-3v3m0-3l-3-3m3 3l3 3" />}
    title={t('Network unreachable')}
  >
    <p className="text-sm font-medium text-gray-500 mb-8 max-w-md leading-relaxed">{message}</p>
    <NoTokensChip />
    {onRetry && (
      <button
        onClick={onRetry}
        className="text-[10px] font-bold text-[#0B0B0B] uppercase tracking-widest hover:underline underline-offset-4 transition-all"
      >
        {t('Retry connection')}
      </button>
    )}
  </StatePanel>
  );
};

export const isSystemBlockError = (msg: string | null): boolean => {
  if (!msg) return false;
  const lower = msg.toLowerCase();
  return lower.includes('maintenance mode') ||
         lower.includes('currently paused') ||
         lower.includes('module is currently disabled');
};

export const isRateLimitError = (msg: string | null): boolean => {
  if (!msg) return false;
  const lower = msg.toLowerCase();
  return lower.includes('rate limit') ||
         lower.includes('wait') ||
         lower.includes('resource-exhausted') ||
         lower.includes('too quickly');
};

export const isNetworkError = (msg: string | null): boolean => {
  if (!msg) return false;
  const lower = msg.toLowerCase();
  return lower.includes('network unreachable') ||
         lower.includes('failed to fetch') ||
         lower.includes('check your connection') ||
         lower.includes('network error');
};

// 12. RESULT CONTAINER
export const ResultContainer: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="mt-10 space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
    {children}
  </div>
);

// Page Title Template. The one header pattern for every signed-in page: title, red rule, description,
// and an optional action slot that wraps under the title on narrow screens.
export const PageHeader: React.FC<{ title: string; subtitle: string; actions?: React.ReactNode }> = ({ title, subtitle, actions }) => (
  <div className="mb-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
    <div className="min-w-0">
      <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-5 leading-tight">{title}</h1>
      <div className="w-12 h-[2px] bg-[#FF0000] rounded-full mb-6" />
      <p className="text-gray-400 font-medium text-lg sm:text-xl max-w-2xl leading-relaxed">{subtitle}</p>
    </div>
    {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
  </div>
);

// 12a. DISCLOSURE TOGGLE ("+ Advanced context"). The 10px label was a 16px-tall tap target on
// phones; min-h-6 makes it 24px without moving the layout, and aria-expanded says whether it is open.
export const DisclosureToggle: React.FC<{ open: boolean; onToggle: () => void; children: React.ReactNode; controls?: string }> =
  ({ open, onToggle, children, controls }) => (
    <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={controls}
      className="flex items-center gap-2 min-h-6 -my-1 py-1 text-[10px] font-bold text-gray-600 hover:text-[#0B0B0B] uppercase tracking-widest transition-colors">
      <span aria-hidden="true" className="text-base leading-none w-4 text-center">{open ? '−' : '+'}</span>
      {children}
    </button>
  );

// 12b. MODAL SHELL. Escape closes, backdrop click closes, background scroll is locked while open.
// UsageLimitModal and the ledger modals below are built on it; nothing should hand-roll a fixed overlay.
export const Modal: React.FC<{
  open?: boolean;
  onClose: () => void;
  title?: string;
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Set when the body should scroll inside the dialog (long lists). */
  scrollBody?: boolean;
}> = ({ open = true, onClose, title, size = 'md', children, footer, scrollBody }) => {
  const { t } = useT();
  const titleId = useId();
  useOverlayLock(open, onClose);
  if (!open) return null;
  const width = { sm: 'max-w-md', md: 'max-w-2xl', lg: 'max-w-4xl' }[size];
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0B0B]/90 backdrop-blur-md p-4 sm:p-6 animate-in fade-in duration-300"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        className={`paper bg-white text-[#0B0B0B] ${width} w-full p-6 sm:p-8 rounded-2xl shadow-2xl relative max-h-[85vh] flex flex-col animate-in zoom-in-95 duration-300`}
      >
        {title && (
          <div className="flex justify-between items-start gap-6 mb-6 shrink-0">
            <div className="min-w-0">
              <div className="w-1.5 h-1.5 rounded-full bg-[#FF0000] mb-3" />
              <h3 id={titleId} className="text-2xl font-bold tracking-tight">{title}</h3>
            </div>
            <button onClick={onClose} aria-label={t('Close')} className="p-2 -m-2 text-gray-500 hover:text-[#0B0B0B] transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}
        <div className={scrollBody ? 'overflow-y-auto flex-grow min-h-0 pr-1' : ''}>{children}</div>
        {footer && <div className="pt-6 mt-6 border-t border-gray-100 shrink-0">{footer}</div>}
      </div>
    </div>
  );
};

// 13. USAGE LIMIT MODAL (BLOCKING)
export const UsageLimitModal: React.FC<{
  isOpen: boolean;
  tier: UserTier;
  reason: 'exhausted' | 'insufficient' | 'unavailable';
  onClose: () => void;
}> = ({ isOpen, tier, reason, onClose }) => {
  const { t } = useT();
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const [retrying, setRetrying] = useState(false);
  if (!isOpen) return null;

  // The profile could not be read, so the balance is unknown. Retry the read rather than sell an
  // upgrade to someone who may have plenty of tokens.
  if (reason === 'unavailable') {
    const retry = async () => {
      setRetrying(true);
      try { await refreshProfile(); } finally { setRetrying(false); onClose(); }
    };
    return (
      <Modal onClose={onClose} size="sm">
        <div className="w-2 h-2 rounded-full bg-[#FF0000] mb-8" />
        <h3 className="text-2xl font-bold mb-4 tracking-tight">{t("We couldn't load your account")}</h3>
        <p className="text-gray-500 font-medium mb-8 leading-relaxed">{t('Your token balance could not be read, so this run was not started. Check your connection and try again.')}</p>
        <div className="flex flex-col gap-4">
          <PrimaryButton onClick={retry} disabled={retrying} className="w-full">{retrying ? t('Retrying…') : t('Retry')}</PrimaryButton>
          <button onClick={onClose} className="text-[10px] font-bold text-gray-500 hover:text-[#0B0B0B] uppercase tracking-widest py-3 transition-colors">{t('Close')}</button>
        </div>
      </Modal>
    );
  }

  const isFree = tier === 'free';

  const handlePrimaryAction = () => {
    // Free users upgrade on the pricing page; paid users buy token packs in the store.
    navigate(isFree ? '/pricing' : '/store');
    onClose();
  };

  let content = { title: '', body: '', primaryCTA: '', secondaryCTA: '', hint: '' };

  if (isFree) {
    if (reason === 'exhausted') {
      content = {
        title: t('You’ve used your free tokens'),
        body: t('Your Free allowance is a one-time balance and does not refill.\nUpgrade to Pro to get {tokens} tokens every month and keep running analyses.', { tokens: PRO_TOKENS }),
        primaryCTA: t('Upgrade to Pro, ${price}/month', { price: PRO_PRICE }),
        secondaryCTA: t('Not now'),
        hint: t('Tokens are only used when analyses complete successfully.'),
      };
    } else {
      content = {
        title: t('This analysis needs more tokens'),
        body: t('This tool requires more tokens than are available on the Free plan.\nUpgrade to Pro to unlock full access and monthly tokens.'),
        primaryCTA: t('Upgrade to Pro'),
        secondaryCTA: t('Go back'),
        hint: '',
      };
    }
  } else if (reason === 'exhausted') {
    content = {
      title: t('You’ve used all your tokens'),
      body: t('You’ve used your monthly tokens.\nTop up to keep running analyses instantly.'),
      primaryCTA: t('Top up tokens'),
      secondaryCTA: t('Wait for monthly reset'),
      hint: t('${price} = {tokens} tokens', { price: STARTER_PACK.price, tokens: STARTER_PACK.tokens }),
    };
  } else {
    content = {
      title: t('This analysis needs more tokens'),
      body: t('Your balance is below the cost of this tool.\nTop up to run it now.'),
      primaryCTA: t('Top up tokens'),
      secondaryCTA: t('Go back'),
      hint: t('${price} = {tokens} tokens', { price: STARTER_PACK.price, tokens: STARTER_PACK.tokens }),
    };
  }

  return (
    <Modal onClose={onClose} size="sm">
      <div className="w-2 h-2 rounded-full bg-[#FF0000] mb-8" />
      <h3 className="text-2xl font-bold mb-4 tracking-tight">{content.title}</h3>
      <p className="text-gray-500 font-medium mb-8 leading-relaxed whitespace-pre-line">{content.body}</p>
      {content.hint && (
        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-8">{content.hint}</p>
      )}
      <div className="flex flex-col gap-4">
        <PrimaryButton onClick={handlePrimaryAction} className="w-full">{content.primaryCTA}</PrimaryButton>
        <button
          onClick={onClose}
          className="text-[10px] font-bold text-gray-500 hover:text-[#0B0B0B] uppercase tracking-widest py-3 transition-colors"
        >
          {content.secondaryCTA}
        </button>
      </div>
    </Modal>
  );
};

// 14. TOKEN STATUS BANNER (PASSIVE)
export const TokenStatusBanner: React.FC<{
  tier: UserTier;
  tokens: number;
}> = ({ tier, tokens }) => {
  const { t } = useT();
  const navigate = useNavigate();

  if (tier === 'free') {
    return (
      <div className="w-full bg-[#1A1A1A] border border-gray-800 rounded-2xl py-3 px-6 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4 text-center">
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
          {t('You’re on the Free plan. Upgrade to Pro to get {tokens} tokens every month.', { tokens: PRO_TOKENS })}
        </p>
        <button
          onClick={() => navigate('/pricing')}
          // #FF3333, not the brand #FF0000: on this #1A1A1A banner pure red is 4.35:1, under AA's 4.5.
          className="text-[10px] font-bold text-[#FF3333] uppercase tracking-widest hover:text-white transition-colors"
        >
          {t('Upgrade to Pro →')}
        </button>
      </div>
    );
  }

  // Paid plans: show only when low. (Was `tier === 'pro'`, which skipped Team/Agency/Enterprise.)
  if (isPaidTier(tier) && tokens <= 50 && tokens > 0) {
    return (
      <div className="w-full bg-[#1A1A1A] border border-[#FF0000]/30 rounded-2xl py-3 px-6 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4 text-center">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-[#FF0000] animate-pulse" />
          <p className="text-[10px] font-bold text-[#FF0000] uppercase tracking-widest">
            {t('You’re running low on tokens. Top up {tokens} tokens for ${price} to avoid interruptions.', { tokens: STARTER_PACK.tokens, price: STARTER_PACK.price })}
          </p>
        </div>
        <button
          onClick={() => navigate('/store')}
          className="text-[10px] font-bold text-white uppercase tracking-widest hover:text-[#FF0000] transition-colors"
        >
          {t('Top up tokens →')}
        </button>
      </div>
    );
  }

  return null;
};

// 15. UPGRADE CARD (DASHBOARD)
export const UpgradeCard: React.FC<{ onClick: () => void }> = ({ onClick }) => {
  const { t } = useT();
  return (
  <Card className="!bg-[#E00000] !text-white !border-none shadow-2xl shadow-[#FF0000]/20 hover:scale-[1.01] transition-transform cursor-pointer" onClick={onClick}>
    <div className="flex flex-col h-full justify-between">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-widest mb-8 opacity-60">{t('Pro plan')}</p>
        <h3 className="text-3xl font-bold tracking-tight mb-8 leading-tight">{t('Upgrade to Pro to keep working without interruption.')}</h3>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-[11px] font-bold uppercase tracking-widest border-b border-white/40 pb-1">{t('See plans and pricing')}</span>
        <div className="w-2 h-2 rounded-full bg-white animate-ping" />
      </div>
    </div>
  </Card>
  );
};

// 15b. LOCKED FEATURE CARD (upgrade prompt shown in place of a hidden feature)
export const LockedFeatureCard: React.FC<{
  title: string;          // e.g. "Team Workspace"
  planLabel: string;      // e.g. "Team"
  description: string;    // what unlocks
  onUpgrade?: () => void;
}> = ({ title, planLabel, description, onUpgrade }) => {
  const { t } = useT();
  const navigate = useNavigate();
  const go = onUpgrade || (() => navigate('/pricing'));
  return (
    <div
      onClick={go}
      className="bg-[#121212] text-white p-6 sm:p-8 rounded-2xl border border-gray-800 relative overflow-hidden cursor-pointer hover:border-[#FF0000]/40 transition-all duration-500 group"
    >
      <div className="flex items-center gap-3 mb-6">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-gray-500">
          <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
        </svg>
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t('Locked')}</p>
      </div>
      <h3 className="text-xl font-bold tracking-tight mb-3">{title}</h3>
      <p className="text-sm text-gray-400 font-medium leading-relaxed mb-8">{description}</p>
      <div className="flex items-center gap-3">
        <span className="text-[10px] font-bold uppercase tracking-widest text-[#FF0000] border-b border-[#FF0000]/30 pb-1 group-hover:text-white transition-colors">
          {t('Upgrade to {plan} →', { plan: planLabel })}
        </span>
      </div>
    </div>
  );
};

// 16. EXPORT CONTROLS
export const ExportControls: React.FC<{
  /** Return copyToClipboard's boolean (it already returns one) so failure is not reported as success. */
  onCopy: () => unknown;
  onExportText?: () => void;
  onExportCSV?: () => void;
  /** May return a promise: the PDF is built on demand and its library fetched on first use. */
  onExportPDF?: () => unknown;
  isPro: boolean;
  /** dark = on the page background (AngleMinerX / TestLabPro headers); light = inside a Card. */
  tone?: Tone;
  /** The result's saveError, when the analysis ran but could not be written to History. */
  unsaved?: string;
}> = ({ onCopy, onExportText, onExportCSV, onExportPDF, isPro, tone = 'light', unsaved }) => {
  const { t } = useT();
  const [copyState, setCopyState] = useState<'idle' | 'ok' | 'fail'>('idle');
  const [pdfState, setPdfState] = useState<'idle' | 'busy' | 'fail'>('idle');

  // This used to set "copied" unconditionally the instant the click fired, so a rejected clipboard
  // write - denied permission, a non-secure context - still told the user their text was copied.
  // Only an explicit `true` counts as success: a handler that copies nothing returns undefined.
  const handleCopy = async () => {
    const result = await onCopy();
    setCopyState(result === true ? 'ok' : 'fail');
    setTimeout(() => setCopyState('idle'), 2000);
  };

  // The old print-based export failed silently on phones. A PDF that fails to build now says so.
  const handlePdf = async () => {
    if (!onExportPDF || pdfState === 'busy') return;
    setPdfState('busy');
    try {
      await onExportPDF();
      setPdfState('idle');
    } catch {
      setPdfState('fail');
      setTimeout(() => setPdfState('idle'), 3000);
    }
  };

  const btn = tone === 'dark'
    ? 'text-[10px] font-bold text-gray-400 hover:text-white uppercase tracking-widest transition-colors'
    : 'text-[10px] font-bold text-gray-500 hover:text-[#0B0B0B] uppercase tracking-widest transition-colors';
  const divider = tone === 'dark' ? 'w-[1px] h-3 bg-gray-800' : 'w-[1px] h-3 bg-gray-200';

  return (
    // `w-fit` + no wrap gave this a ~450px intrinsic width; it renders inside a Card that has ~246px
    // of interior on a 390px screen, and Card's overflow-hidden made the last buttons unreachable.
    <div className={`flex flex-wrap items-center gap-x-6 gap-y-3 p-4 rounded-2xl border ${tone === 'dark' ? 'bg-[#121212] border-gray-800' : 'bg-gray-50/50 border-gray-100'}`}>
      <button onClick={handleCopy} className={`${btn} flex items-center gap-2 ${copyState === 'fail' ? '!text-[#FF0000]' : ''}`}>
        {copyState === 'ok' ? t('Text copied') : copyState === 'fail' ? t('Copy failed') : t('Copy to clipboard')}
      </button>

      {isPro && (
        <>
          <div className={divider} />
          <button onClick={onExportText} className={btn}>{t('Export TXT')}</button>
          {onExportCSV && (
            <>
              <div className={divider} />
              <button onClick={onExportCSV} className={btn}>{t('Export CSV')}</button>
            </>
          )}
          <div className={divider} />
          <button onClick={handlePdf} disabled={pdfState === 'busy'} className={`${btn} ${pdfState === 'fail' ? '!text-[#FF0000]' : ''} disabled:opacity-60`}>
            {pdfState === 'busy' ? t('Preparing PDF…') : pdfState === 'fail' ? t('PDF failed') : t('Export PDF')}
          </button>
        </>
      )}
      {unsaved && (
        <span className="basis-full text-[10px] font-bold text-[#FF0000] uppercase tracking-widest" role="alert">
          {t('Not saved to History ({reason}). Export it now if you need to keep it.', { reason: unsaved })}
        </span>
      )}
    </div>
  );
};

// 16a. COPY BUTTON. The per-item "Copy hook" / "Copy rewrite" buttons gave no feedback at all, so
// a blocked clipboard (insecure context, some in-app browsers) looked identical to success.
export const CopyButton: React.FC<{ text: string; label?: string; className?: string }> = ({ text, label, className = '' }) => {
  const { t } = useT();
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle');
  const copy = async () => {
    let done = false;
    try { await navigator.clipboard.writeText(text); done = true; } catch { done = false; }
    setState(done ? 'ok' : 'fail');
    setTimeout(() => setState('idle'), 2000);
  };
  return (
    <button type="button" onClick={copy} className={`${className} ${state === 'fail' ? '!text-[#FF0000]' : ''}`}>
      {state === 'ok' ? t('Copied') : state === 'fail' ? t('Copy failed') : (label ?? t('Copy'))}
    </button>
  );
};

// 16b. TWO-TAP CONFIRM
// Destructive actions used to fire on a single tap with no confirmation and no undo - easy to hit
// by accident on a phone. First tap arms the button ("Confirm delete"), a second tap within
// `timeoutMs` fires, and doing nothing disarms it. No modal, so it works with a thumb.
export const useConfirmTap = (action: () => unknown, timeoutMs = 3000) => {
  const [armed, setArmed] = useState(false);
  const timer = React.useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const tap = () => {
    if (armed) {
      window.clearTimeout(timer.current);
      setArmed(false);
      return action();
    }
    setArmed(true);
    timer.current = window.setTimeout(() => setArmed(false), timeoutMs);
  };
  return { armed, tap };
};

export const ConfirmTapButton: React.FC<{
  onConfirm: () => unknown;
  label?: string;
  confirmLabel?: string;
  disabled?: boolean;
  className?: string;
}> = ({ onConfirm, label, confirmLabel, disabled, className = '' }) => {
  const { t } = useT();
  const { armed, tap } = useConfirmTap(onConfirm);
  return (
    <button
      type="button"
      onClick={tap}
      disabled={disabled}
      aria-pressed={armed}
      className={`${className} ${armed ? '!text-[#FF0000]' : ''}`}
    >
      {armed ? (confirmLabel ?? t('Confirm delete')) : (label ?? t('Delete'))}
    </button>
  );
};

// 17. HONEYPOT COMPONENT
export const Honeypot: React.FC = () => {
  const { profile } = useAuth();
  const triggerHoneypot = (e: React.MouseEvent) => {
    e.preventDefault();
    SecurityEngine.handleHoneypotTrigger(profile);
  };

  // Decoy path and non-word label on purpose: the old "/admin/debug/…" href advertised the real admin
  // route convention to anyone reading the DOM. The path 404s (no rewrite in vercel.json).
  return (
    <a
      href="/.internal/log-export"
      onClick={triggerHoneypot}
      style={{ display: 'none' }}
      aria-hidden="true"
      tabIndex={-1}
      rel="nofollow"
      className="mbos-honeypot"
    >
      {'\u200b'}
    </a>
  );
};

// 18. HONEYPOT FIELD
export const HoneypotField: React.FC<{ value: string; onChange: (val: string) => void }> = ({ value, onChange }) => (
  <div style={{ position: 'absolute', left: '-9999px', top: '-9999px' }} aria-hidden="true">
    <input
      type="text"
      name="security_validation_checksum"
      tabIndex={-1}
      autoComplete="off"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </div>
);

// 19/20. LEDGER MODALS. Token usage and top-up receipts share one modal; the two used to be 95%
// identical copies. Row shape is the same as LedgerRow used by Settings and BillingCenter.
export const LedgerRow: React.FC<{
  when: Date;
  title: string;
  detail?: React.ReactNode;
  right: React.ReactNode;
}> = ({ when, title, detail, right }) => (
  <div className="p-5 sm:p-6 rounded-2xl bg-gray-50 border border-gray-100 flex items-center justify-between gap-6 hover:bg-gray-100 transition-colors">
    <div className="flex flex-col gap-1 min-w-0">
      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest tabular-nums">
        {formatDate(when, { year: 'numeric', month: 'numeric', day: 'numeric' })} · {formatDate(when, { hour: '2-digit', minute: '2-digit' })}
      </p>
      <p className="text-sm font-bold text-[#0B0B0B] truncate">{title}</p>
      {detail && <p className="text-xs text-gray-500 font-medium truncate">{detail}</p>}
    </div>
    <div className="text-right shrink-0 tabular-nums">{right}</div>
  </div>
);

const LedgerModal: React.FC<{ kind: 'tokens' | 'payments'; onClose: () => void }> = ({ kind, onClose }) => {
  const { t } = useT();
  const { user } = useAuth();
  const [logs, setLogs] = useState<ActionLogEntry[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const load = kind === 'tokens'
      ? getUserActionLogs(user.uid).then(setLogs)
      : getUserPaymentHistory(user.uid).then(setPayments);
    load
      .catch(() => setError(t('We could not load these records. Please try again.')))
      .finally(() => setLoading(false));
  }, [user, kind]);

  const isTokens = kind === 'tokens';
  const count = isTokens ? logs.length : payments.length;

  return (
    <Modal
      onClose={onClose}
      title={isTokens ? t('Token usage history') : t('Payment receipts')}
      scrollBody
      footer={
        <div className="text-center">
          {!isTokens && payments.length > 0 && (
            <button
              onClick={() => downloadAsCSV('MarketBrainOS_Billing_History', paymentsToCSV(payments))}
              className="text-[10px] font-bold text-gray-500 hover:text-[#0B0B0B] uppercase tracking-widest transition-colors mb-3"
            >
              {t('Export CSV')}
            </button>
          )}
          <p className="text-[10px] text-gray-500">
            {isTokens ? t('All records are server-verified.') : t('Token packs add tokens that never expire.')}
          </p>
        </div>
      }
    >
      {loading ? (
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : error ? (
        <ErrorMessage message={error} />
      ) : count === 0 ? (
        <div className="py-16 text-center text-gray-500 font-medium">
          {isTokens ? t('No token usage recorded yet.') : t('No payments yet.')}
        </div>
      ) : isTokens ? (
        <div className="space-y-3">
          {logs.map((log) => {
            const date = toDate(log.created_at || log.timestamp);
            const isTopUp = log.action === 'token_topup';
            const isFailure = log.status === 'failed_refunded';
            return (
              <LedgerRow
                key={log.id}
                when={date}
                title={isTopUp ? t('Token purchase') : log.module || t('System action')}
                detail={isTopUp ? t('Account top-up') : log.action || t('Analysis')}
                right={
                  isFailure ? (
                    <div>
                      <Badge tone="neutral" className="mb-1">{t('Refunded')}</Badge>
                      <p className="text-xs font-bold text-gray-500 line-through">{t('{n} tokens', { n: log.tokens_used ?? '' })}</p>
                    </div>
                  ) : isTopUp ? (
                    <div>
                      <p className="text-sm font-black text-green-700">+{t('{n} tokens', { n: log.tokens_added ?? STARTER_PACK.tokens })}</p>
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{topUpLogPrice(log, STARTER_PACK.price)}</p>
                    </div>
                  ) : (
                    <p className="text-sm font-black text-[#0B0B0B]">-{t('{n} tokens', { n: log.tokens_used ?? '' })}</p>
                  )
                }
              />
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {payments.map((payment) => {
            const v = paymentView(payment);
            const isFailed = v.status === 'failed';
            return (
              <LedgerRow
                key={payment.id}
                when={v.date || toDate(payment.created_at)}
                title={v.label}
                detail={<span className="font-mono">{t('Ref: {ref}', { ref: v.reference || t('N/A') })}</span>}
                right={
                  isFailed ? (
                    <div>
                      <Badge tone="red" className="mb-1">{t('Failed')}</Badge>
                      <p className="text-xs font-bold text-gray-500 line-through">{v.display}</p>
                    </div>
                  ) : (
                    <div>
                      {payment.tokens_credited ? <p className="text-sm font-black text-green-700">+{t('{n} tokens', { n: payment.tokens_credited })}</p> : null}
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{v.display} {v.currency}</p>
                    </div>
                  )
                }
              />
            );
          })}
        </div>
      )}
    </Modal>
  );
};

export const TokenHistoryModal: React.FC<{ onClose: () => void }> = ({ onClose }) => <LedgerModal kind="tokens" onClose={onClose} />;
export const PaymentHistoryModal: React.FC<{ onClose: () => void }> = ({ onClose }) => <LedgerModal kind="payments" onClose={onClose} />;
