// Tokens, Plans & Billing category. Numbers mirror config/pricingConfig.ts (DEFAULT_PRICING_CONFIG,
// PLAN_META) and types.ts TOKEN_COSTS — the live pricing_config/global doc overrides at runtime.

import { DocArticle, tpl, joined } from './types';
import { msg } from '../../i18n/core';
import { DEFAULT_PRICING_CONFIG, PLAN_META, PLAN_ORDER, Tier } from '../pricingConfig';

const cfg = DEFAULT_PRICING_CONFIG;
const money = (n: number) => (n === 0 ? '$0' : `$${n}`);

const planCapacity = (t: Tier): string => {
  const p = cfg.plans[t];
  const bits: string[] = [];
  if (p.workspaces) bits.push(tpl(msg('{n} workspaces'), { n: p.workspaces }));
  if (p.agencies) bits.push(tpl(msg('{n} agencies'), { n: p.agencies }));
  if (p.workspacesPerAgency) bits.push(tpl(msg('{n} workspaces/agency'), { n: p.workspacesPerAgency }));
  if (p.maxMembers) bits.push(tpl(msg('up to {n} members'), { n: p.maxMembers }));
  else if (p.membersPerWorkspace) bits.push(tpl(msg('{n} members'), { n: p.membersPerWorkspace }));
  else bits.push(msg('1 user'));
  return joined(bits, ', ');
};

const howTokens: DocArticle = {
  id: 'how-tokens-work',
  categoryId: 'billing',
  title: msg('How tokens work'),
  summary: msg('Monthly vs purchased tokens, the spend order, resets, and what each tool costs.'),
  keywords: ['token', 'monthly', 'purchased', 'reset', 'cost', 'balance', 'allowance'],
  blocks: [
    { type: 'heading', id: 'two-buckets', text: msg('Two kinds of tokens') },
    { type: 'paragraph', text: msg('Your balance is split into two buckets:') },
    { type: 'list', items: [
      msg('**Monthly tokens** — included with your plan; on paid plans they **reset every cycle** (about every 30 days). On the Free plan the allowance is **one-time** and does not reset.'),
      msg('**Purchased tokens** — bought as top-up packs; they **never expire** and roll over indefinitely.'),
    ] },
    { type: 'paragraph', text: msg('Your total balance is simply monthly + purchased. Analyses **spend monthly tokens first**, then dip into purchased tokens only once the monthly allowance is used up — so your never-expiring tokens are preserved as long as possible.') },
    { type: 'heading', id: 'resets', text: msg('Resets') },
    { type: 'paragraph', text: msg('On paid plans, monthly tokens refresh to your plan\'s allowance at the start of each billing cycle (see your renewal date in the [Billing Center](/documentation/billing/billing-center)). Purchased tokens are untouched by resets. The Free plan does not refresh: its allowance is granted once when you sign up, and topping up or upgrading is how you add more.') },
    { type: 'heading', id: 'costs', text: msg('What each tool costs') },
    { type: 'paragraph', text: msg('Costs are per run and range from 3 to 6 tokens. If a run fails, the exact tokens are automatically refunded.') },
    { type: 'table', headers: [msg('Tool'), msg('Tokens')], align: ['left', 'right'], rows: [
      [msg('Angle Miner (generate)'), '3'],
      [msg('Messaging Analyzer'), '3'],
      [msg('Audience Intelligence'), '4'],
      [msg('Competitor Analyzer'), '4'],
      [msg('Content Strategy'), '4'],
      [msg('Campaign Analyzer'), '4'],
      [msg('Offer Analyzer'), '4'],
      [msg('Conversion Doctor'), '4'],
      [msg('Market Intelligence'), '5'],
      [msg('Strategy Lab'), '5'],
      [msg('Growth Analyzer'), '5'],
      [msg('Workflow Analyzer'), '5'],
      [msg('TestLab Pro'), '5'],
      [msg('Workflow Pipeline'), '6'],
    ] },
    { type: 'callout', tone: 'info', title: msg('Running low?'), text: msg('Buy a top-up pack in the [Token Store](/documentation/billing/token-store) or move to a higher plan for a bigger monthly allowance.') },
  ],
};

const plans: DocArticle = {
  id: 'plans-compared',
  categoryId: 'billing',
  title: msg('Plans compared'),
  summary: msg('Free, Pro, Team, Agency, and Enterprise — price, monthly tokens, capacity, and features.'),
  keywords: ['plan', 'pricing', 'free', 'pro', 'team', 'agency', 'enterprise', 'tier', 'compare'],
  blocks: [
    { type: 'heading', id: 'ladder', text: msg('The plan ladder') },
    { type: 'paragraph', text: msg('Five plans scale from a solo free account to a multi-agency enterprise. Paid plans include a monthly token allowance (Free is a one-time allowance); higher plans unlock collaboration layers and larger capacity.') },
    { type: 'table', headers: [msg('Plan'), msg('Price / mo'), msg('Included tokens'), msg('Capacity')], align: ['left', 'right', 'right', 'left'], rows: PLAN_ORDER.map((t) => [
      PLAN_META[t].name,
      money(cfg.plans[t].price),
      // Free is granted once at signup; paid plans refill this amount every cycle.
      t === 'free' ? tpl(msg('{n} (one-time)'), { n: cfg.plans[t].monthlyTokens }) : tpl(msg('{n} / month'), { n: cfg.plans[t].monthlyTokens }),
      planCapacity(t),
    ]) },
    { type: 'heading', id: 'features', text: msg('What each plan is for') },
    ...PLAN_ORDER.map((t) => ({
      type: 'callout' as const,
      tone: 'info' as const,
      title: tpl(msg('{name} — {tagline}'), { name: PLAN_META[t].name, tagline: PLAN_META[t].tagline }),
      text: joined(PLAN_META[t].features, ' · '),
    })),
    { type: 'callout', tone: 'tip', title: msg('Change anytime'), text: msg('See [Upgrading & changing plans](/documentation/billing/upgrading) for how upgrades apply.') },
  ],
};

const tokenStore: DocArticle = {
  id: 'token-store',
  categoryId: 'billing',
  title: msg('Token Store'),
  summary: msg('Buy top-up packs that never expire, straight from /store.'),
  keywords: ['store', 'pack', 'buy', 'top up', 'purchase', 'credits'],
  blocks: [
    { type: 'heading', id: 'packs', text: msg('Top-up packs') },
    { type: 'paragraph', text: msg('The [Token Store](/store) sells one-time packs. Purchased tokens **never expire** and stack on top of your monthly allowance.') },
    { type: 'table', headers: [msg('Pack'), msg('Tokens'), msg('Price')], align: ['left', 'right', 'right'], rows: cfg.tokenPacks.map((p) => [p.label, String(p.tokens), money(p.price)]) },
    { type: 'heading', id: 'buying', text: msg('Buying tokens') },
    { type: 'paragraph', text: msg('Open the Token Store, choose a pack, and pay on the secure checkout page. The tokens are added as soon as the payment clears, and you get a confirmation plus a notification. You can also reach the store from inside the [Billing Center](/documentation/billing/billing-center).') },
    { type: 'callout', tone: 'warning', title: msg('Paid plans only'), text: msg('Token packs are available on Pro and above. On the Free plan the Buy button is disabled with a prompt to upgrade first.') },
  ],
};

const billingCenter: DocArticle = {
  id: 'billing-center',
  categoryId: 'billing',
  title: msg('Billing Center'),
  summary: msg('Your plan, renewal date, balance breakdown, expansions, and downloadable invoices.'),
  keywords: ['billing', 'invoice', 'renewal', 'balance', 'expansion', 'payments', 'csv'],
  blocks: [
    { type: 'heading', id: 'overview', text: msg('What the Billing Center shows') },
    { type: 'paragraph', text: msg('The [Billing Center](/billing) is your single financial view. It brings together:') },
    { type: 'list', items: [
      msg('**Current plan** — name, monthly price, and your next renewal date.'),
      msg('**Token balance** — the split of total, monthly (resets), and purchased (never expire).'),
      msg('**Token Store** — buy packs without leaving the page.'),
      msg('**Expansions** — any capacity add-ons you have bought and their recurring cost.'),
      msg('**Invoices** — every payment (subscriptions, packs, expansions), newest first, exportable to CSV.'),
    ] },
    { type: 'heading', id: 'invoices', text: msg('Invoices & export') },
    { type: 'paragraph', text: msg('Each invoice row shows the date, a label (subscription, token pack, or expansion), any tokens credited, and the amount paid. Use **Export CSV** to download the full ledger for your records.') },
    { type: 'callout', tone: 'info', title: msg('Reset rule'), text: msg('On paid plans, monthly tokens reset each billing cycle. The Free allowance is one-time and does not reset. Purchased tokens roll over and never expire on every plan.') },
  ],
};

const upgrading: DocArticle = {
  id: 'upgrading',
  categoryId: 'billing',
  title: msg('Upgrading & changing plans'),
  summary: msg('How upgrades apply: pay on the checkout page and the plan switches on as soon as the payment clears.'),
  keywords: ['upgrade', 'downgrade', 'change plan', 'subscribe', 'checkout'],
  blocks: [
    { type: 'heading', id: 'how', text: msg('How upgrades work') },
    { type: 'paragraph', text: msg('Start from the [Pricing page](/pricing) and pick a plan:') },
    { type: 'list', items: [
      msg('**Pro, Team and Agency**: choose the plan, pay on the secure checkout page, and the plan switches on as soon as the payment clears. Your allowance moves to the new level at the same time.'),
      msg('**Team workspaces and Agencies** are created after you are on that plan: subscribe first, then create the workspace or agency from the sidebar.'),
      msg('**Enterprise** is arranged with our team. Use **Contact sales** on the Pricing page.'),
    ] },
    { type: 'paragraph', text: msg('After paying you return to MarketBrain OS with the new capabilities unlocked in the sidebar. Every payment appears in the [Billing Center](/documentation/billing/billing-center) with its receipt.') },
  ],
};

const expansions: DocArticle = {
  id: 'capacity-expansions',
  categoryId: 'billing',
  title: msg('Capacity & expansions'),
  summary: msg('Buy extra seats, workspaces, or agencies on top of your plan\'s base capacity.'),
  keywords: ['expansion', 'capacity', 'seat', 'workspace', 'agency', 'add-on', 'limit'],
  blocks: [
    { type: 'heading', id: 'base', text: msg('Base capacity + paid expansions') },
    { type: 'paragraph', text: msg('Each plan includes base capacity (members, workspaces, agencies). When you hit a limit, the container owner can buy an expansion from the capacity panel — the effective limit becomes the plan base plus everything purchased.') },
    { type: 'table', headers: [msg('Expansion'), msg('Applies to'), msg('Price / mo')], align: ['left', 'left', 'right'], rows: [
      [msg('Extra member seat'), msg('Team, Agency, or Enterprise'), money(cfg.expansion.member)],
      [msg('Extra workspace (client)'), msg('Agency'), money(cfg.expansion.workspace)],
      [msg('Extra agency'), msg('Enterprise'), money(cfg.expansion.agency)],
    ] },
    { type: 'callout', tone: 'tip', title: msg('Owner only'), text: msg('Only the container owner can purchase expansions. They apply immediately and appear in the Billing Center under expansions.') },
  ],
};

export const billingArticles: DocArticle[] = [
  howTokens, plans, tokenStore, billingCenter, upgrading, expansions,
];
