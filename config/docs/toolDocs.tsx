// Tool guides — the exhaustive per-tool documentation.
// The nine generic analysis tools are derived directly from config/toolConfigs.ts so their field
// lists, token costs, estimated time, and connected-tool relationships always match the live app.
// The four bespoke tools (Angle Miner, Conversion Doctor, TestLab Pro, Workflow Pipeline) are
// hand-authored because their input surfaces are custom.

import { DocArticle, DocBlock, tpl, joined } from './types';
import { msg } from '../../i18n/core';
import {
  TOOL_CONFIG_LIST,
  getToolGuide,
  getToolMeta,
  UNIVERSAL_RESULT_SECTIONS,
  ToolConfig,
} from '../toolConfigs';
import { TOKEN_COSTS } from '../../types';

const CATEGORY = 'tools';

// --- Generic tool article generator -------------------------------------------------------------

const fieldRows = (tool: ToolConfig, advanced: boolean): string[][] =>
  tool.inputs
    .filter((f) => (advanced ? f.group === 'advanced' : f.group !== 'advanced'))
    .map((f) => {
      const name = f.primary ? tpl(msg('{label} (main input)'), { label: f.label }) : f.label;
      const what = f.description || f.placeholder || '—';
      const example = f.example || (f.options ? tpl(msg('Options: {options}'), { options: joined(f.options, ', ') }) : '—');
      return [name, what, example];
    });

const genericToolArticle = (tool: ToolConfig): DocArticle => {
  const guide = getToolGuide(tool);
  const cost = TOKEN_COSTS[tool.costKey];
  const essentialRows = fieldRows(tool, false);
  const advancedRows = fieldRows(tool, true);
  const connected = (tool.worksWith || [])
    .map((m) => getToolMeta(m))
    .filter((x): x is { label: string; slug: string } => !!x);

  const blocks: DocBlock[] = [
    { type: 'keyValue', pairs: [
      { label: msg('Suite'), value: tool.suite },
      { label: msg('Token cost'), value: tpl(cost === 1 ? msg('{n} token per run') : msg('{n} tokens per run'), { n: cost }) },
      { label: msg('Typical time'), value: guide.estimatedTime },
      { label: msg('Analysis type'), value: guide.analysisType },
    ] },

    { type: 'heading', id: 'overview', text: msg('Overview') },
    { type: 'paragraph', text: guide.purpose },
    { type: 'paragraph', text: tool.description || tool.subtitle },

    { type: 'heading', id: 'inputs', text: msg('Inputs, field by field') },
    { type: 'paragraph', text: tpl(msg('Fill the **essential fields** first — they are all you need for a solid result. The **{n} advanced fields** are optional context tucked under an "Advanced context (optional)" disclosure: the more you add, the deeper and more tailored the analysis. The main input must be **at least 20 characters** or the run is blocked with "Add more detail to the main input for a high-quality analysis."'), { n: tool.inputs.filter((f) => f.group === 'advanced').length }) },
    { type: 'table', caption: msg('Essential fields'), headers: [msg('Field'), msg('What to enter'), msg('Example')], rows: essentialRows },
    ...(advancedRows.length
      ? [{ type: 'table', caption: msg('Advanced context (optional)'), headers: [msg('Field'), msg('What to enter'), msg('Example')], rows: advancedRows } as DocBlock]
      : []),

    { type: 'heading', id: 'run', text: msg('How to run it') },
    { type: 'steps', items: [
      { title: tpl(msg('Open {name}'), { name: tool.navLabel }), text: tpl(msg('Find it in the sidebar under the {suite} suite, or from the dashboard.'), { suite: tool.suite }) },
      { title: msg('Fill the essential fields'), text: msg('Be specific — vague inputs produce vague intelligence. Watch the character counter on long fields.') },
      { title: msg('Add advanced context (optional)'), text: advancedRows.length ? msg('Expand "Advanced context (optional)" and add whatever you know — competitors, constraints, metrics.') : msg('This tool has no advanced fields; the essentials are enough.') },
      ...(connected.length ? [{ title: msg('Attach a prior analysis (optional)'), text: tpl(msg('Use "Add context from a prior analysis" to inject a saved {labels} result as extra context.'), { labels: joined(connected.map((c) => c.label), msg('sep| or ')) }) }] : []),
      { title: msg('Choose visibility (in a Team/Agency/Enterprise scope)'), text: msg('Pick "Shared with team" (default) or "Private to me".') },
      { title: tpl(msg('Click "{verb} ({n} Tokens)"'), { verb: tool.ctaVerb, n: cost }), text: tpl(cost === 1 ? msg('The run costs {n} token. It typically completes in {time}; the result saves automatically.') : msg('The run costs {n} tokens. It typically completes in {time}; the result saves automatically.'), { n: cost, time: guide.estimatedTime }) },
    ] },

    { type: 'heading', id: 'results', text: msg('Reading the results') },
    { type: 'paragraph', text: tool.scored
      ? msg('This is a **scored** analysis: the Executive Summary card shows an **Intelligence Grade (0–100)** on a radial gauge plus a short **verdict** badge, followed by the detailed sections as tabs.')
      : msg('This is a **strategic** analysis: the Executive Summary leads, followed by the detailed sections as tabs.') },
    { type: 'paragraph', text: msg('Every result follows the universal section contract, so you always know where to look:') },
    { type: 'list', items: guide.outcomes },
    { type: 'paragraph', text: msg('From the result you can **Rerun**, **Share** (copies formatted text), **Delete**, or export via **Copy / TXT / CSV**. **PDF export is a Pro-plan feature.** Everything you run is also kept in [History](/history).') },
  ];

  if (connected.length) {
    blocks.push(
      { type: 'heading', id: 'works-with', text: msg('Works well with') },
      { type: 'paragraph', text: msg('This tool is part of a connected ecosystem — chain it with:') },
      { type: 'list', items: connected.map((c) => tpl(msg('[{label}](/documentation/tools/{slug}) — run it first, then attach its saved result here for sharper output.'), { label: c.label, slug: c.slug })) },
    );
  }

  blocks.push(
    { type: 'heading', id: 'tips', text: msg('Tips for a better analysis') },
    { type: 'list', items: [
      msg('Write like you are briefing a sharp consultant: concrete numbers, real names, actual objections.'),
      msg('Fill advanced fields when you have the data — they measurably deepen the output.'),
      tool.scored ? msg('Treat the score as a directional signal, not a verdict — read the Weaknesses and Recommendations for the "why".') : msg('Skim the Executive Summary first, then dive into Recommendations and the Action Plan.'),
      connected.length ? msg('Chain tools: feed an earlier analysis in as context to compound the intelligence.') : msg('Re-run with tighter inputs if the first pass feels generic.'),
    ] },
  );

  return {
    id: tool.slug,
    categoryId: CATEGORY,
    title: tool.title,
    summary: tool.subtitle,
    keywords: [tool.navLabel, tool.suite, tool.module, guide.analysisType, 'analysis', 'tool'],
    blocks,
  };
};

export const genericToolArticles: DocArticle[] = TOOL_CONFIG_LIST.map(genericToolArticle);

// --- Bespoke tool articles (custom input surfaces) ----------------------------------------------

const angleMiner: DocArticle = {
  id: 'angle-miner',
  categoryId: CATEGORY,
  title: msg('Angle Miner'),
  summary: msg('Generate high-conversion psychological angles and marketing hooks from your product.'),
  keywords: ['angle', 'hook', 'psychology', 'prime', 'supporting', 'exploratory', 'copy'],
  blocks: [
    { type: 'keyValue', pairs: [
      { label: msg('Suite'), value: msg('Marketing Intelligence') },
      { label: msg('Token cost'), value: msg('3 tokens to generate') },
      { label: msg('Typical time'), value: msg('30–60 seconds') },
      { label: msg('Analysis type'), value: msg('Scored generation') },
    ] },
    { type: 'heading', id: 'overview', text: msg('Overview') },
    { type: 'paragraph', text: msg('Angle Miner extracts structured marketing angles from a product description using audience psychology. It classifies every angle into one of three families so you know how to use it:') },
    { type: 'list', items: [
      msg('**Prime** — high-probability angles that lead with your strongest, most direct value.'),
      msg('**Supporting** — trust- and logic-based angles that reinforce the prime message.'),
      msg('**Exploratory** — pattern-interrupt angles worth testing when you want a fresh hook.'),
    ] },
    { type: 'heading', id: 'inputs', text: msg('Inputs, field by field') },
    { type: 'paragraph', text: msg('The main input is your **Product / Offer Description** (multiline, **min 20 characters**). Add the essential context, then optionally the advanced fields.') },
    { type: 'table', caption: msg('Essential fields'), headers: [msg('Field'), msg('What to enter')], rows: [
      [msg('Product / Offer Description (main input)'), msg('What you sell, who it helps, and the core result it delivers.')],
      [msg('Industry'), msg('The sector you operate in — shapes language and norms.')],
      [msg('Target Audience'), msg('Who the angles should speak to.')],
      [msg('Goal'), msg('What you want the angles to drive (clicks, sign-ups, sales).')],
      [msg('Tone Profile'), msg('The voice the angles should carry.')],
    ] },
    { type: 'table', caption: msg('Advanced context (optional)'), headers: [msg('Field'), msg('What to enter')], rows: [
      [msg('Competitors'), msg('Who you are up against — sharpens differentiation.')],
      [msg('Buyer Objections'), msg('The doubts angles must defuse.')],
      [msg('Brand Voice'), msg('Any voice constraints to respect.')],
      [msg('Proof Points'), msg('Stats, results, or credibility markers to lean on.')],
      [msg('Price Point'), msg('Roughly what buyers pay — frames the promise.')],
    ] },
    { type: 'heading', id: 'run', text: msg('How to run it') },
    { type: 'steps', items: [
      { title: msg('Describe your product'), text: msg('Be concrete about the transformation and who it is for.') },
      { title: msg('Add context'), text: msg('Fill the essentials; expand advanced fields if you have competitors, objections, or proof.') },
      { title: msg('Generate (3 tokens)'), text: msg('Angle Miner returns a grouped set of Prime / Supporting / Exploratory angles, scored for probable impact.') },
    ] },
    { type: 'heading', id: 'results', text: msg('Reading & using the results') },
    { type: 'paragraph', text: msg('Use **Prime** angles for your headline and lead. Layer **Supporting** angles into body copy and objection-handling. Reserve **Exploratory** angles for A/B tests — then validate the winners in [TestLab Pro](/documentation/tools/test-lab) and audit the destination in [Conversion Doctor](/documentation/tools/conversion-doctor).') },
    { type: 'callout', tone: 'tip', title: msg('Chain it'), text: msg('Angle Miner → TestLab Pro → Conversion Doctor is the core creative-validation loop. Save each result so you can attach it as context downstream.') },
  ],
};

const conversionDoctor: DocArticle = {
  id: 'conversion-doctor',
  categoryId: CATEGORY,
  title: msg('Conversion Doctor'),
  summary: msg('Audit landing pages and funnels for conversion blockers and friction.'),
  keywords: ['landing page', 'funnel', 'conversion', 'audit', 'friction', 'cro'],
  blocks: [
    { type: 'keyValue', pairs: [
      { label: msg('Suite'), value: msg('Sales Intelligence') },
      { label: msg('Token cost'), value: msg('4 tokens per audit') },
      { label: msg('Typical time'), value: msg('30–60 seconds') },
      { label: msg('Analysis type'), value: msg('Scored analysis (0–100)') },
    ] },
    { type: 'heading', id: 'overview', text: msg('Overview') },
    { type: 'paragraph', text: msg('Conversion Doctor diagnoses a landing page or funnel step for conversion friction — messaging gaps, unclear value, weak calls-to-action, and journey blockers — and returns a prioritized fix list with a 0–100 score.') },
    { type: 'heading', id: 'inputs', text: msg('Inputs, field by field') },
    { type: 'paragraph', text: msg('The main input is **Page Source**: paste a URL starting with `https://` **or** the raw page copy (**min 20 characters**). **Target audience** and **conversion goal** are required as well — the audit is weighed against them, so it cannot run without them.') },
    { type: 'table', caption: msg('Fields'), headers: [msg('Field'), msg('What to enter')], rows: [
      [msg('Page Source (main input)'), msg('A public `https://` URL, or paste the page copy directly.')],
      [msg('Target Audience (required)'), msg('Who the page is meant to convert — "first-time visitors from cold Meta ads", not "everyone".')],
      [msg('Conversion Goal (required)'), msg('The single action the page should drive — start a trial, book a call, buy.')],
      [msg('Page Context'), msg('What kind of page it is — Landing Page, Homepage, Sales Page, or Funnel Step.')],
      [msg('Traffic Source (advanced)'), msg('Where visitors arrive from — sets expectations for intent and awareness.')],
    ] },
    { type: 'callout', tone: 'info', title: msg('Why those two are required'), text: msg('A page is not good or bad in the abstract. The same headline is strong for a warm list and weak for cold traffic, and copy that serves a trial signup can undermine a demo booking — so every blocker is judged against the audience and the goal you name. Where the page looks written for a different audience or a different action, that becomes the leading finding. Most AI page auditors never ask, which is why their output reads the same for every page.') },
    { type: 'callout', tone: 'tip', title: msg('When you give it a URL'), text: msg('The page is fetched and read before the audit runs, and the report is labelled with the URL that was actually read (after any redirects). If the page cannot be read — it is behind a login, returns an error, or renders its content with JavaScript after load — you get that reason and **no tokens are charged**. Paste the copy directly and run it again.') },
    { type: 'heading', id: 'results', text: msg('Reading the results') },
    { type: 'paragraph', text: msg('You get an **Intelligence Grade (0–100)**, a verdict, and sections covering the specific blockers and the recommended fixes in priority order. Work top-down: the highest-impact friction is surfaced first.') },
    { type: 'callout', tone: 'tip', title: msg('Chain it'), text: msg('Pair with [Messaging Analyzer](/documentation/tools/messaging-analyzer) to fix the words and [Offer Analyzer](/documentation/tools/offer-analyzer) to strengthen the deal behind the page.') },
  ],
};

const testLab: DocArticle = {
  id: 'test-lab',
  categoryId: CATEGORY,
  title: msg('TestLab Pro'),
  summary: msg('Compare ad variations and see which is strongest, before you launch.'),
  keywords: ['test', 'compare', 'ad', 'variant', 'ab test', 'headline', 'hook'],
  blocks: [
    { type: 'keyValue', pairs: [
      { label: msg('Suite'), value: msg('Extras') },
      { label: msg('Token cost'), value: msg('5 tokens per comparison') },
      { label: msg('Typical time'), value: msg('30–60 seconds') },
      { label: msg('Analysis type'), value: msg('Comparative review') },
    ] },
    { type: 'heading', id: 'overview', text: msg('Overview') },
    { type: 'paragraph', text: msg('TestLab Pro reads two to five variants of the same asset side by side, scores each on **persuasive strength** against conversion-copywriting principles, and names the strongest with its reasoning — so you can choose before spending a cent on media. The score is a judgement about the copy, not a forecast of what it will earn.') },
    { type: 'heading', id: 'inputs', text: msg('What to provide') },
    { type: 'list', items: [
      msg('The **variants** you want to compare — two or more headlines, hooks, or short ad copies.'),
      msg('The **context**: audience, platform/placement, and the goal of the ad.'),
      msg('Any **constraints** (character limits, offer, angle) so the review is grounded.'),
    ] },
    { type: 'heading', id: 'results', text: msg('Reading the results') },
    { type: 'paragraph', text: msg('Each variant gets a strength score and a short rationale. Ship the top variant, and feed the winning angle back into [Angle Miner](/documentation/tools/angle-miner) or forward into [Campaign Analyzer](/documentation/tools/campaign-analyzer).') },
    { type: 'callout', tone: 'tip', title: msg('Test more than two'), text: msg('Give it several distinct angles rather than minor word tweaks — the comparison is sharpest between genuinely different approaches.') },
  ],
};

const workflowPipeline: DocArticle = {
  id: 'workflow',
  categoryId: CATEGORY,
  title: msg('Workflow Pipeline'),
  summary: msg('Chain ideation, testing, and auditing into one guided campaign workflow.'),
  keywords: ['workflow', 'pipeline', 'guided', 'campaign', 'chain', 'end to end'],
  blocks: [
    { type: 'keyValue', pairs: [
      { label: msg('Suite'), value: msg('Extras') },
      { label: msg('Token cost'), value: msg('6 tokens for the guided run') },
      { label: msg('Typical time'), value: msg('1–2 minutes') },
      { label: msg('Analysis type'), value: msg('Guided multi-step pipeline') },
    ] },
    { type: 'heading', id: 'overview', text: msg('Overview') },
    { type: 'paragraph', text: msg('Workflow Pipeline strings the core creative loop into a single guided experience, so you go from a raw idea to launch-ready assets without hopping between tools.') },
    { type: 'heading', id: 'steps', text: msg('The six steps') },
    { type: 'steps', items: [
      { title: msg('Ideate'), text: msg('Capture the product, audience, and goal.') },
      { title: msg('Test angles'), text: msg('Generate and shortlist the strongest psychological angles.') },
      { title: msg('Test copies'), text: msg('Compare variants and pick the strongest.') },
      { title: msg('Audit the landing page'), text: msg('Diagnose the destination for conversion friction.') },
      { title: msg('Refine'), text: msg('Apply the fixes and tighten the messaging.') },
      { title: msg('Export assets'), text: msg('Take the launch-ready output into your channels.') },
    ] },
    { type: 'callout', tone: 'info', title: msg('When to use it'), text: msg('Reach for the pipeline when you are building a campaign from scratch. If you only need one step, run the individual tool instead — it is cheaper.') },
  ],
};


/**
 * The free public scorer. Documented under Tools because that is where somebody looks for
 * it, and flagged as the one thing here that needs no account — the docs are read by
 * people deciding whether to sign up as often as by people who already have.
 */
const landingPageScore: DocArticle = {
  id: 'landing-page-score',
  categoryId: CATEGORY,
  title: msg('Free landing page score'),
  summary: msg('Score any public page 0-100 with its three biggest blockers - no account, no tokens.'),
  keywords: ['free', 'no account', 'public', 'landing page', 'score', 'audit', 'try', 'demo', 'scorer'],
  blocks: [
    { type: 'keyValue', pairs: [
      { label: msg('Where'), value: msg('/tools/landing-page-score') },
      { label: msg('Token cost'), value: msg('None - it does not touch your balance') },
      { label: msg('Account'), value: msg('Not required') },
      { label: msg('Limit'), value: msg('3 pages per day, per network') },
    ] },
    { type: 'heading', id: 'what-it-does', text: msg('What it does') },
    { type: 'paragraph', text: msg('Paste a public URL and you get a 0-100 conversion score, a one-line verdict, and the three most costly blockers on the page. The page is fetched and read first, exactly as [Conversion Doctor](/documentation/tools/conversion-doctor) does it - the score describes the page, not the address.') },
    { type: 'heading', id: 'free-vs-full', text: msg('What is free, and what is not') },
    { type: 'paragraph', text: msg('The split is deliberate, and it is stated on the page rather than discovered after waiting:') },
    { type: 'table', headers: [msg('Free scorer'), msg('Conversion Doctor (free account)')], rows: [
      [msg('A 0-100 score and a one-line verdict'), msg('The same score, with the full reasoning')],
      [msg('The three biggest blockers'), msg('Every blocker found, ranked by impact')],
      ['-', msg('The specific fix for each one, and what to expect from it')],
      ['-', msg('Ready-to-paste rewrites of the highest-leverage copy')],
      ['-', msg('Saved to your history, exportable, shareable as a link')],
    ] },
    { type: 'callout', tone: 'info', title: msg('It is the same engine'), text: msg('The free scorer runs a faster model over the same fetched page, because it returns three findings rather than a full report. It is not a weaker demo of a better product - it is a smaller job.') },
    { type: 'heading', id: 'limits', text: msg('Limits, and why they exist') },
    { type: 'paragraph', text: msg('Three pages a day per network, and a cap on the total across everybody each day. Each run costs us a real model call on behalf of somebody with no account, so the limits are what keep it free rather than switched off. A page scored earlier the same day returns the stored answer immediately and does not count against your three.') },
    { type: 'callout', tone: 'tip', title: msg('If you hit the limit'), text: msg('A free account includes a token allowance and the full audit, which is more than the scorer gives you anyway.') },
    { type: 'heading', id: 'errors', text: msg('When a page cannot be read') },
    { type: 'paragraph', text: msg('You are told why rather than given a score for nothing: the page is behind a login, it returns an error, it blocks automated readers, or it renders its content with JavaScript after load. Pasting the copy into [Conversion Doctor](/documentation/tools/conversion-doctor) works in every one of those cases.') },
  ],
};

export const bespokeToolArticles: DocArticle[] = [angleMiner, conversionDoctor, testLab, workflowPipeline, landingPageScore];

// Overview article that opens the Tools category.
export const toolsOverviewArticle: DocArticle = {
  id: 'overview',
  categoryId: CATEGORY,
  title: msg('Analysis tools — overview'),
  summary: msg('How the 14 tools, the five suites, scores, and the universal result contract fit together.'),
  keywords: ['tools', 'suites', 'universal sections', 'score', 'verdict', 'ecosystem'],
  blocks: [
    { type: 'heading', id: 'suites', text: msg('Five suites, fourteen tools') },
    { type: 'paragraph', text: msg('Every analysis tool lives in one of five suites in the sidebar. Four tools are **bespoke** (custom experiences): Angle Miner, Conversion Doctor, TestLab Pro, and Workflow Pipeline. The other ten are **generic** analysis tools that share one consistent interface.') },
    { type: 'table', headers: [msg('Suite'), msg('Tools')], rows: [
      [msg('Marketing Intelligence'), msg('Angle Miner, Audience Intelligence, Market Intelligence, Competitor Analyzer, Messaging Analyzer, Content Strategy, Campaign Analyzer')],
      [msg('Sales Intelligence'), msg('Conversion Doctor, Offer Analyzer')],
      [msg('Business Strategy'), msg('Strategy Lab, Growth Analyzer')],
      [msg('Operations Intelligence'), msg('Workflow Analyzer')],
      [msg('Extras'), msg('TestLab Pro, Workflow Pipeline')],
    ] },
    { type: 'heading', id: 'contract', text: msg('The universal result contract') },
    { type: 'paragraph', text: msg('Every generic analysis returns the same structure, so you always know where to look. An Executive Summary leads, followed by these sections as tabs:') },
    { type: 'list', ordered: true, items: UNIVERSAL_RESULT_SECTIONS },
    { type: 'heading', id: 'scored', text: msg('Scored vs strategic') },
    { type: 'paragraph', text: msg('Some tools are **scored** — they add an Intelligence Grade (0–100) on a radial gauge and a short verdict badge (e.g. Messaging Analyzer, Campaign Analyzer, Offer Analyzer, Strategy Lab, Growth Analyzer, Conversion Doctor, TestLab Pro). Others are **strategic** — deep analysis without a single number (e.g. Audience Intelligence, Market Intelligence, Competitor Analyzer, Content Strategy, Workflow Analyzer).') },
    { type: 'heading', id: 'ecosystem', text: msg('The connected ecosystem') },
    { type: 'paragraph', text: msg('Tools compound. When a tool "works with" another, you can attach a saved result as context via **"Add context from a prior analysis"** — for example, run [Audience Intelligence](/documentation/tools/audience-intelligence) first, then feed it into [Messaging Analyzer](/documentation/tools/messaging-analyzer) or [Content Strategy](/documentation/tools/content-strategy). See [Chaining analyses](/documentation/tools/chaining).') },
    { type: 'callout', tone: 'info', title: msg('Token costs'), text: msg('Each run costs tokens (3–6 depending on the tool). See the full [token cost table](/documentation/reference/token-costs).') },
  ],
};

const resultsArticle: DocArticle = {
  id: 'results',
  categoryId: CATEGORY,
  title: msg('Reading & exporting results'),
  summary: msg('Scores, verdicts, the section tabs, and how to save, share, and export any analysis.'),
  keywords: ['result', 'export', 'csv', 'pdf', 'save', 'share', 'score', 'verdict'],
  blocks: [
    { type: 'heading', id: 'anatomy', text: msg('Anatomy of a result') },
    { type: 'paragraph', text: msg('Results open with an **Executive Summary** card. For scored tools it also shows the **Intelligence Grade (0–100)** on a radial gauge and a **verdict** badge. Below the summary, the detailed sections render as **tabs** — click through Key Findings, Strengths, Weaknesses, Opportunities, Risks, Recommendations, Action Plan, and Next Steps.') },
    { type: 'heading', id: 'saving', text: msg('Saving is automatic') },
    { type: 'paragraph', text: msg('Every successful analysis saves automatically — a green **Saved** check appears in the summary footer. Find everything again in [History](/history), and promote analyses into your [Reports](/reports) library.') },
    { type: 'heading', id: 'actions', text: msg('Actions & exports') },
    { type: 'table', headers: [msg('Action'), msg('What it does')], rows: [
      [msg('Rerun'), msg('Runs the same tool again (costs tokens again).')],
      [msg('Share'), msg('Copies a formatted text version to your clipboard.')],
      [msg('Delete'), msg('Removes the saved analysis.')],
      [msg('Copy'), msg('Copies the full formatted result.')],
      [msg('TXT'), msg('Downloads a plain-text report.')],
      [msg('CSV'), msg('Downloads a structured CSV (tool, summary, section, item, score, verdict).')],
      [msg('PDF'), msg('Downloads a PDF file of the report, on any device — **paid plans, and members of a team, agency or enterprise.**')],
    ] },
    { type: 'callout', tone: 'warning', title: msg('Minimum input'), text: msg('The main input must be at least 20 characters, or the run is blocked with "Add more detail to the main input for a high-quality analysis." Very long inputs are also rejected — consolidate if you hit the limit.') },
  ],
};

const chainingArticle: DocArticle = {
  id: 'chaining',
  categoryId: CATEGORY,
  title: msg('Chaining analyses (connected ecosystem)'),
  summary: msg('Feed a saved analysis into the next tool as context to compound the intelligence.'),
  keywords: ['chain', 'context', 'works with', 'connected', 'ecosystem', 'prior analysis'],
  blocks: [
    { type: 'heading', id: 'how', text: msg('How chaining works') },
    { type: 'paragraph', text: msg('Many tools accept context from a related, previously-saved analysis. When available, a **"Add context from a prior analysis (optional)"** dropdown appears above the run button, listing your saved results from compatible tools with their dates.') },
    { type: 'paragraph', text: msg('When you attach one, the tool injects that analysis\'s top sections and highlights into the new run — so the second analysis is grounded in the first instead of starting cold.') },
    { type: 'heading', id: 'recipes', text: msg('Useful chains') },
    { type: 'list', items: [
      msg('[Audience Intelligence](/documentation/tools/audience-intelligence) → [Messaging Analyzer](/documentation/tools/messaging-analyzer): write copy grounded in real personas.'),
      msg('[Market Intelligence](/documentation/tools/market-intelligence) + [Competitor Analyzer](/documentation/tools/competitor-analyzer) → [Strategy Lab](/documentation/tools/strategy-lab): pressure-test an idea with market context.'),
      msg('[Angle Miner](/documentation/tools/angle-miner) → [TestLab Pro](/documentation/tools/test-lab) → [Conversion Doctor](/documentation/tools/conversion-doctor): the creative-validation loop.'),
    ] },
    { type: 'callout', tone: 'tip', title: msg('Save first'), text: msg('Only saved analyses can be attached as context — and every analysis saves automatically, so just run the upstream tool first.') },
  ],
};

// All Tools-category articles, in reading order.
export const toolArticles: DocArticle[] = [
  toolsOverviewArticle,
  ...bespokeToolArticles,
  ...genericToolArticles,
  resultsArticle,
  chainingArticle,
];
