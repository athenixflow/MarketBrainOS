// Values that arrive in DATA (AI output, plan names) in English and are compared in code, so they stay
// English everywhere except at the moment they are shown: `{t(issue.severity)}`. Listing them here with
// msg() is what puts them in the translators' work list (the extractor only sees literals).
import { msg } from './core';

export const DISPLAY_ENUMS = [
  // Conversion Doctor severity / priority
  msg('Critical'), msg('High'), msg('Medium'), msg('Low'),
  // AngleMiner angle types and hook channels
  msg('Emotional'), msg('Fear'), msg('Aspiration'), msg('Curiosity'), msg('Authority'),
  msg('Differentiation'), msg('Story'), msg('Contrarian'),
  msg('Ads'), msg('Organic'), msg('Funnel'),
  // Score bands (services/scoreBands.ts)
  msg('Weak'), msg('Average'), msg('Strong'), msg('Excellent'),
  // Universal result sections (functions/src/index.ts UNIVERSAL_SECTIONS); English output only
  msg('Key Findings'), msg('Strengths'), msg('Weaknesses'), msg('Opportunities'), msg('Risks'),
  msg('Recommendations'), msg('Action Plan'), msg('Next Steps'),
] as const;
