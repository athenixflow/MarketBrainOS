// Reference category — quick-lookup material: token costs, glossary, boundaries, limits, support.

import { DocArticle } from './types';
import { msg } from '../../i18n/core';

const tokenCosts: DocArticle = {
  id: 'token-costs',
  categoryId: 'reference',
  title: msg('Token cost table'),
  summary: msg('The exact token cost of every analysis tool, at a glance.'),
  keywords: ['cost', 'token', 'price', 'table', 'reference'],
  blocks: [
    { type: 'heading', id: 'table', text: msg('Cost per run') },
    { type: 'table', headers: [msg('Tool'), msg('Suite'), msg('Tokens')], align: ['left', 'left', 'right'], rows: [
      [msg('Angle Miner'), msg('Marketing Intelligence'), '3'],
      [msg('Messaging Analyzer'), msg('Marketing Intelligence'), '3'],
      [msg('Audience Intelligence'), msg('Marketing Intelligence'), '4'],
      [msg('Market Intelligence'), msg('Marketing Intelligence'), '5'],
      [msg('Competitor Analyzer'), msg('Marketing Intelligence'), '4'],
      [msg('Content Strategy'), msg('Marketing Intelligence'), '4'],
      [msg('Campaign Analyzer'), msg('Marketing Intelligence'), '4'],
      [msg('Conversion Doctor'), msg('Sales Intelligence'), '4'],
      [msg('Offer Analyzer'), msg('Sales Intelligence'), '4'],
      [msg('Strategy Lab'), msg('Business Strategy'), '5'],
      [msg('Growth Analyzer'), msg('Business Strategy'), '5'],
      [msg('Workflow Analyzer'), msg('Operations Intelligence'), '5'],
      [msg('TestLab Pro'), msg('Extras'), '5'],
      [msg('Workflow Pipeline'), msg('Extras'), '6'],
    ] },
    { type: 'callout', tone: 'info', title: msg('Failed runs are free'), text: msg('If an analysis fails, the tokens are refunded automatically to the exact buckets they came from.') },
  ],
};

const glossary: DocArticle = {
  id: 'glossary',
  categoryId: 'reference',
  title: msg('Glossary'),
  summary: msg('Plain definitions for the terms used across MarketBrain OS.'),
  keywords: ['glossary', 'definitions', 'terms', 'vocabulary'],
  blocks: [
    { type: 'heading', id: 'terms', text: msg('Key terms') },
    { type: 'table', headers: [msg('Term'), msg('Meaning')], rows: [
      [msg('Intelligence Grade (score)'), msg('A 0–100 rating a scored tool assigns to your asset — a directional signal, not a verdict.')],
      [msg('Verdict'), msg('A short decision-label badge summarizing a scored result.')],
      [msg('Monthly tokens'), msg('Plan-included tokens that reset each billing cycle.')],
      [msg('Purchased tokens'), msg('Top-up tokens bought in packs; they never expire.')],
      [msg('Scope'), msg('The context you work in (Personal / Team / Client / Enterprise) — sets visibility and who pays.')],
      [msg('Container'), msg('A Team Workspace, Agency, or Enterprise — the org units that hold members and analyses.')],
      [msg('Allocation'), msg('A per-cycle token cap set on a client, member, or agency out of a shared pool.')],
      [msg('Expansion'), msg('A paid add-on that raises a capacity limit (seats, workspaces, agencies).')],
      [msg('Universal sections'), msg('The fixed set of result sections every generic analysis returns.')],
    ] },
  ],
};

const boundaries: DocArticle = {
  id: 'limits-boundaries',
  categoryId: 'reference',
  title: msg('Limits & boundaries'),
  summary: msg('Input limits, what the platform will not do, and other operating boundaries.'),
  keywords: ['limit', 'boundary', 'input', 'minimum', 'maximum', 'constraints'],
  blocks: [
    { type: 'heading', id: 'input', text: msg('Input limits') },
    { type: 'list', items: [
      msg('The main input of any tool must be **at least 20 characters** — shorter inputs are blocked for quality.'),
      msg('Very long inputs are rejected with "Input is too long. Please consolidate." Long fields show a live character counter.'),
    ] },
    { type: 'heading', id: 'not', text: msg('Platform boundaries') },
    { type: 'list', items: [
      msg('Not a generative long-form content writer.'),
      msg('Not a scheduling or automation tool.'),
      msg('Not a financial/investment advisor.'),
      msg('Does not execute media buys or write to ad networks.'),
    ] },
    { type: 'callout', tone: 'info', title: msg('Decision support'), text: msg('MarketBrain OS is standalone decision support — it informs your marketing choices; it does not act on external platforms for you.') },
  ],
};

const support: DocArticle = {
  id: 'support-contact',
  categoryId: 'reference',
  title: msg('Support & contact'),
  summary: msg('Where to get help — docs, FAQ, and how to reach the team.'),
  keywords: ['support', 'contact', 'help', 'email', 'faq'],
  blocks: [
    { type: 'heading', id: 'channels', text: msg('Getting help') },
    { type: 'paragraph', text: msg('Start with these docs or the [FAQ](/faq) for quick answers on plans, tokens, and analyses. The in-app [Support page](/support) links to both.') },
    { type: 'heading', id: 'email', text: msg('Email the team') },
    { type: 'paragraph', text: msg('Still stuck? Email **support@marketbrainos.app** with your account email and a description of what you are trying to do, and the team will help.') },
  ],
};

export const referenceArticles: DocArticle[] = [tokenCosts, glossary, boundaries, support];
