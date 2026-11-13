import { msg } from '../i18n/core';

// Client mirror of the server pricing config (functions/src/index.ts DEFAULT_PRICING_CONFIG).
// Source of truth for the pricing page, token store, Billing Center and admin pricing editor when
// the live `pricing_config/global` Firestore doc is absent. Keep the numbers in sync with the server
// default — the live doc (edited via updatePricingConfig) overrides both at runtime.

export type Tier = 'free' | 'pro' | 'team' | 'agency' | 'enterprise';

export interface PlanConfig {
  price: number;            // USD / month
  priceNgn?: number;        // naira for a 30-day pass (local price, not a conversion)
  monthlyTokens: number;    // included tokens that reset each cycle
  membersPerWorkspace?: number;
  workspaces?: number;          // agency: workspaces it may own
  agencies?: number;            // enterprise: agencies it may own
  workspacesPerAgency?: number; // enterprise
  maxMembers?: number;          // total org capacity
}

export interface TokenPack { id: string; label: string; tokens: number; price: number; priceNgn?: number; }

export interface PricingConfig {
  plans: Record<Tier, PlanConfig>;
  expansion: { member: number; workspace: number; agency: number };
  tokenPacks: TokenPack[];
  toolCosts: Record<string, number>;
  analysisTiers: { standard: number; premium: number; advanced: number };
  renewalDays: number;
  /** Used ONLY to combine both currencies into one labelled figure. Prices are never converted. */
  ngnPerUsd: number;
}

export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  plans: {
    /*
     * THE LADDER (GTM parts 19 §4, 20 §2). Every number here is a decision with a
     * reason, and the two that moved most had the same cause: $7 was the right price
     * for Lagos and the wrong one everywhere else.
     *
     * Pro $19 sits just under ChatGPT Plus ($20), so "purpose-built, and cheaper than
     * the thing you are already paying for" is literally true, and under the $29–49
     * entry points of Copy.ai and Unbounce, which is honest about having no customer
     * proof yet. Team $79 for 5 seats is $15.80 a seat; the old $49 for TEN seats was
     * $4.90 and undercut Agency, so the bundle competed with the tier above it.
     *
     * A PRICE RISE IS ONLY FREE BEFORE ANYONE IS PAYING. That is today. Existing
     * accounts are on simulated billing, so nobody's charge changes; the sooner this
     * lands the fewer people it can ever surprise.
     */
    free:       { price: 0,   monthlyTokens: 20 },
    pro:        { price: 19,  priceNgn: 9900,   monthlyTokens: 300 },
    team:       { price: 79,  priceNgn: 39000,  monthlyTokens: 600,   membersPerWorkspace: 5 },
    agency:     { price: 199, priceNgn: 120000, monthlyTokens: 2000,  workspaces: 5,  membersPerWorkspace: 10, maxMembers: 50 },
    enterprise: { price: 999, monthlyTokens: 10000, agencies: 5, workspacesPerAgency: 5, membersPerWorkspace: 10, maxMembers: 250 },
  },
  /* Seats and workspaces priced against the tier they expand, not as an afterthought:
     a $4 seat on a $79 plan made the 6th seat nearly free and the plan above pointless. */
  expansion: { member: 12, workspace: 39, agency: 99 },
  tokenPacks: [
    /*
     * PACKS MUST NEVER UNDERCUT A PLAN — the config bug this fixes. At $5/100 a Free
     * user bought tokens at $0.050 while a Pro subscriber paid $0.070, so the rational
     * customer stayed on Free and topped up forever. Packs now start at $0.10 a token,
     * above every plan's included rate, and the ladder rewards subscribing.
     */
    { id: 'starter',    label: msg('Starter Pack'),    tokens: 100,   price: 10,  priceNgn: 5000 },
    { id: 'growth',     label: msg('Growth Pack'),     tokens: 500,   price: 40,  priceNgn: 20000 },
    { id: 'business',   label: msg('Business Pack'),   tokens: 1500,  price: 100, priceNgn: 50000 },
    { id: 'agency',     label: msg('Agency Pack'),     tokens: 5000,  price: 300, priceNgn: 150000 },
    { id: 'enterprise', label: msg('Enterprise Pack'), tokens: 10000, price: 500, priceNgn: 250000 },
  ],
  toolCosts: {
    AngleMiner_Generate: 3, AngleMiner_Improve: 1, ConversionDoctor_Audit: 4, TestLab_Simulation: 5,
    Workflow_ImproveAssets: 6, StrategyLab_Analyze: 5, OfferAnalyzer_Analyze: 4, AudienceIntel_Analyze: 4,
    MarketIntel_Analyze: 5, Competitor_Analyze: 4, Messaging_Analyze: 3, ContentStrategy_Analyze: 4,
    Campaign_Analyze: 4, Growth_Analyze: 5, Workflow_Analyze: 5,
  },
  analysisTiers: { standard: 3, premium: 4, advanced: 5 },
  renewalDays: 30,
  ngnPerUsd: 1450,
};

/**
 * Lay the stored `pricing_config/global` doc over the defaults. This is the client twin of the
 * server's `mergePricingConfig` and must behave the same (scripts/pricing.test.ts runs both on
 * the same inputs). A one-level spread is not enough: a stored `plans` object or `tokenPacks`
 * array would replace the defaults wholesale, and a doc saved before naira prices existed would
 * drop every one of them. So plans merge per tier, and a stored pack with no `priceNgn` takes the
 * default pack's of the same id (a stored value wins; an id with no default stays without one).
 */
export const mergeLivePricing = (base: PricingConfig, stored: unknown): PricingConfig => {
  if (!stored || typeof stored !== 'object') return base;
  const over = stored as any;
  const plans = { ...base.plans };
  if (over.plans && typeof over.plans === 'object') {
    (Object.keys(plans) as Tier[]).forEach((t) => {
      if (over.plans[t] && typeof over.plans[t] === 'object') plans[t] = { ...plans[t], ...over.plans[t] };
    });
  }
  return {
    plans,
    expansion: { ...base.expansion, ...(over.expansion || {}) },
    tokenPacks: Array.isArray(over.tokenPacks) && over.tokenPacks.length
      ? over.tokenPacks.map((p: any) => {
          const def = base.tokenPacks.find((d) => d.id === p?.id);
          return typeof p?.priceNgn === 'number' || typeof def?.priceNgn !== 'number' ? p : { ...p, priceNgn: def.priceNgn };
        })
      : base.tokenPacks,
    toolCosts: { ...base.toolCosts, ...(over.toolCosts || {}) },
    analysisTiers: { ...base.analysisTiers, ...(over.analysisTiers || {}) },
    renewalDays: typeof over.renewalDays === 'number' ? over.renewalDays : base.renewalDays,
    ngnPerUsd: typeof over.ngnPerUsd === 'number' && over.ngnPerUsd > 0 ? over.ngnPerUsd : base.ngnPerUsd,
  };
};

// Presentation metadata for the 5-plan pricing page (capacity blurbs + feature bullets).
// Every string is marked with msg() here and translated where shown: t(meta.name), t(meta.features[i])…
export const PLAN_META: Record<Tier, { name: string; tagline: string; capacity: string[]; features: string[] }> = {
  free: {
    name: msg('Free'), tagline: msg('Get started'),
    capacity: [msg('1 user')],
    features: [msg('Limited analysis history'), msg('Limited reports'), msg('Basic platform access')],
  },
  pro: {
    name: msg('Pro'), tagline: msg('For solo operators'),
    capacity: [msg('1 user')],
    features: [msg('Full access to core tools'), msg('Unlimited analysis history'), msg('Advanced reports'), msg('Token top-ups')],
  },
  team: {
    name: msg('Team Workspace'), tagline: msg('For small teams'),
    capacity: [msg('1 workspace'), msg('Up to 10 members')],
    features: [msg('Shared workspace & reports'), msg('Team collaboration'), msg('Activity tracking'), msg('Workspace analytics')],
  },
  agency: {
    name: msg('Agency'), tagline: msg('For agencies'),
    capacity: [msg('Up to 5 workspaces'), msg('Up to 10 members each'), msg('Max 50 members')],
    features: [msg('Agency dashboard'), msg('Client management'), msg('Cross-workspace visibility'), msg('Agency reporting')],
  },
  enterprise: {
    name: msg('Enterprise'), tagline: msg('For organizations'),
    capacity: [msg('Up to 5 agencies'), msg('5 workspaces / agency'), msg('Max 250 members')],
    features: [msg('Enterprise dashboard & analytics'), msg('Executive visibility'), msg('Multi-agency oversight'), msg('Priority support')],
  },
};

// Order of the plan ladder (used for upgrade flows and pricing-page rendering).
export const PLAN_ORDER: Tier[] = ['free', 'pro', 'team', 'agency', 'enterprise'];

/** Total monthly base capacity (members) a plan implies, used for display. */
export const planMaxMembers = (cfg: PricingConfig, tier: Tier): number => {
  const p = cfg.plans[tier];
  if (p.maxMembers) return p.maxMembers;
  if (p.membersPerWorkspace) return p.membersPerWorkspace;
  return 1;
};
