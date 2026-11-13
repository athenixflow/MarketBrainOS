// Admin — Control Center category. Audience: platform administrators (super_admin / ops_admin).

import { DocArticle } from './types';
import { msg } from '../../i18n/core';

const overview: DocArticle = {
  id: 'overview',
  categoryId: 'admin',
  title: msg('Control Center overview'),
  summary: msg('The admin portal, its section groups, and how to reach it.'),
  keywords: ['admin', 'control center', 'portal', 'governance', 'super admin', 'ops admin'],
  blocks: [
    { type: 'heading', id: 'what', text: msg('What the Control Center is') },
    { type: 'paragraph', text: msg('The Control Center (`/admin`) is the platform governance console for administrators — monitoring, user and financial management, organizations, and immutable audit ledgers. It is only visible to accounts with an admin role, via the "Admin Control" button in the sidebar.') },
    { type: 'heading', id: 'groups', text: msg('Section groups') },
    { type: 'table', headers: [msg('Group'), msg('Sections')], rows: [
      [msg('Overview'), msg('System dashboard and key metrics.')],
      [msg('People & Plans'), msg('Users, Subscriptions, Tokens.')],
      [msg('Operations'), msg('Analyses, Tools, AI Operations, Platform Health, Feature Flags.')],
      [msg('Organizations'), msg('Workspaces, Agencies, Enterprise.')],
      [msg('Business'), msg('Pricing & Plans, Revenue, Transactions, Refunds, Reports.')],
      [msg('Trust & Safety'), msg('Audit Logs, Security.')],
      [msg('System'), msg('Notifications, Support, Content, Settings.')],
    ] },
    { type: 'callout', tone: 'warning', title: msg('Restricted'), text: msg('Admin sections are gated by capability. Regular users never see the Control Center.') },
  ],
};

const roles: DocArticle = {
  id: 'admin-roles',
  categoryId: 'admin',
  title: msg('Admin roles & capabilities'),
  summary: msg('Super_admin vs ops_admin — what each internal role can and cannot do.'),
  keywords: ['super admin', 'ops admin', 'capability', 'permission', 'refund', 'security override'],
  blocks: [
    { type: 'heading', id: 'two-roles', text: msg('Two admin roles') },
    { type: 'paragraph', text: msg('The platform has two internal admin roles, separate from customer container roles:') },
    { type: 'table', headers: [msg('Role'), msg('Scope of control')], rows: [
      [msg('super_admin'), msg('Everything: user & financial management, refunds/approvals, destructive actions, security overrides, and system configuration (including the runtime Pricing editor).')],
      [msg('ops_admin'), msg('Broad operational control — users, tokens, analyses, tools, content, support — but NOT financial approvals (refunds), destructive deletes, or security overrides.')],
    ] },
    { type: 'heading', id: 'pricing', text: msg('Runtime pricing control') },
    { type: 'paragraph', text: msg('Super admins can edit plan prices, token allowances, org limits, expansion costs, token packs, and per-tool costs at runtime from **Pricing & Plans** — changes apply platform-wide without a redeploy.') },
    { type: 'callout', tone: 'info', title: msg('Audited'), text: msg('Sensitive admin actions are recorded in the audit ledger under Trust & Safety.') },
  ],
};

export const adminArticles: DocArticle[] = [overview, roles];
