import { TOKEN_COSTS } from '../types';
import { msg } from '../i18n/core';

// Canonical universal result sections (PRD §23 / V1 Tool Architecture).
// `summary` on ToolAnalysisResult carries the Executive Summary; these eight
// follow it in this exact order for every generic analysis tool.
export const UNIVERSAL_RESULT_SECTIONS = [
  msg('Key Findings'),
  msg('Strengths'),
  msg('Weaknesses'),
  msg('Opportunities'),
  msg('Risks'),
  msg('Recommendations'),
  msg('Action Plan'),
  msg('Next Steps'),
];

// Suites group tools in the sidebar and dashboard (V1 Tool Architecture).
export type Suite =
  | 'Marketing Intelligence'
  | 'Sales Intelligence'
  | 'Business Strategy'
  | 'Operations Intelligence'
  | 'Extras';

export const SUITE_ORDER: Suite[] = [
  msg('Marketing Intelligence'),
  msg('Sales Intelligence'),
  msg('Business Strategy'),
  msg('Operations Intelligence'),
  msg('Extras'),
];

export interface ToolInputField {
  key: string;
  label: string;
  placeholder: string;
  multiline?: boolean;
  options?: string[];   // when present, render a single-select button group
  primary?: boolean;    // the field used for the min-length quality check
  // Guided-experience extras (all optional — the UI degrades gracefully when absent).
  description?: string; // helper text under the field
  example?: string;     // a concrete example value
  maxLength?: number;   // for the character counter (defaults to MAX_INPUT_CHARS)
  // Institutional-grade forms: fields tagged `advanced` are optional context, collected under a
  // collapsible "Advanced context (optional)" disclosure so essentials stay front-and-center.
  group?: 'essential' | 'advanced';  // default 'essential'
  optional?: boolean;                // purely cosmetic — adds an "(optional)" hint to the label
}

export interface ToolConfig {
  slug: string;                 // route path (without leading slash)
  navLabel: string;             // sidebar label
  title: string;                // page header title
  subtitle: string;             // page header subtitle
  module: string;               // server module key (selects the prompt)
  costKey: keyof typeof TOKEN_COSTS;
  scored: boolean;              // shows IntelligenceIndicator + verdict
  ctaVerb: string;              // e.g. "Evaluate", "Analyze"
  suite: Suite;                 // sidebar / dashboard grouping
  worksWith: string[];          // module keys whose saved results can be injected as context
  inputs: ToolInputField[];
  // Guided-experience metadata (optional — getToolGuide derives sensible defaults).
  purpose?: string;             // one-line purpose shown in the header
  description?: string;         // longer description
  expectedOutcomes?: string[];  // the deliverables this analysis produces
  estimatedTime?: string;       // e.g. "30–60 seconds"
}

// Derives the guided-experience content for a tool, falling back to sensible defaults so every
// tool gets a header purpose, an "expected outcome" list, and an estimated time without bespoke
// copy. Generic tools emit the universal result contract, so that IS the deliverable list.
export const getToolGuide = (c: ToolConfig): {
  purpose: string; description: string; estimatedTime: string; outcomes: string[]; analysisType: string;
} => {
  const scoredLead = c.scored ? [msg('Intelligence Grade (0–100)')] : [];
  return {
    purpose: c.purpose || c.subtitle,
    description: c.description || c.subtitle,
    estimatedTime: c.estimatedTime || msg('30–60 seconds'),
    outcomes: c.expectedOutcomes || [...scoredLead, ...UNIVERSAL_RESULT_SECTIONS],
    analysisType: c.scored ? msg('Scored analysis') : msg('Strategic analysis'),
  };
};

// The ten generic analysis tools. Every one emits the universal result contract;
// `worksWith` encodes the connected-ecosystem relationships from the V1 doc.
export const TOOL_CONFIGS: Record<string, ToolConfig> = {
  audienceIntelligence: {
    slug: 'audience-intelligence',
    navLabel: msg('Audience Intelligence'),
    title: msg('Audience Intelligence'),
    subtitle: msg('What does your audience really want? Map personas, pain points, and buying motivations.'),
    module: 'AudienceIntel_Analyze',
    costKey: 'AudienceIntel',
    scored: false,
    ctaVerb: msg('Analyze Audience'),
    suite: 'Marketing Intelligence',
    purpose: msg('Understand what your audience really wants — personas, pain points, and buying motivations.'),
    estimatedTime: msg('30–60 seconds'),
    worksWith: [],
    inputs: [
      { key: 'audience', label: msg('Audience Description'), placeholder: msg('Describe your target audience in detail...'), multiline: true, primary: true, description: msg('Who they are, what they struggle with, and how they currently solve it. The more specific you are, the sharper the personas.'), example: msg('Busy founders of 5–20 person SaaS teams who struggle to keep marketing consistent.') },
      { key: 'product', label: msg('Product'), placeholder: msg('What are you selling?'), description: msg('The product or service this audience would buy from you.'), example: msg('A done-for-you content marketing subscription.') },
      { key: 'industry', label: msg('Industry'), placeholder: msg('e.g. Fitness, Fintech'), description: msg('The sector your audience operates in — shapes their norms and language.'), example: msg('B2B SaaS, DTC fitness, professional services.') },
      { key: 'businessType', label: msg('Business Type'), placeholder: msg('e.g. B2B SaaS, E-commerce'), description: msg('Your business model — affects how this audience evaluates and buys.'), example: msg('B2B SaaS, E-commerce, Agency, Coaching.') },
      { key: 'geography', label: msg('Geography / Region'), placeholder: msg('e.g. US + UK'), group: 'advanced', description: msg('Where these customers are — shapes culture, channels, and pricing.'), example: msg('United States & UK, English-speaking.') },
      { key: 'pricePoint', label: msg('Price Point'), placeholder: msg('e.g. $49/mo'), group: 'advanced', description: msg('Roughly what they pay — drives expectations and objections.'), example: msg('$49/mo, or $2k one-time.') },
      { key: 'currentCustomers', label: msg('Current Customers'), placeholder: msg('Describe who already buys, if anyone...'), multiline: true, group: 'advanced', description: msg('Who buys today and what they have in common — grounds the personas in reality.'), example: msg('Mostly agency owners who found us through referrals.') },
      { key: 'objections', label: msg('Known Objections'), placeholder: msg('Why do prospects hesitate or say no?'), multiline: true, group: 'advanced', description: msg('The doubts and blockers that stop people from buying.'), example: msg('“Too expensive”, “We already use X”, “No time to switch”.') },
      { key: 'channels', label: msg('Where They Spend Time'), placeholder: msg('Platforms / communities'), group: 'advanced', description: msg('Where this audience can actually be reached.'), example: msg('LinkedIn, niche Slack groups, YouTube.') },
      { key: 'goal', label: msg('Your Goal'), placeholder: msg('What will you do with these insights?'), group: 'advanced', description: msg('The decision or asset this analysis should inform.'), example: msg('Write a landing page that converts cold traffic.') },
    ],
  },

  marketIntelligence: {
    slug: 'market-intelligence',
    navLabel: msg('Market Intelligence'),
    title: msg('Market Intelligence'),
    subtitle: msg('Where are the best opportunities in this market? Surface trends, gaps, and threats.'),
    module: 'MarketIntel_Analyze',
    costKey: 'MarketIntel',
    scored: false,
    ctaVerb: msg('Analyze Market'),
    suite: 'Marketing Intelligence',
    worksWith: [],
    inputs: [
      { key: 'market', label: msg('Market / Industry'), placeholder: msg('Describe the market you operate in...'), multiline: true, primary: true, description: msg('The market, its size and maturity, key trends, and where you play within it.'), example: msg('Mid-market HR software in North America — growing but crowded with legacy incumbents.') },
      { key: 'businessModel', label: msg('Business Model'), placeholder: msg('e.g. Subscription, Marketplace'), description: msg('How you make (or plan to make) money in this market.'), example: msg('Subscription, Marketplace, Usage-based, One-time.') },
      { key: 'targetSegment', label: msg('Target Segment'), placeholder: msg('Which segment are you targeting?'), description: msg('The specific slice of the market you focus on.'), example: msg('HR teams at 100–500 employee tech companies.') },
      { key: 'geography', label: msg('Geography / Region'), placeholder: msg('e.g. North America'), group: 'advanced', description: msg('The geographies in scope — markets differ by region.'), example: msg('North America now, EU within a year.') },
      { key: 'companyStage', label: msg('Your Stage'), placeholder: msg('e.g. $20k MRR, Series A'), group: 'advanced', description: msg('Where your company is today — frames what opportunities are realistic.'), example: msg('Pre-revenue, $20k MRR, or Series A.') },
      { key: 'competitors', label: msg('Key Players / Competitors'), placeholder: msg('The main companies shaping this market...'), multiline: true, group: 'advanced', description: msg('Who currently dominates or disrupts this market.'), example: msg('Incumbent A (legacy), Startup B (fast-growing).') },
      { key: 'timeframe', label: msg('Time Horizon'), placeholder: msg('e.g. Next 12 months'), group: 'advanced', description: msg('The planning window for acting on opportunities.'), example: msg('Next 12 months.') },
      { key: 'budget', label: msg('Budget / Resources'), placeholder: msg('e.g. $5k/mo, 2-person team'), group: 'advanced', description: msg('Roughly what you can invest to capture opportunities.'), example: msg('$5k/mo marketing budget, 2-person team.') },
      { key: 'constraints', label: msg('Regulatory / Constraints'), placeholder: msg('Rules or limits shaping this market'), multiline: true, group: 'advanced', description: msg('Compliance, regulation, or structural limits to respect.'), example: msg('HIPAA; data-residency requirements.') },
    ],
  },

  competitorAnalyzer: {
    slug: 'competitor-analyzer',
    navLabel: msg('Competitor Analyzer'),
    title: msg('Competitor Analyzer'),
    subtitle: msg('How do you compare to competitors? Find advantages and differentiation opportunities.'),
    module: 'Competitor_Analyze',
    costKey: 'Competitor',
    scored: false,
    ctaVerb: msg('Analyze Competitors'),
    suite: 'Marketing Intelligence',
    worksWith: [],
    inputs: [
      { key: 'competitors', label: msg('Competitor Information'), placeholder: msg('List and describe your main competitors...'), multiline: true, primary: true, description: msg('List your main competitors with a line on each — what they offer, their pricing, and how they position.'), example: msg('Asana (broad PM), Monday (visual workflows), ClickUp (all-in-one, low price).') },
      { key: 'business', label: msg('Your Business'), placeholder: msg('Describe your own business / positioning'), description: msg('Your own offering and how you position against these competitors.'), example: msg('A lightweight project tool built specifically for design agencies.') },
      { key: 'industry', label: msg('Industry'), placeholder: msg('e.g. Project management software'), description: msg('The category you all compete in.'), example: msg('Project management software.') },
      { key: 'yourPricing', label: msg('Your Pricing'), placeholder: msg('e.g. $99/mo'), group: 'advanced', description: msg('Your price relative to theirs — central to positioning.'), example: msg('$99/mo vs their $149/mo.') },
      { key: 'yourStrengths', label: msg('Your Strengths'), placeholder: msg('Where you genuinely beat them today...'), multiline: true, group: 'advanced', description: msg('The areas where you already win.'), example: msg('Faster onboarding, better support, niche focus.') },
      { key: 'differentiators', label: msg('Your Differentiators'), placeholder: msg('What only you offer...'), multiline: true, group: 'advanced', description: msg('The capabilities or angles unique to you.'), example: msg('The only tool with native X integration.') },
      { key: 'targetCustomer', label: msg('Target Customer'), placeholder: msg('Who you’re both fighting to win'), group: 'advanced', description: msg('The customer you compete over — sharpens the comparison.'), example: msg('Design agencies, 5–50 staff.') },
      { key: 'competitorMarketing', label: msg('How They Market'), placeholder: msg('Where/how competitors acquire customers...'), multiline: true, group: 'advanced', description: msg('Competitors’ go-to-market and channels.'), example: msg('Heavy SEO + paid search; large affiliate program.') },
      { key: 'geography', label: msg('Geography / Region'), placeholder: msg('e.g. US-focused'), group: 'advanced', description: msg('The geographies where you compete.'), example: msg('US-focused; they’re global.') },
    ],
  },

  messagingAnalyzer: {
    slug: 'messaging-analyzer',
    navLabel: msg('Messaging Analyzer'),
    title: msg('Messaging Analyzer'),
    subtitle: msg('Does this messaging persuade effectively? Score clarity, persuasion, and trust.'),
    module: 'Messaging_Analyze',
    costKey: 'Messaging',
    scored: true,
    ctaVerb: msg('Analyze Messaging'),
    suite: 'Marketing Intelligence',
    worksWith: ['AudienceIntel_Analyze'],
    inputs: [
      { key: 'copyType', label: msg('Copy Type'), placeholder: '', options: [msg('Sales Copy'), msg('Ad Copy'), msg('Landing Page'), msg('Email')], description: msg('The format of the copy — sets the benchmarks used to score it.') },
      { key: 'copy', label: msg('Copy / Messaging'), placeholder: msg('Paste the copy you want analyzed...'), multiline: true, primary: true, description: msg('Paste the full copy exactly as written — headline, body, and call-to-action.'), example: msg('Your landing page headline + subhead + 3 benefit bullets + button text.') },
      { key: 'audience', label: msg('Target Audience'), placeholder: msg('Who is this written for?'), description: msg('Who the copy is meant to persuade.'), example: msg('First-time SaaS founders comparing analytics tools.') },
      { key: 'goal', label: msg('Goal of This Copy'), placeholder: msg('The one action you want'), group: 'advanced', description: msg('The single action the reader should take.'), example: msg('Book a demo.') },
      { key: 'stage', label: msg('Funnel Stage'), placeholder: msg('e.g. cold traffic, problem-aware'), group: 'advanced', description: msg('How aware/warm the reader is — changes what must be said.'), example: msg('Cold ad traffic; problem-aware.') },
      { key: 'product', label: msg('Product / Offer'), placeholder: msg('What’s being sold here'), group: 'advanced', description: msg('The product or offer behind the copy.'), example: msg('A $29/mo analytics tool.') },
      { key: 'brandVoice', label: msg('Brand Voice'), placeholder: msg('e.g. confident, plain-spoken'), group: 'advanced', description: msg('The tone the copy should match.'), example: msg('Confident, plain-spoken, a little playful.') },
      { key: 'objections', label: msg('Objections to Overcome'), placeholder: msg('Doubts the copy must defuse...'), multiline: true, group: 'advanced', description: msg('The hesitations this copy needs to address.'), example: msg('“Looks complicated”, “Not sure it’s worth it”.') },
      { key: 'channel', label: msg('Where It Appears'), placeholder: msg('Placement / format constraints'), group: 'advanced', description: msg('The channel and any length/format limits.'), example: msg('Meta feed ad, 125-character primary text.') },
    ],
  },

  contentStrategy: {
    slug: 'content-strategy',
    navLabel: msg('Content Strategy'),
    title: msg('Content Strategy Tool'),
    subtitle: msg('What content should you create? Build pillars, topics, and a publishing strategy.'),
    module: 'ContentStrategy_Analyze',
    costKey: 'ContentStrategy',
    scored: false,
    ctaVerb: msg('Build Strategy'),
    suite: 'Marketing Intelligence',
    worksWith: ['AudienceIntel_Analyze', 'MarketIntel_Analyze'],
    inputs: [
      { key: 'objectives', label: msg('Objectives'), placeholder: msg('What do you want your content to achieve...'), multiline: true, primary: true, description: msg('What the content should achieve, plus any constraints (team size, cadence, budget).'), example: msg('Grow organic signups 3× in 6 months with a one-person content team.') },
      { key: 'businessType', label: msg('Business Type'), placeholder: msg('e.g. Agency, SaaS, Creator'), description: msg('Your business model — shapes the right content mix.'), example: msg('Agency, SaaS, Creator, E-commerce.') },
      { key: 'industry', label: msg('Industry'), placeholder: msg('e.g. Marketing, Health'), description: msg('Your sector — guides topics, tone, and channels.'), example: msg('Marketing, Health & wellness, Fintech.') },
      { key: 'audience', label: msg('Audience'), placeholder: msg('Who are you trying to reach?'), description: msg('The people you want the content to reach and influence.'), example: msg('Marketing managers at early-stage startups.') },
      { key: 'channels', label: msg('Channels / Platforms'), placeholder: msg('Where you’ll publish'), group: 'advanced', description: msg('The platforms you’ll actually distribute on.'), example: msg('Blog/SEO, LinkedIn, YouTube, newsletter.') },
      { key: 'cadence', label: msg('Cadence / Capacity'), placeholder: msg('How much you can produce'), group: 'advanced', description: msg('Realistic output volume — keeps the plan executable.'), example: msg('2 blog posts + 3 LinkedIn posts per week.') },
      { key: 'team', label: msg('Team / Resources'), placeholder: msg('Who creates the content'), group: 'advanced', description: msg('Who produces content and any budget.'), example: msg('One marketer plus a freelance writer.') },
      { key: 'currentContent', label: msg('Current Content'), placeholder: msg('What you publish now and what works...'), multiline: true, group: 'advanced', description: msg('Existing content and what performs — what to double down on.'), example: msg('How-to posts do well; thought-leadership flops.') },
      { key: 'brandVoice', label: msg('Brand Voice'), placeholder: msg('e.g. practical, no jargon'), group: 'advanced', description: msg('The voice your content should carry.'), example: msg('Practical, no jargon, founder-led.') },
      { key: 'kpis', label: msg('Success Metrics'), placeholder: msg('How you’ll measure success'), group: 'advanced', description: msg('The outcomes content should drive.'), example: msg('Organic signups, newsletter subs, demo requests.') },
      { key: 'timeframe', label: msg('Time Horizon'), placeholder: msg('e.g. next 2 quarters'), group: 'advanced', description: msg('The window this strategy covers.'), example: msg('Next two quarters.') },
    ],
  },

  campaignAnalyzer: {
    slug: 'campaign-analyzer',
    navLabel: msg('Campaign Analyzer'),
    title: msg('Campaign Analyzer'),
    subtitle: msg('How can this campaign perform better? Audit, optimize, and plan to scale.'),
    module: 'Campaign_Analyze',
    costKey: 'Campaign',
    scored: true,
    ctaVerb: msg('Analyze Campaign'),
    suite: 'Marketing Intelligence',
    worksWith: ['AudienceIntel_Analyze', 'Messaging_Analyze'],
    inputs: [
      { key: 'campaign', label: msg('Campaign Details'), placeholder: msg('Describe the campaign in detail...'), multiline: true, primary: true, description: msg('Describe the campaign end-to-end — offer, creative, timing, and current results if any.'), example: msg('Black Friday push: email sequence + Meta ads offering 30% off annual plans.') },
      { key: 'goals', label: msg('Goals'), placeholder: msg('e.g. Leads, sales, awareness'), description: msg('The primary outcomes you’re optimizing for.'), example: msg('Leads, Sales, Awareness, App installs.') },
      { key: 'audience', label: msg('Audience'), placeholder: msg('Who is being targeted?'), description: msg('Who the campaign is aimed at.'), example: msg('Lapsed customers who haven’t purchased in 90 days.') },
      { key: 'channels', label: msg('Channels'), placeholder: msg('e.g. Meta Ads, Email, SEO'), description: msg('Where the campaign runs.'), example: msg('Meta Ads, Google Search, Email, SEO.') },
      { key: 'budget', label: msg('Budget'), placeholder: msg('e.g. $10k total, $300/day'), group: 'advanced', description: msg('Total and/or daily spend — frames what’s realistic.'), example: msg('$10k total, $300/day on Meta.') },
      { key: 'timeframe', label: msg('Timeline / Flight Dates'), placeholder: msg('e.g. Nov 20 – Dec 2'), group: 'advanced', description: msg('When the campaign runs.'), example: msg('Runs Nov 20 – Dec 2.') },
      { key: 'currentResults', label: msg('Current Results / Metrics'), placeholder: msg('Performance so far, if live...'), multiline: true, group: 'advanced', description: msg('Live numbers so the audit can pinpoint the real problem.'), example: msg('CTR 0.8%, CPC $1.40, ROAS 1.2.') },
      { key: 'offer', label: msg('Offer / Promotion'), placeholder: msg('The deal or hook used'), group: 'advanced', description: msg('The promotion driving the campaign.'), example: msg('30% off annual plans.') },
      { key: 'creative', label: msg('Creative / Assets'), placeholder: msg('Angles, formats, creatives used...'), multiline: true, group: 'advanced', description: msg('The creative approach and formats in play.'), example: msg('3 video ads + 5 statics, UGC style.') },
      { key: 'kpis', label: msg('Target KPIs'), placeholder: msg('The numbers that define success'), group: 'advanced', description: msg('Your success thresholds.'), example: msg('ROAS ≥ 3, CPA ≤ $40.') },
      { key: 'competitiveContext', label: msg('Competitive Context'), placeholder: msg('What competitors are doing'), group: 'advanced', description: msg('Market conditions affecting the campaign.'), example: msg('Rivals heavily discounting this season.') },
    ],
  },

  offerAnalyzer: {
    slug: 'offer-analyzer',
    navLabel: msg('Offer Analyzer'),
    title: msg('Offer Analyzer'),
    subtitle: msg('Would customers find this offer compelling? Diagnose value, pricing, and appeal.'),
    module: 'OfferAnalyzer_Analyze',
    costKey: 'OfferAnalyzer',
    scored: true,
    ctaVerb: msg('Analyze Offer'),
    suite: 'Sales Intelligence',
    worksWith: ['Competitor_Analyze', 'AudienceIntel_Analyze'],
    inputs: [
      { key: 'offer', label: msg('Offer Description'), placeholder: msg('Describe the core offer...'), multiline: true, primary: true, description: msg('What the buyer gets and the main promise — the core transformation or result.'), example: msg('A 12-week coaching program that gets founders their first 10 paying customers.') },
      { key: 'pricing', label: msg('Pricing'), placeholder: msg('e.g. $49/mo, $499 one-time'), description: msg('Your price and how it’s structured.'), example: msg('$49/mo, $499 one-time, or 3 × $199.') },
      { key: 'bonuses', label: msg('Bonuses'), placeholder: msg('Any bonuses or add-ons included'), description: msg('Extras included to raise the perceived value.'), example: msg('Free onboarding call, template library, private community.') },
      { key: 'guarantees', label: msg('Guarantees'), placeholder: msg('e.g. 30-day money-back'), description: msg('The risk-reversal you offer to lower buying friction.'), example: msg('30-day money-back, or results-or-refund.') },
      { key: 'audience', label: msg('Target Audience'), placeholder: msg('Who is this offer for?'), description: msg('Who the offer is designed for.'), example: msg('Solo, bootstrapped founders who are pre-revenue.') },
      { key: 'competingOffers', label: msg('Competing Offers'), placeholder: msg('What alternatives the buyer compares, and their prices...'), multiline: true, group: 'advanced', description: msg('The alternatives — including “do nothing” — your offer is judged against.'), example: msg('Competitor at $79/mo with fewer features.') },
      { key: 'valueMetric', label: msg('Value / ROI'), placeholder: msg('The tangible result the buyer gets'), group: 'advanced', description: msg('The concrete payoff that justifies the price.'), example: msg('Saves ~10 hours/week; pays back in a month.') },
      { key: 'unitEconomics', label: msg('Unit Economics (CAC / LTV)'), placeholder: msg('e.g. CAC $120, LTV $900'), group: 'advanced', description: msg('Acquisition cost and lifetime value, if known.'), example: msg('CAC $120, LTV $900.') },
      { key: 'objections', label: msg('Buyer Objections'), placeholder: msg('Why buyers hesitate...'), multiline: true, group: 'advanced', description: msg('The doubts the offer must overcome.'), example: msg('“Too pricey”, “Will my team adopt it?”.') },
      { key: 'pricingHistory', label: msg('Pricing / Test History'), placeholder: msg('What you’ve tried and what happened...'), multiline: true, group: 'advanced', description: msg('Past pricing experiments and outcomes.'), example: msg('Tested $39 vs $49 — $49 converted better.') },
      { key: 'churnRate', label: msg('Churn / Refund Rate'), placeholder: msg('e.g. 4% monthly churn'), group: 'advanced', description: msg('Retention signal for how strong the offer really is.'), example: msg('4% monthly churn, 3% refunds.') },
      { key: 'positioning', label: msg('Positioning'), placeholder: msg('How you want the offer perceived'), group: 'advanced', description: msg('The market position you’re going for.'), example: msg('The premium, done-for-you option.') },
    ],
  },

  strategyLab: {
    slug: 'strategy-lab',
    navLabel: 'Strategy Lab',
    title: 'Strategy Lab',
    subtitle: msg('Pressure-test any idea, campaign, or expansion before you commit — is it worth pursuing?'),
    module: 'StrategyLab_Analyze',
    costKey: 'StrategyLab',
    scored: true,
    ctaVerb: msg('Evaluate Strategy'),
    suite: 'Business Strategy',
    worksWith: ['MarketIntel_Analyze', 'Competitor_Analyze'],
    inputs: [
      { key: 'type', label: msg('What are you evaluating?'), placeholder: '', options: [msg('Business Idea'), msg('Campaign Concept'), msg('Growth Initiative'), msg('Expansion Plan')], description: msg('The kind of decision you’re pressure-testing — sets the evaluation lens.') },
      { key: 'concept', label: msg('Description'), placeholder: msg('Describe the idea, concept, or initiative in detail...'), multiline: true, primary: true, description: msg('Describe the idea in detail — what it is, why now, and what makes it work. More context means a sharper verdict.'), example: msg('Launch a self-serve $29/mo tier of our enterprise product to reach smaller teams.') },
      { key: 'industry', label: msg('Industry / Market'), placeholder: msg('e.g. B2B SaaS, DTC skincare'), description: msg('The market this idea plays in.'), example: msg('B2B SaaS, DTC skincare.') },
      { key: 'objective', label: msg('Primary Objective'), placeholder: msg('e.g. Reach $10k MRR in 6 months'), description: msg('The specific outcome you’re aiming for, with a timeframe.'), example: msg('Reach $10k MRR within 6 months.') },
      { key: 'budget', label: msg('Budget / Resources'), placeholder: msg('e.g. $50k and 3 months'), group: 'advanced', description: msg('What you can commit to test or execute this.'), example: msg('$50k and 3 months of a 2-person team.') },
      { key: 'timeframe', label: msg('Time Horizon'), placeholder: msg('e.g. decision in 4 weeks'), group: 'advanced', description: msg('When you must decide and when payoff is expected.'), example: msg('Decide in 4 weeks; payoff within 6 months.') },
      { key: 'currentState', label: msg('Current Business State'), placeholder: msg('Traction, revenue, team today...'), multiline: true, group: 'advanced', description: msg('Where you stand now — grounds the feasibility call.'), example: msg('$20k MRR, 4 staff, profitable.') },
      { key: 'competitiveLandscape', label: msg('Competitive Landscape'), placeholder: msg('Who else is doing this...'), multiline: true, group: 'advanced', description: msg('Existing players and white space.'), example: msg('Two incumbents; no one serving SMBs well.') },
      { key: 'risks', label: msg('Known Risks / Concerns'), placeholder: msg('What worries you about this...'), multiline: true, group: 'advanced', description: msg('The risks you already see — the analysis will weigh them.'), example: msg('Long sales cycle, high build cost.') },
      { key: 'successCriteria', label: msg('Definition of Success'), placeholder: msg('What “worth it” looks like'), group: 'advanced', description: msg('The concrete bar this idea must clear.'), example: msg('$10k MRR from this line in 6 months.') },
      { key: 'constraints', label: msg('Constraints'), placeholder: msg('Hard limits to respect'), group: 'advanced', description: msg('Non-negotiable limits on the plan.'), example: msg('No new hires; must ship by Q3.') },
    ],
  },

  growthAnalyzer: {
    slug: 'growth-analyzer',
    navLabel: msg('Growth Analyzer'),
    title: msg('Growth Analyzer'),
    subtitle: msg('Where can you grow fastest? Identify opportunities and revenue expansion plays.'),
    module: 'Growth_Analyze',
    costKey: 'Growth',
    scored: true,
    ctaVerb: msg('Analyze Growth'),
    suite: 'Business Strategy',
    worksWith: ['MarketIntel_Analyze', 'AudienceIntel_Analyze', 'StrategyLab_Analyze'],
    inputs: [
      { key: 'business', label: msg('Business Information'), placeholder: msg('Describe your business and current state...'), multiline: true, primary: true, description: msg('Your model, stage, and what’s working vs. stuck right now.'), example: msg('B2B SaaS at $20k MRR with strong retention but weak top-of-funnel.') },
      { key: 'performance', label: msg('Current Performance'), placeholder: msg('e.g. $20k MRR, 5% MoM growth'), description: msg('Your current metrics and trajectory.'), example: msg('$20k MRR, 5% MoM growth, 3% monthly churn.') },
      { key: 'objectives', label: msg('Growth Objectives'), placeholder: msg('What growth are you targeting?'), description: msg('The growth you’re aiming for, and by when.'), example: msg('Double MRR within 9 months.') },
      { key: 'channels', label: msg('Current Acquisition Channels'), placeholder: msg('How customers find you and what each delivers...'), multiline: true, group: 'advanced', description: msg('Your channels and their rough contribution.'), example: msg('SEO (40%), referrals (35%), paid (25%).') },
      { key: 'funnelMetrics', label: msg('Funnel Metrics'), placeholder: msg('Conversion at each stage, if known...'), multiline: true, group: 'advanced', description: msg('Stage-by-stage conversion — reveals the real bottleneck.'), example: msg('Visitor→trial 4%, trial→paid 25%, churn 3%.') },
      { key: 'unitEconomics', label: msg('Unit Economics (CAC / LTV / Margin)'), placeholder: msg('e.g. CAC $150, LTV $1,200'), group: 'advanced', description: msg('The economics that decide which plays are worth it.'), example: msg('CAC $150, LTV $1,200, 80% margin.') },
      { key: 'budget', label: msg('Growth Budget / Team'), placeholder: msg('e.g. $8k/mo, 1 marketer'), group: 'advanced', description: msg('Resources available to pursue growth.'), example: msg('$8k/mo, 1 marketer + 1 contractor.') },
      { key: 'timeframe', label: msg('Time Horizon'), placeholder: msg('e.g. next 3 quarters'), group: 'advanced', description: msg('The window for these growth plays.'), example: msg('Next three quarters.') },
      { key: 'constraints', label: msg('Constraints'), placeholder: msg('Limits on how you can grow'), group: 'advanced', description: msg('Boundaries the strategy must respect.'), example: msg('No outbound sales; product-led only.') },
      { key: 'triedBefore', label: msg('What You’ve Tried'), placeholder: msg('Past growth experiments and results...'), multiline: true, group: 'advanced', description: msg('Prior experiments — avoids repeating what failed.'), example: msg('Cold email flopped; webinars worked.') },
    ],
  },

  workflowAnalyzer: {
    slug: 'workflow-analyzer',
    navLabel: msg('Workflow Analyzer'),
    title: msg('Workflow Analyzer'),
    subtitle: msg('Where are you wasting time, effort, and money? Find bottlenecks and automation wins.'),
    module: 'Workflow_Analyze',
    costKey: 'WorkflowAnalyzer',
    scored: false,
    ctaVerb: msg('Analyze Workflow'),
    suite: 'Operations Intelligence',
    worksWith: [],
    inputs: [
      { key: 'workflow', label: msg('Workflow Description'), placeholder: msg('Describe the process or workflow end-to-end...'), multiline: true, primary: true, description: msg('Describe the process end-to-end — what triggers it and what the final outcome is.'), example: msg('Inbound lead → qualification → demo → proposal → closed deal.') },
      { key: 'steps', label: msg('Process Steps'), placeholder: msg('List the key steps, in order'), description: msg('The key steps in the order they happen.'), example: msg('1) Form fill 2) SDR call 3) Demo 4) Proposal 5) Contract.') },
      { key: 'team', label: msg('Team / Roles'), placeholder: msg('Who is involved at each step?'), description: msg('Who owns each step — roles and handoffs.'), example: msg('SDR qualifies, AE runs the demo, Ops sends the contract.') },
      { key: 'objectives', label: msg('Objectives'), placeholder: msg('What is this workflow meant to achieve?'), description: msg('What a better version of this workflow should achieve.'), example: msg('Cut time-to-close from 30 days to 15.') },
      { key: 'tools', label: msg('Tools / Systems Used'), placeholder: msg('Software involved at each step...'), multiline: true, group: 'advanced', description: msg('The tools in the process — reveals automation and integration gaps.'), example: msg('HubSpot, Zapier, Google Sheets, Slack.') },
      { key: 'volume', label: msg('Volume / Frequency'), placeholder: msg('e.g. ~200 leads/week'), group: 'advanced', description: msg('How often this runs and at what scale.'), example: msg('~200 leads per week.') },
      { key: 'timePerStep', label: msg('Time / Cost per Step'), placeholder: msg('Where time or money goes today...'), multiline: true, group: 'advanced', description: msg('The effort each step consumes — pinpoints waste.'), example: msg('Manual data entry ~2 hrs/day across the team.') },
      { key: 'painPoints', label: msg('Known Pain Points'), placeholder: msg('Where it breaks, stalls, or frustrates...'), multiline: true, group: 'advanced', description: msg('The failure points you already feel.'), example: msg('Handoffs get lost; double data entry.') },
      { key: 'constraints', label: msg('Constraints'), placeholder: msg('Budget / tech / policy limits'), group: 'advanced', description: msg('Limits on what changes are allowed.'), example: msg('Must stay within current toolset; no new spend.') },
      { key: 'successCriteria', label: msg('Definition of Success'), placeholder: msg('What a fixed workflow achieves'), group: 'advanced', description: msg('The concrete target for the improved process.'), example: msg('Cut processing time 50% with no added headcount.') },
    ],
  },
};

export const TOOL_CONFIG_LIST: ToolConfig[] = Object.values(TOOL_CONFIGS);

// module key -> lightweight metadata, for resolving worksWith references to labels.
const MODULE_META: Record<string, { label: string; slug: string }> = TOOL_CONFIG_LIST.reduce(
  (acc, t) => { acc[t.module] = { label: t.navLabel, slug: t.slug }; return acc; },
  {} as Record<string, { label: string; slug: string }>
);

export const getToolMeta = (module: string): { label: string; slug: string } | undefined => MODULE_META[module];

// --- SIDEBAR / DASHBOARD NAV REGISTRY ---
// Merges the bespoke tool pages (Angle Miner, Conversion Doctor, Workflow, TestLab)
// with the nine generic tools into the four V1 suites (+ Extras).
export interface NavEntry { path: string; label: string; description?: string; cost?: number; }

// Bespoke tool pages carry their own descriptions + server token costs
// (Angle Miner 3, Conversion Doctor 4, Workflow 6, TestLab 5 — see functions COSTS).
const BESPOKE_BY_SUITE: Record<Suite, NavEntry[]> = {
  'Marketing Intelligence': [
    { path: '/angle-miner', label: 'Angle Miner', description: msg('Generate high-conversion psychological angles and marketing hooks.'), cost: 3 },
  ],
  'Sales Intelligence': [
    { path: '/conversion-doctor', label: 'Conversion Doctor', description: msg('Audit landing pages and funnels for conversion blockers and friction.'), cost: 4 },
  ],
  'Business Strategy': [],
  'Operations Intelligence': [],
  'Extras': [
    { path: '/test-lab', label: 'TestLab Pro', description: msg('Compare ad variations side by side and see which is strongest, before launch.'), cost: 5 },
    { path: '/workflow', label: 'Workflow Pipeline', description: msg('Chain ideation, testing, and auditing into one guided campaign workflow.'), cost: 6 },
  ],
};

export const NAV_SUITES: { suite: Suite; items: NavEntry[] }[] = SUITE_ORDER
  .map((suite) => ({
    suite,
    items: [
      ...BESPOKE_BY_SUITE[suite],
      ...TOOL_CONFIG_LIST
        .filter((t) => t.suite === suite)
        .map((t) => ({ path: `/${t.slug}`, label: t.navLabel, description: t.subtitle, cost: TOKEN_COSTS[t.costKey] })),
    ],
  }))
  .filter((g) => g.items.length > 0);

/** How many tools the product has: every page that states the number reads it from here. */
export const TOOL_COUNT = NAV_SUITES.reduce((n, g) => n + g.items.length, 0);
