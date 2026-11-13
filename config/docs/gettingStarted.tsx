// Getting Started category — orientation for brand-new users.

import { DocArticle } from './types';
import { msg } from '../../i18n/core';

const whatIsIt: DocArticle = {
  id: 'what-is-marketbrain',
  categoryId: 'getting-started',
  title: msg('What is MarketBrain OS?'),
  summary: msg('The review step for marketing decisions — and what it deliberately is not.'),
  keywords: ['overview', 'definition', 'platform', 'intelligence', 'boundaries'],
  blocks: [
    { type: 'heading', id: 'definition', text: msg('Definition') },
    { type: 'paragraph', text: msg('MarketBrain OS is a **review step for marketing decisions**. You feed it the work — angles, copy, offers, landing pages, campaigns, strategies — and it returns a score, a diagnosis of what is weak, and concrete fixes ranked by impact. Think of it as a demanding reviewer who reads everything carefully and always has time: it tells you what is wrong with the work before you spend money on it, not what the campaign will earn.') },
    { type: 'paragraph', text: msg('It is a **connected intelligence suite**: 14 tools across five suites that share one result format and can feed into each other, so intelligence compounds instead of living in silos.') },
    { type: 'heading', id: 'not', text: msg('What it is NOT') },
    { type: 'list', items: [
      msg('It is **not** a generative content writer for blog posts or articles.'),
      msg('It is **not** a social-media scheduling or automation tool.'),
      msg('It is **not** a financial investment advisor or trading bot.'),
      msg('It does **not** execute media buys or write directly to ad networks — it is decision support, not an ad manager.'),
    ] },
    { type: 'callout', tone: 'info', title: msg('Who it is for'), text: msg('Founders, marketers, media buyers, agencies, and enterprise teams who want to validate and sharpen marketing decisions with AI before committing budget.') },
  ],
};

const coreConcepts: DocArticle = {
  id: 'core-concepts',
  categoryId: 'getting-started',
  title: msg('Core concepts'),
  summary: msg('The validation pipeline, scores and verdicts, tokens, scopes, and the connected suite.'),
  keywords: ['pipeline', 'score', 'verdict', 'token', 'scope', 'concepts'],
  blocks: [
    { type: 'heading', id: 'pipeline', text: msg('The validation pipeline') },
    { type: 'paragraph', text: msg('Every analysis moves through the same four phases:') },
    { type: 'steps', items: [
      { title: msg('Input'), text: msg('You provide raw product data, audience, copy, or an asset URL.') },
      { title: msg('Processing'), text: msg('The intelligence core analyzes your input against high-conversion patterns.') },
      { title: msg('Scoring'), text: msg('The system assigns probabilistic scores (0–100) where applicable.') },
      { title: msg('Output'), text: msg('You get actionable findings, rewrites, and diagnostics in a consistent format.') },
    ] },
    { type: 'heading', id: 'scores', text: msg('Scores & verdicts') },
    { type: 'paragraph', text: msg('Scored tools return an **Intelligence Grade (0–100)** and a short **verdict** badge. The score is a directional signal — the real value is in the Weaknesses, Recommendations, and Action Plan sections that explain the "why" and the "what next".') },
    { type: 'heading', id: 'tokens', text: msg('Tokens') },
    { type: 'paragraph', text: msg('Running a deep analysis costs **tokens**. You get a monthly allowance with your plan and can buy top-up packs that never expire. See [How tokens work](/documentation/billing/how-tokens-work).') },
    { type: 'heading', id: 'scopes', text: msg('Scopes & visibility') },
    { type: 'paragraph', text: msg('Work happens in a **scope** — Personal, a Team Workspace, an Agency client, or an Enterprise. Your active scope decides who can see an analysis and whose token wallet pays for it. See [Scopes & visibility](/documentation/organizations/scopes-visibility).') },
  ],
};

const account: DocArticle = {
  id: 'account-and-onboarding',
  categoryId: 'getting-started',
  title: msg('Account, sign-in & onboarding'),
  summary: msg('Create your account, sign in, and get oriented with the first-run walkthrough.'),
  keywords: ['sign up', 'sign in', 'google', 'oauth', 'onboarding', 'account'],
  blocks: [
    { type: 'heading', id: 'sign-up', text: msg('Creating your account') },
    { type: 'paragraph', text: msg('Sign up on the [auth page](/auth) with email and password, or continue with Google. New accounts start on the **Free** plan with a one-time token allowance so you can try the tools immediately.') },
    { type: 'heading', id: 'onboarding', text: msg('The first-run walkthrough') },
    { type: 'paragraph', text: msg('On your first login, a short onboarding overlay introduces the platform in five steps: welcome, the connected suite, how tokens work, where to find tools, and running your first analysis. You can skip it at any time, or jump straight into a recommended first tool.') },
    { type: 'callout', tone: 'tip', title: msg('Start here'), text: msg('The walkthrough recommends [Strategy Lab](/documentation/tools/strategy-lab) for your first run — it is a fast way to see the full result format.') },
  ],
};

const navigating: DocArticle = {
  id: 'navigating-the-app',
  categoryId: 'getting-started',
  title: msg('Navigating the app'),
  summary: msg('The sidebar suites, dashboard, History, Reports, the scope switcher, and your token badge.'),
  keywords: ['sidebar', 'navigation', 'dashboard', 'history', 'reports', 'scope switcher'],
  blocks: [
    { type: 'heading', id: 'sidebar', text: msg('The sidebar') },
    { type: 'paragraph', text: msg('The left sidebar is your map. It groups everything into: **Core** (Dashboard, History, Reports), the five **analysis-tool suites**, **Collaboration** (Team, Agency, Enterprise — shown when your plan or membership unlocks them), and **Account** (Billing, Settings, Support).') },
    { type: 'heading', id: 'dashboard', text: msg('The dashboard') },
    { type: 'paragraph', text: msg('Your home hub shows intelligence metrics, your most-used tools, recent activity, a recommended next tool, and quick-action tiles. It is the fastest way to jump back into work.') },
    { type: 'heading', id: 'history-reports', text: msg('History & Reports') },
    { type: 'paragraph', text: msg('[History](/history) keeps every analysis you run — searchable and filterable. [Reports](/reports) is your curated library of saved intelligence, scoped to where you are working.') },
    { type: 'heading', id: 'scope-switcher', text: msg('The scope switcher & token badge') },
    { type: 'paragraph', text: msg('The header scope switcher moves you between Personal and any team/agency/enterprise you belong to. The sidebar token badge always shows your remaining balance for the current cycle.') },
  ],
};

const firstAnalysis: DocArticle = {
  id: 'first-analysis',
  categoryId: 'getting-started',
  title: msg('Run your first analysis'),
  summary: msg('A complete end-to-end walkthrough, from opening a tool to reading the result.'),
  keywords: ['first analysis', 'walkthrough', 'tutorial', 'run', 'quickstart'],
  blocks: [
    { type: 'heading', id: 'walkthrough', text: msg('Step by step') },
    { type: 'steps', items: [
      { title: msg('Pick a tool'), text: msg('From the dashboard or sidebar, open [Strategy Lab](/documentation/tools/strategy-lab) (a good first run).') },
      { title: msg('Read the header'), text: msg('Each tool shows its purpose, expected outcomes, estimated time, and token cost before you start.') },
      { title: msg('Fill the essentials'), text: msg('Complete the main input (min 20 characters) and the essential context fields. Be specific.') },
      { title: msg('Add context (optional)'), text: msg('Expand advanced fields, or attach a prior saved analysis if the tool supports it.') },
      { title: msg('Run it'), text: msg('Click the CTA button — it shows the exact token cost. Results usually arrive in 30–60 seconds and save automatically.') },
      { title: msg('Read & act'), text: msg('Skim the Executive Summary, then work through Recommendations and the Action Plan. Export or share as needed.') },
    ] },
    { type: 'callout', tone: 'tip', title: msg('Next step'), text: msg('Once you have one analysis saved, try chaining it into another tool — see [Chaining analyses](/documentation/tools/chaining).') },
  ],
};

export const gettingStartedArticles: DocArticle[] = [
  whatIsIt, coreConcepts, account, navigating, firstAnalysis,
];
