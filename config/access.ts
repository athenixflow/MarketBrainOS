// MarketBrain OS — Access & Navigation Model (single source of truth)
//
// Centralizes subscription-tier ranking and feature visibility so the Sidebar, Dashboard
// quick-actions, and Settings all gate features identically. Previously these were scattered
// inline `profile?.tier === 'x'` checks (App.tsx Sidebar, Dashboard). Governing principle:
// ONE platform with progressive unlocks — a user only SEES what their plan/membership grants.

import { UserTier, UserProfile, UserMembership } from '../types';
import { msg } from '../i18n/core';

// Tier ladder (low → high). free/pro are personal; team/agency/enterprise add org containers.
export const TIER_ORDER: UserTier[] = ['free', 'pro', 'team', 'agency', 'enterprise'];

export const tierRank = (t?: UserTier | null): number => {
  const i = TIER_ORDER.indexOf((t ?? 'free') as UserTier);
  return i < 0 ? 0 : i;
};

/** True when `tier` is at least `min` on the ladder (e.g. tierAtLeast('agency','team')). */
export const tierAtLeast = (tier: UserTier | undefined | null, min: UserTier): boolean =>
  tierRank(tier) >= tierRank(min);

// Features whose visibility depends on plan/membership.
export type FeatureKey =
  | 'dashboard' | 'tools' | 'history' | 'reports'
  | 'teamWorkspace' | 'agencyHub' | 'enterpriseSuite'
  | 'billing' | 'settings' | 'support';

export interface AccessContext {
  profile?: UserProfile | null;
  memberships?: UserMembership[];
}

/**
 * True for every paying plan. The tool pages used to write this as `profile?.tier === 'pro'`,
 * which is false for Team, Agency and Enterprise - so the highest-paying customers had no export
 * buttons at all. `tier === 'pro'` must never be used as a "paid user" test again; the build
 * greps for it (scripts/access.test.ts).
 */
export const isPaidTier = (tier: UserTier | undefined | null): boolean => tierAtLeast(tier, 'pro');

/**
 * Can this user export (TXT/CSV/PDF)? Paid tier, or membership in any paid container - the same
 * tier-OR-membership rule canSeeFeature uses, so a workspace member on a personal Free plan is not
 * locked out of exporting the team's work.
 */
export const canExport = (ctx: AccessContext): boolean =>
  isPaidTier(ctx.profile?.tier) || (ctx.memberships ?? []).length > 0;

// Can the current user SEE this feature? Org features unlock by tier OR by membership in a
// container of that family (a user invited to a workspace can access it regardless of tier).
// Mirrors the spec's plan-visibility matrix: Team→teamWorkspace, Agency→+agencyHub,
// Enterprise→+enterpriseSuite. Core/account features are always visible to a signed-in user.
export const canSeeFeature = (key: FeatureKey, ctx: AccessContext): boolean => {
  const tier = ctx.profile?.tier;
  const memberships = ctx.memberships ?? [];
  switch (key) {
    case 'teamWorkspace':
      return tierAtLeast(tier, 'team') || memberships.some(m => m.family === 'workspace');
    case 'agencyHub':
      return tierAtLeast(tier, 'agency') || memberships.some(m => m.family === 'agency');
    case 'enterpriseSuite':
      return tierAtLeast(tier, 'enterprise') || memberships.some(m => m.family === 'enterprise');
    case 'dashboard':
    case 'tools':
    case 'history':
    case 'reports':
    case 'billing':
    case 'settings':
    case 'support':
      return true;
    default:
      return false;
  }
};

// The next tier a user would upgrade TO in order to unlock a locked org feature — drives the
// "Upgrade to X" cards shown in place of hidden nav links.
export const upgradeTargetFor = (key: FeatureKey): { tier: UserTier; label: string } | null => {
  switch (key) {
    case 'teamWorkspace':   return { tier: 'team', label: 'Team' };
    case 'agencyHub':       return { tier: 'agency', label: 'Agency' };
    case 'enterpriseSuite': return { tier: 'enterprise', label: 'Enterprise' };
    default: return null;
  }
};

// --- STRUCTURAL NAVIGATION MODEL ---
// The non-tool nav links, grouped. The Analysis-Tools section itself is rendered separately
// from NAV_SUITES (config/toolConfigs) since those are data-driven. Each link carries an
// optional `feature` gate consumed via canSeeFeature.
export interface NavLink {
  label: string;
  path: string;
  feature?: FeatureKey; // undefined → always visible to any signed-in user
  exact?: boolean;      // active-match uses exact equality (for '/')
}

export interface NavGroup {
  heading?: string;
  links: NavLink[];
}

// Labels are English source strings, marked with msg() and translated where shown: t(link.label).
export const NAV_CORE: NavGroup = {
  links: [
    { label: msg('Dashboard'), path: '/', feature: 'dashboard', exact: true },
    { label: msg('History'), path: '/history', feature: 'history' },
    { label: msg('Reports'), path: '/reports', feature: 'reports' },
  ],
};

export const NAV_COLLABORATION: NavGroup = {
  heading: msg('Collaboration'),
  links: [
    { label: msg('Team Workspace'), path: '/team', feature: 'teamWorkspace' },
    { label: msg('Agency Hub'), path: '/agency', feature: 'agencyHub' },
    { label: msg('Enterprise Suite'), path: '/enterprise', feature: 'enterpriseSuite' },
  ],
};

export const NAV_ACCOUNT: NavGroup = {
  heading: msg('Account'),
  links: [
    // In-app billing center (plan, balance, store, invoices). /pricing is the public marketing page and
    // dropped signed-in users out of the shell.
    { label: msg('Billing'), path: '/billing', feature: 'billing' },
    { label: msg('Settings'), path: '/settings', feature: 'settings' },
    { label: msg('Support'), path: '/support', feature: 'support' },
  ],
};

/** Visible links within a group for the given access context. */
export const visibleLinks = (group: NavGroup, ctx: AccessContext): NavLink[] =>
  group.links.filter(l => !l.feature || canSeeFeature(l.feature, ctx));

// ---------------------------------------------------------------------------------------------
// TOKEN AFFORDABILITY
// ---------------------------------------------------------------------------------------------

/** 'ok' to run; otherwise the reason, matching the usage modal's existing reasons. */
export type TokenVerdict = 'ok' | 'exhausted' | 'insufficient' | 'unavailable';

/**
 * Can this profile afford a run costing `cost`? One implementation for all five tool pages, which
 * previously each carried their own copy with the same two holes:
 *
 *  - `profile.tokens === 0` is a strict comparison, so an unhydrated profile (`tokens` still
 *    undefined) slipped straight through it. `undefined < cost` is also false, so the second guard
 *    missed it too, and the click reached the paid endpoint. Anything non-numeric now blocks.
 *  - the `< cost` check was gated on `tier === 'free'`, so ANY paying user holding less than the
 *    tool's cost round-tripped into a server 429 instead of being told up front. Cost applies to
 *    every tier; a pro account with 3 tokens cannot afford a 5-token run either.
 *
 * `profile.tokens` is the mirror of monthly + purchased that the server bills against, so this
 * reads the same number the backend will.
 */
export const checkTokenBalance = (profile: UserProfile | null | undefined, cost: number): TokenVerdict => {
  // No profile means the read failed (AuthContext creates the document on sign-in), so the honest
  // answer is "we don't know", with a retry - not "you've used your free tokens".
  if (!profile) return 'unavailable';
  const balance = Number(profile.tokens);
  // Covers undefined, null, NaN and a still-loading profile: never assume the user can pay.
  if (!Number.isFinite(balance) || balance <= 0) return 'exhausted';
  return balance < cost ? 'insufficient' : 'ok';
};
