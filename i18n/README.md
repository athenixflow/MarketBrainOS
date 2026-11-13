# Interface translation — how to convert a file

Design: `docs/superpowers/specs/2026-11-13-multilingual-design.md`. Engine: `i18n/core.ts`, React: `i18n/react.tsx`.
Worked example: the sidebar in `App.tsx` and the nav labels in `config/access.ts`.

**The English text is the key.** Wrap it; never reword it. Each language's dictionary
(`i18n/locales/<lang>/*.json`) maps the English to a translation. `npm run build` fails if a wrapped string
is untranslated (`scripts/i18n.test.ts`); `npx tsx scripts/i18n/status.ts` lists what is missing.

## In a component

```tsx
import { useT, T } from '../i18n/react';           // path relative to the file

const Panel: React.FC = () => {
  const { t, tp } = useT();                          // top of the component, like any hook
  return (
    <>
      <h2>{t('Token balance')}</h2>
      <Input label={t('Username')} placeholder={t('Choose a username')} />
      <button aria-label={t('Close navigation')} title={t('Copy link')}>…</button>
      <p>{t('{n} analyses this month', { n: count })}</p>
      <p>{tp('{n} token', '{n} tokens', balance)}</p>
      <p><T k="By continuing you agree to the {terms}." terms={<Link to="/terms">{t('Terms')}</Link>} /></p>
    </>
  );
};
```

## Outside a component (services, helpers, config)

- Call `t` from `i18n/core` **when the text is produced**, not when the module loads:
  `throw new Error(t('Please wait 10 seconds between analyses.'))` inside a function is fine.
- A **module-level constant or config list** cannot call `t` (the language is not known yet). Mark each
  string with `msg('…')` where it is defined and translate where it is shown: `{t(item.label)}`.

## Rules

1. **Translate what a user reads**: text nodes, `placeholder`, `aria-label`, `title`, `alt`, `label`,
   button text, toasts, error and empty-state messages, confirm dialogs, `LoadingState` messages,
   text that goes into exports/PDFs the user downloads.
2. **Never translate what code reads**: keys, ids, routes, class names, analytics event names and params,
   values compared with `===`, Firestore fields, `console.*`, URLs, email addresses.
   Values the code compares (severity, plan tier, angle type) stay English in logic and are shown with
   `t(value)`; add any new one to `i18n/enums.ts`.
3. **Whole sentences, not fragments.** `t('Saved {name}.', { name })`, never `t('Saved') + ' ' + name`.
   Word order differs between languages; a sentence glued from pieces cannot be translated.
4. **No template interpolation inside `t()`**: `t(\`Hi ${name}\`)` cannot be extracted. Use `{name}`.
5. **Plurals**: `tp('{n} token', '{n} tokens', n)`.
6. **A short word with two meanings**: give it a context prefix, `t('plan|Free')` vs `t('price|Free')`.
7. **Brand and product names** (MarketBrain OS, AngleMiner X, TestLab Pro, Conversion Doctor Elite,
   StrategyLab…) are not translated, but sentences containing them are wrapped whole.
8. **Dates and numbers shown to users**: `formatDate(d)` / `formatNumber(n)` from `i18n/core` instead of
   `toLocaleDateString()` / `toLocaleString()`.
9. **The admin console (`components/admin/`) stays English.**
10. **Keep the English exactly as it is.** Copy and claims are checked by other build tests (copy.test).
