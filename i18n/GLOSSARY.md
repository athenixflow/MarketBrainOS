# Translation glossary and style

Applies to every dictionary in `i18n/locales/`. Consistency matters more than any single choice:
the same English term gets the same translation everywhere.

## Never translated
MarketBrain OS, Marketbrain OS, AngleMiner X, Angle Miner, TestLab Pro, Conversion Doctor Elite,
Conversion Doctor, Workflow Pipeline, StrategyLab / Strategy Lab, and any other product or tool *brand*
name; Google, Meta, LinkedIn, TikTok, HubSpot, Bachs, Firebase; plan names Pro / Team / Agency / Enterprise
(but "Free" as a plan name is translated: see below); CSV, PDF, TXT, URL, CTA, CRO, SEO, ROI, A/B, AI, API,
UTM, MRR; currency symbols and codes (₦, $, NGN, USD).

Descriptive tool names that are ordinary words ("Audience Intelligence", "Offer Analyzer", "Market
Intelligence") ARE translated.

## Fixed terms

| English | de | fr | es | zh | it |
|---|---|---|---|---|---|
| token(s) (the in-app currency) | Token / Tokens | jeton(s) | token(s) | 积分 | token |
| analysis / analyses | Analyse(n) | analyse(s) | análisis | 分析 | analisi |
| report | Bericht | rapport | informe | 报告 | report |
| workspace | Workspace | espace de travail | espacio de trabajo | 工作区 | workspace |
| dashboard | Dashboard | tableau de bord | panel | 控制台 | dashboard |
| plan (subscription) | Tarif | forfait | plan | 套餐 | piano |
| Free (plan name, `plan\|Free`) | Kostenlos | Gratuit | Gratis | 免费版 | Gratuito |
| billing | Abrechnung | facturation | facturación | 账单 | fatturazione |
| top-up | Aufladung | recharge | recarga | 充值 | ricarica |
| hook (marketing) | Hook | accroche | gancho | 钩子文案 | hook |
| angle (marketing) | Ansatz | angle | ángulo | 切入角度 | angolo |
| landing page | Landingpage | page de destination | página de destino | 落地页 | landing page |
| score | Score | score | puntuación | 评分 | punteggio |
| variant | Variante | variante | variante | 版本 | variante |
| Variant {letter} | Variante {letter} | Variante {letter} | Variante {letter} | 版本 {letter} | Variante {letter} |
| sign in / sign up | anmelden / registrieren | se connecter / s'inscrire | iniciar sesión / registrarse | 登录 / 注册 | accedi / registrati |

## Address and tone
- **de:** formal "Sie". **fr:** "vous". **es:** informal "tú" (neutral international Spanish, no
  regionalisms). **it:** informal "tu". **zh:** Simplified Chinese, neutral professional tone, no "您"
  overuse; use full-width punctuation （，。：？！） inside Chinese sentences.
- Plain, direct, confident — the English voice is a no-nonsense senior consultant. No exclamation marks
  the English does not have. Keep sentences as short as the English.
- Short UI labels (buttons, tabs, column heads) stay short. Uppercase in the English is usually CSS;
  translate in normal case unless the English string itself is written in capitals (export headings),
  in which case write the translation in capitals too (zh: no change).

## Honesty rules (also enforced by the build)
MarketBrain OS scores copy against copywriting principles; it does NOT predict results. Never introduce
"projected", "predicted", "forecast", "guaranteed" or equivalents ("prognostiziert", "prévu",
"proyectado", "previsto", "预测") where the English does not say it. "Strongest variation" means the
best-scoring one, not a predicted winner.

## Mechanics
- Keep every `{placeholder}` exactly, spelled the same; move it where the grammar needs it.
- A key like `plan|Free` has a context before `|`: translate only the part after it, and don't include
  the context in the value.
- Keep leading/trailing spaces, `\n`, `…`, `—`, `→`, `↓`, quotes and trailing punctuation as the English
  has them (use the language's own quotation marks: „…" de, « … » fr, «…» es/it, “…” zh).
- Keep HTML-like or markdown fragments, emoji and symbols unchanged.
