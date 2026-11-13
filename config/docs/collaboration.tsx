// Collaboration & Organizations category — scopes, the three org hubs, and the role/permission model.

import { DocArticle } from './types';
import { msg } from '../../i18n/core';

const scopes: DocArticle = {
  id: 'scopes-visibility',
  categoryId: 'organizations',
  title: msg('Scopes & visibility'),
  summary: msg('How Personal, Team, Client, and Enterprise scopes decide who sees an analysis and who pays.'),
  keywords: ['scope', 'visibility', 'shared', 'private', 'personal', 'team', 'client', 'enterprise', 'wallet'],
  blocks: [
    { type: 'heading', id: 'what', text: msg('What a scope is') },
    { type: 'paragraph', text: msg('A **scope** is the context you are working in. It controls two things: **who can see** what you produce, and **whose token wallet pays** for a run. Switch scope from the header scope switcher.') },
    { type: 'table', headers: [msg('Scope'), msg('Who can see results'), msg('Who pays')], rows: [
      [msg('Personal'), msg('Only you'), msg('Your own wallet')],
      [msg('Team Workspace'), msg('Workspace members (if shared)'), msg('The workspace owner\'s wallet')],
      [msg('Agency client'), msg('Members assigned to that client'), msg('The agency owner\'s wallet')],
      [msg('Enterprise'), msg('Enterprise members'), msg('The enterprise owner\'s wallet')],
    ] },
    { type: 'heading', id: 'shared-private', text: msg('Shared vs private') },
    { type: 'paragraph', text: msg('When you run an analysis inside a Team/Agency/Enterprise scope, you choose per run: **"Shared with team"** (visible to the container\'s members — the default) or **"Private to me"** (only you can see it). This lets you keep drafts private while publishing finished intelligence to the group.') },
    { type: 'callout', tone: 'info', title: msg('Pooled billing'), text: msg('In org scopes the owner\'s wallet funds analyses, and per-container / per-member budgets can cap spend. See the hub guides below.') },
  ],
};

const team: DocArticle = {
  id: 'team-workspace',
  categoryId: 'organizations',
  title: msg('Team Workspace'),
  summary: msg('Shared analyses, members and roles, library, reports, analytics, activity, and seats.'),
  keywords: ['team', 'workspace', 'members', 'seats', 'shared library', 'collaboration'],
  blocks: [
    { type: 'heading', id: 'what', text: msg('What it is') },
    { type: 'paragraph', text: msg('A Team Workspace lets a group collaborate on shared analyses, reports, and intelligence in one place. Available on the **Team plan and above**: subscribe to Team on the [Pricing page](/pricing) first, then create the workspace.') },
    { type: 'heading', id: 'tabs', text: msg('The tabs') },
    { type: 'table', headers: [msg('Tab'), msg('What you do there')], rows: [
      [msg('Overview'), msg('Workspace stats and a snapshot of activity.')],
      [msg('Members'), msg('Invite members by email or create accounts for them, assign roles, tools and budgets, and manage seats.')],
      [msg('Library'), msg('Browse analyses shared with the workspace.')],
      [msg('Reports'), msg('Workspace-scoped reports.')],
      [msg('Analytics'), msg('Usage: analyses, reports, members, trends.')],
      [msg('Activity'), msg('A timeline of workspace events.')],
      [msg('Settings'), msg('Rename or archive the workspace (owner).')],
    ] },
    { type: 'heading', id: 'members', text: msg('Members & seats') },
    { type: 'paragraph', text: msg('Owners and admins add members in one of two ways. **Invite by email** sends an invitation link; the person signs in with their own account (email verified) and accepts, then you set their tools and budget from **Edit**. **Create account for them** provisions the member immediately with a role, a tool allowlist, a token budget, and a temporary password you pass on yourself (they can change it after first sign-in). Roles range from owner to viewer (see [Roles & permissions](/documentation/organizations/roles-permissions)). The base plan includes 10 seats — buy more at $4/mo each when you need them.') },
  ],
};

const agency: DocArticle = {
  id: 'agency-hub',
  categoryId: 'organizations',
  title: msg('Agency Hub'),
  summary: msg('Manage multiple clients with isolated workspaces, per-client and per-member budgets, and tool allowlists.'),
  keywords: ['agency', 'client', 'budget', 'allocation', 'member', 'allowlist', 'isolated'],
  blocks: [
    { type: 'heading', id: 'what', text: msg('What it is') },
    { type: 'paragraph', text: msg('The Agency Hub runs multiple clients from one account, each in an isolated workspace with its own analyses, reports, and budget. Available on the **Agency plan and above**.') },
    { type: 'heading', id: 'tabs', text: msg('The tabs') },
    { type: 'table', headers: [msg('Tab'), msg('What you do there')], rows: [
      [msg('Dashboard'), msg('A summary across all your clients.')],
      [msg('Clients'), msg('Add clients, set status, and assign members to them.')],
      [msg('Members'), msg('Manage your agency team, roles, tools, and budgets.')],
      [msg('Analytics'), msg('Cross-client metrics and member activity.')],
      [msg('Budgets'), msg('Allocate the agency token pool and manage capacity.')],
      [msg('Settings'), msg('Rename, transfer, or archive the agency.')],
    ] },
    { type: 'heading', id: 'budgets', text: msg('Budgets & allocation') },
    { type: 'paragraph', text: msg('The agency owner controls a shared token pool and can cap spend two ways: a **per-client budget** (each client gets a per-cycle allocation) and a **per-member budget** (each member gets an allowance from the pool). Either blocks independently when exhausted, with a clear message.') },
    { type: 'heading', id: 'members', text: msg('Members & tool allowlists') },
    { type: 'paragraph', text: msg('Add members by **inviting them by email** (they accept from their own account) or by **creating the account for them** with a temporary password. Either way each member has a **role**, a **set of tools they may use** (a per-member allowlist), and a **token budget** — set at creation, or from **Edit** once an invited member has joined. Members log in and only see and run the tools you enabled. Base capacity is up to 50 members and 5 client workspaces; both are expandable ($4/mo per seat, $25/mo per workspace).') },
    { type: 'callout', tone: 'info', title: msg('Assignment gates access'), text: msg('Non-owner members only see clients they are assigned to, keeping each client\'s data isolated.') },
  ],
};

const enterprise: DocArticle = {
  id: 'enterprise-suite',
  categoryId: 'organizations',
  title: msg('Enterprise Suite'),
  summary: msg('Org-wide executive intelligence, AI briefings, structure, linked containers, and agency allocation.'),
  keywords: ['enterprise', 'executive', 'briefing', 'department', 'brand', 'aggregation', 'forecast'],
  blocks: [
    { type: 'heading', id: 'what', text: msg('What it is') },
    { type: 'paragraph', text: msg('The Enterprise Suite gives executives intelligence across the entire organization — health, risks, opportunities, forecasts, and AI-generated briefings that aggregate over your linked teams and agencies. Available on the **Enterprise plan**.') },
    { type: 'heading', id: 'tabs', text: msg('The tabs') },
    { type: 'table', headers: [msg('Tab'), msg('What you do there')], rows: [
      [msg('Dashboard'), msg('Org health score and an analytics snapshot.')],
      [msg('Intelligence'), msg('The latest executive briefing and forecasts.')],
      [msg('Performance'), msg('Department and brand breakdowns and trends.')],
      [msg('Briefings'), msg('AI-generated executive briefings — wins, risks, opportunities, recommendations.')],
      [msg('Structure'), msg('Create departments and brands, and link containers to them.')],
      [msg('Members'), msg('Manage executive members and buy member/agency capacity.')],
      [msg('Settings'), msg('Choose which teams/agencies are aggregated; transfer or archive.')],
    ] },
    { type: 'heading', id: 'aggregation', text: msg('Linked containers & allocation') },
    { type: 'paragraph', text: msg('In Settings you pick which workspaces and agencies the analytics engine aggregates over. The enterprise owner can also allocate the enterprise token pool down to linked agencies, giving each a per-cycle cap. Base capacity is up to 5 agencies and 250 members, both expandable ($99/mo per agency, $4/mo per seat).') },
  ],
};

const roles: DocArticle = {
  id: 'roles-permissions',
  categoryId: 'organizations',
  title: msg('Roles & permissions'),
  summary: msg('Every workspace, agency, and enterprise role and what it can do.'),
  keywords: ['role', 'permission', 'owner', 'admin', 'director', 'manager', 'analyst', 'viewer', 'access'],
  blocks: [
    { type: 'heading', id: 'workspace', text: msg('Team Workspace roles') },
    { type: 'table', headers: [msg('Role'), msg('Can do')], rows: [
      [msg('Owner'), msg('Everything: invite or create members, manage roles, transfer, archive.')],
      [msg('Admin'), msg('Invite or create members, manage roles and settings; run analyses.')],
      [msg('Manager'), msg('Create and manage shared analyses and reports; cannot add members.')],
      [msg('Analyst'), msg('Run analyses and view shared results.')],
      [msg('Viewer'), msg('Read-only access to analyses and reports.')],
    ] },
    { type: 'heading', id: 'agency', text: msg('Agency roles') },
    { type: 'table', headers: [msg('Role'), msg('Can do')], rows: [
      [msg('Agency Owner'), msg('Full control: clients, members, budgets, settings, transfer.')],
      [msg('Agency Director'), msg('Manage clients, members, and budgets (not ownership transfer).')],
      [msg('Account Manager'), msg('Manage assigned clients and run analyses for them.')],
      [msg('Strategist'), msg('Run analyses in assigned clients.')],
      [msg('Analyst'), msg('Support role; view analyses.')],
      [msg('Viewer'), msg('Read-only.')],
    ] },
    { type: 'heading', id: 'enterprise', text: msg('Enterprise roles') },
    { type: 'table', headers: [msg('Role'), msg('Can do')], rows: [
      [msg('Enterprise Owner'), msg('Full control: link agencies/teams, transfer ownership.')],
      [msg('Executive Admin'), msg('Manage members and settings; generate briefings.')],
      [msg('Department Director'), msg('Oversee department analytics; manage linked containers.')],
      [msg('Department Manager'), msg('Run analyses within departments.')],
      [msg('Executive Viewer'), msg('Read-only executive dashboards.')],
    ] },
    { type: 'callout', tone: 'info', title: msg('Platform admins are separate'), text: msg('The internal super_admin / ops_admin roles govern the Control Center, not customer containers. See [Admin — Control Center](/documentation/admin/overview).') },
  ],
};

export const organizationsArticles: DocArticle[] = [
  scopes, team, agency, enterprise, roles,
];
